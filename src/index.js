// Backend Visitor MettaDC: Cloudflare Worker + D1
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
const enc = new TextEncoder();

async function sign(env, p) {
  const k = await crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, enc.encode(p));
  return btoa(String.fromCharCode(...new Uint8Array(s)));
}
async function mkToken(env) { const p = String(Date.now() + 12 * 3600e3); return p + "." + (await sign(env, p)); }
async function isAuth(req, env) {
  const t = (req.headers.get("authorization") || "").replace("Bearer ", "");
  const [p, s] = t.split(".");
  if (!p || !s || +p < Date.now()) return false;
  return s === (await sign(env, p));
}

function formatWAMessage(v) {
  const jam = new Date(v.time_in).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
  return `🔔 *Visitor Baru*\nNama: ${v.name}\nAsal: ${v.company}\nTujuan: ${v.racks.length ? `${v.customer} (Rak ${v.racks.join(", ")}, PoP01)` : "Customer tidak terdaftar (PoP01)"}\nKeperluan: ${v.purpose}\nNo. HP: ${v.phone}\nMasuk: ${jam}`;
}

function buildWALink(env, v) {
  const target = String(env.WA_TARGET || "628212253648").replace(/[^0-9]/g, "");
  return `https://wa.me/${target}?text=${encodeURIComponent(formatWAMessage(v))}`;
}

async function notifyWA(env, v) {
  if (!env.FONNTE_TOKEN || !env.WA_TARGET) return false;
  try {
    const r = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: env.FONNTE_TOKEN },
      body: new URLSearchParams({ target: env.WA_TARGET, message: formatWAMessage(v) }),
    });
    return r.ok;
  } catch (e) { return false; }
}

// ---------- pencocokan perusahaan asal -> customer ----------
const STOP = new Set(["pt", "cv", "tbk", "ud", "persero"]);
const tokens = s => String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(t => t && !STOP.has(t));

// Mengembalikan [{customer, racks:[{code,capacity}]}] hanya untuk customer yang namanya
// diawali oleh nama perusahaan yang diketik (kata per kata, tanpa PT/CV).
async function matchCustomers(env, company) {
  const q = tokens(company);
  if (!q.length || q[0].length < 3) return [];
  const rs = (await env.DB.prepare("SELECT code,customer,capacity FROM racks WHERE status='aktif' AND customer<>'' ORDER BY id").all()).results;
  const map = new Map();
  for (const r of rs) {
    const c = tokens(r.customer);
    if (c.length < q.length || !q.every((t, i) => c[i] === t)) continue;
    if (!map.has(r.customer)) map.set(r.customer, []);
    map.get(r.customer).push({ code: r.code, capacity: r.capacity });
  }
  return [...map].map(([customer, racks]) => ({ customer, racks }));
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), m = req.method, path = u.pathname;
    try {
      // ---------- publik ----------
      if (path === "/api/login" && m === "POST") {
        const b = await req.json();
        if (b.username === env.ADMIN_USER && b.password === env.ADMIN_PASS) return J({ token: await mkToken(env) });
        return J({ error: "Username atau password salah" }, 401);
      }
      if (path === "/api/lookup" && m === "GET") {
        return J(await matchCustomers(env, u.searchParams.get("company")));
      }
      if (path === "/api/racks" && m === "GET") {
        if (!(await isAuth(req, env))) return J({ error: "unauthorized" }, 401);
        return J((await env.DB.prepare("SELECT * FROM racks ORDER BY id").all()).results);
      }
      if (path === "/api/visits" && m === "POST") {
        const b = await req.json();
        const v = {
          name: String(b.name || "").trim().slice(0, 100), company: String(b.company || "").trim().slice(0, 100),
          phone: String(b.phone || "").trim().slice(0, 30), idno: String(b.idno || "").trim().slice(0, 40),
          customer: String(b.customer || "").trim().slice(0, 120), purpose: String(b.purpose || "").trim().slice(0, 500),
          racks: Array.isArray(b.racks) ? b.racks.map(String).slice(0, 20) : [], photo: String(b.photo || ""),
          time_in: new Date().toISOString(),
        };
        if (!v.name || !v.company || !v.phone || !v.idno || !v.purpose) return J({ error: "Data belum lengkap" }, 400);
        const found = await matchCustomers(env, v.company);
        if (found.length) {
          // perusahaan terdaftar: customer & rak wajib dipilih dan harus milik perusahaan tsb
          const grp = found.find(g => g.customer === v.customer);
          if (!v.customer || !v.racks.length) return J({ error: "Pilih rak yang dikunjungi" }, 400);
          if (!grp || !v.racks.every(c => grp.racks.some(r => r.code === c))) return J({ error: "Perusahaan asal tidak sesuai dengan customer/rak yang dipilih" }, 403);
        } else {
          // perusahaan tidak terdaftar: tetap boleh, tanpa customer/rak
          v.customer = "Tidak terdaftar";
          v.racks = [];
        }
        if (!v.photo.startsWith("data:image/") || v.photo.length > 1500000) return J({ error: "Foto KTP tidak valid" }, 400);
        await env.DB.prepare("INSERT INTO visits (name,company,phone,idno,customer,racks,purpose,photo,time_in) VALUES (?,?,?,?,?,?,?,?,?)")
          .bind(v.name, v.company, v.phone, v.idno, v.customer, JSON.stringify(v.racks), v.purpose, v.photo, v.time_in).run();
        const notified = await notifyWA(env, v);
        const wa_url = buildWALink(env, v);
        return J({ ok: true, notified, wa_url });
      }

      // ---------- admin ----------
      if (path.startsWith("/api/")) {
        if (!(await isAuth(req, env))) return J({ error: "unauthorized" }, 401);
        const id = Number(path.split("/")[3]);
        if (path === "/api/visits" && m === "GET")
          return J((await env.DB.prepare("SELECT id,name,company,phone,idno,customer,racks,purpose,time_in,time_out FROM visits ORDER BY id DESC LIMIT 1000").all()).results);
        if (/^\/api\/visits\/\d+$/.test(path) && m === "GET")
          return J(await env.DB.prepare("SELECT * FROM visits WHERE id=?").bind(id).first());
        if (/^\/api\/visits\/\d+\/checkout$/.test(path) && m === "POST") {
          await env.DB.prepare("UPDATE visits SET time_out=? WHERE id=? AND time_out IS NULL").bind(new Date().toISOString(), id).run();
          return J({ ok: true });
        }
        if (/^\/api\/visits\/\d+$/.test(path) && m === "DELETE") {
          await env.DB.prepare("DELETE FROM visits WHERE id=?").bind(id).run();
          return J({ ok: true });
        }
        if (path === "/api/racks" && m === "POST") {
          const b = await req.json();
          const code = String(b.code || "").trim().slice(0, 20), customer = String(b.customer || "").trim().slice(0, 120), capacity = String(b.capacity || "").trim().slice(0, 40);
          if (!code || !customer) return J({ error: "Kode rak dan customer wajib diisi" }, 400);
          await env.DB.prepare("INSERT INTO racks (code,customer,capacity,status) VALUES (?,?,?,'aktif')").bind(code, customer, capacity).run();
          return J({ ok: true });
        }
        if (/^\/api\/racks\/\d+$/.test(path) && m === "PUT") {
          const b = await req.json();
          const code = String(b.code || "").trim().slice(0, 20), customer = String(b.customer || "").trim().slice(0, 120), capacity = String(b.capacity || "").trim().slice(0, 40);
          const status = ["aktif", "nonaktif", "kosong", "internal"].includes(b.status) ? b.status : "aktif";
          if (!code) return J({ error: "Kode rak wajib diisi" }, 400);
          if (status === "aktif" && !customer) return J({ error: "Customer wajib diisi untuk rak berstatus aktif" }, 400);
          await env.DB.prepare("UPDATE racks SET code=?,customer=?,capacity=?,status=? WHERE id=?").bind(code, customer, capacity, status, id).run();
          return J({ ok: true });
        }
        if (/^\/api\/racks\/\d+$/.test(path) && m === "DELETE") {
          await env.DB.prepare("DELETE FROM racks WHERE id=?").bind(id).run();
          return J({ ok: true });
        }
      }
      return J({ error: "Not found" }, 404);
    } catch (e) {
      return J({ error: "Server error: " + e.message }, 500);
    }
  },
};