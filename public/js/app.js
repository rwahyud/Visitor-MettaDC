const HALL = "Data Center";
const NOC_WA = "628212253648";
const $ = s => document.querySelector(s), app = $("#app"), dlg = $("#dlg");
let token = null; try { token = sessionStorage.getItem("tk"); } catch (e) {}
let isAdmin = !!token, tab = "riwayat", lastPhoto = "", visits = [];

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = d => d ? new Date(d).toLocaleString(lang === "en" ? "en-GB" : "id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";
const rk = v => { try { return JSON.parse(v.racks); } catch (e) { return []; } };

// ---------- Bahasa / Language (ID | EN) ----------
const T = {
  id: {
    visitor: "Visitor", admin: "Admin", close: "Tutup",
    reg_title: "Registrasi Visitor Data Center",
    reg_sub: "Data Hall {h}. Isi data berikut sebelum masuk.",
    name: "Nama lengkap", company: "Perusahaan asal", company_ph: "mis. PT Nama Perusahaan",
    phone: "No. HP", idno: "No. KTP", cust: "Customer yang dikunjungi", racks: "Rak yang dikunjungi",
    fill_company: "Isi perusahaan asal terlebih dahulu", purpose: "Keperluan", photo: "Foto KTP / Face",
    agree: "Saya setuju mematuhi aturan data center dan data saya disimpan untuk keperluan keamanan.",
    submit: "Kirim Registrasi", searching: "Mencari...",
    not_reg: "Perusahaan tidak terdaftar sebagai customer rak. Anda tetap bisa mengirim registrasi; tuliskan tujuan kunjungan pada kolom Keperluan.",
    load_fail: "Gagal memuat: ", fill_all: "Lengkapi semua data.", pick_rack: "Pilih minimal satu rak.",
    photo_req: "Foto KTP / Face wajib diambil.", agree_req: "Centang persetujuan terlebih dahulu.",
    sending: "Mengirim...", send_fail: "Gagal mengirim: ", saved: "Registrasi tersimpan ✅",
    thanks: "Terima kasih, {n}.", notified: "NOC sudah diberi tahu otomatis lewat WhatsApp.",
    notify_manual: "Silakan klik tombol di bawah untuk mengirim laporan kunjungan ke WhatsApp NOC.",
    wa_btn: "Kirim Laporan ke WA NOC", new_reg: "Registrasi baru",
    login_title: "Login Admin", login_btn: "Masuk", tab_hist: "Riwayat Visitor", tab_master: "Master Rak",
    logout: "Keluar", loading: "Memuat...", session: "Sesi habis, silakan login ulang", err_generic: "Terjadi kesalahan",
    inside: "Sedang di dalam", today: "Visitor hari ini", total: "Total riwayat",
    search: "Cari nama / perusahaan / customer / rak", all: "Semua", st_in: "Di dalam", st_out: "Sudah keluar", date: "Tanggal",
    th_in: "Masuk", th_out: "Keluar", th_name: "Nama", th_from: "Asal", th_rack: "Rak", tag_out: "Keluar",
    export: "Export Excel (dengan foto)", xl_prep: "Menyiapkan",
    xl_fail: "Library Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.",
    xl_sheet: "Riwayat Visitor",
    xl_cols: "No|Masuk|Keluar|Durasi|Nama|Perusahaan|HP|No ID|Customer|Rak|Keperluan|Status|Foto",
    delete: "Hapus", no_data: "Belum ada data",
    del_visit: "Hapus riwayat visitor ini? Data dan foto Face akan hilang permanen.",
    id_no: "No. ID", rack_l: "Rak", purpose_l: "Keperluan", in_l: "Masuk", out_l: "Keluar", wa_resend: "Kirim Ulang ke WA NOC",
    add_title: "Tambah Rak / Customer", rack_code: "Kode rak", capacity: "Kapasitas", add: "Tambah",
    master_title: "Master Rak dan Customer", empty: "Kosong", edit_title: "Edit Rak {c}", save: "Simpan",
    edit_note: "Hanya rak berstatus <b>aktif</b> yang muncul di form visitor. Perubahan nama tidak mengubah riwayat visitor yang sudah tersimpan.",
    del_rack: "Hapus rak {c}? Rak ini tidak akan muncul lagi di form visitor."
  },
  en: {
    visitor: "Visitor", admin: "Admin", close: "Close",
    reg_title: "Data Center Visitor Registration",
    reg_sub: "Data Hall {h}. Please fill in the details below before entering.",
    name: "Full name", company: "Company", company_ph: "e.g. PT Company Name",
    phone: "Phone number", idno: "ID card number", cust: "Customer being visited", racks: "Racks to visit",
    fill_company: "Please enter your company first", purpose: "Purpose of visit", photo: "ID card / face photo",
    agree: "I agree to follow the data center rules and consent to my data being stored for security purposes.",
    submit: "Submit Registration", searching: "Searching...",
    not_reg: "Your company is not registered as a rack customer. You can still submit the registration; please describe the purpose of your visit in the Purpose field.",
    load_fail: "Failed to load: ", fill_all: "Please complete all fields.", pick_rack: "Please select at least one rack.",
    photo_req: "ID card / face photo is required.", agree_req: "Please tick the agreement first.",
    sending: "Sending...", send_fail: "Failed to submit: ", saved: "Registration saved ✅",
    thanks: "Thank you, {n}.", notified: "The NOC has been notified automatically via WhatsApp.",
    notify_manual: "Please tap the button below to send the visit report to the NOC via WhatsApp.",
    wa_btn: "Send Report to NOC WhatsApp", new_reg: "New registration",
    login_title: "Admin Login", login_btn: "Sign in", tab_hist: "Visitor History", tab_master: "Rack Master",
    logout: "Log out", loading: "Loading...", session: "Session expired, please log in again", err_generic: "Something went wrong",
    inside: "Currently inside", today: "Visitors today", total: "Total records",
    search: "Search name / company / customer / rack", all: "All", st_in: "Inside", st_out: "Checked out", date: "Date",
    th_in: "Check-in", th_out: "Check-out", th_name: "Name", th_from: "Company", th_rack: "Rack", tag_out: "Out",
    export: "Export Excel (with photos)", xl_prep: "Preparing",
    xl_fail: "Excel library failed to load. Check your internet connection and reload the page.",
    xl_sheet: "Visitor History",
    xl_cols: "No|Check-in|Check-out|Duration|Name|Company|Phone|ID No|Customer|Rack|Purpose|Status|Photo",
    delete: "Delete", no_data: "No data yet",
    del_visit: "Delete this visitor record? The data and photo will be permanently removed.",
    id_no: "ID No.", rack_l: "Rack", purpose_l: "Purpose", in_l: "In", out_l: "Out", wa_resend: "Resend to NOC WhatsApp",
    add_title: "Add Rack / Customer", rack_code: "Rack code", capacity: "Capacity", add: "Add",
    master_title: "Rack and Customer Master", empty: "Empty", edit_title: "Edit Rack {c}", save: "Save",
    edit_note: "Only racks with status <b>aktif</b> appear in the visitor form. Renaming does not change existing visitor history.",
    del_rack: "Delete rack {c}? It will no longer appear in the visitor form."
  }
};
const ERR_EN = {
  "Username atau password salah": "Incorrect username or password",
  "Data belum lengkap": "Incomplete data",
  "Pilih rak yang dikunjungi": "Please select the racks you are visiting",
  "Perusahaan asal tidak sesuai dengan customer/rak yang dipilih": "Company does not match the selected customer/racks",
  "Foto KTP tidak valid": "Invalid ID photo",
  "Kode rak dan customer wajib diisi": "Rack code and customer are required",
  "Kode rak wajib diisi": "Rack code is required",
  "Customer wajib diisi untuk rak berstatus aktif": "Customer is required for active racks"
};
let lang = "id";
try { lang = localStorage.getItem("lang") || ((navigator.language || "id").toLowerCase().startsWith("id") ? "id" : "en"); } catch (e) {}
const t = (k, p) => { let s = (T[lang] && T[lang][k]) ?? T.id[k] ?? k; if (p) for (const x in p) s = s.replace("{" + x + "}", p[x]); return s; };
const trErr = m => (lang === "en" && ERR_EN[m]) || m;
function applyStatic() {
  document.documentElement.lang = lang;
  $("#nv").textContent = t("visitor");
  $("#na").textContent = t("admin");
  $("#nc").textContent = t("close");
  $("#nl").textContent = lang === "id" ? "EN" : "ID";
}
function toggleLang() {
  lang = lang === "id" ? "en" : "id";
  try { localStorage.setItem("lang", lang); } catch (e) {}
  applyStatic();
  route();
}

async function api(p, o = {}) {
  const h = { "content-type": "application/json" };
  if (token) h.authorization = "Bearer " + token;
  const r = await fetch("/api" + p, { ...o, headers: h });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && p !== "/login") {
    logout();
    throw new Error(t("session"));
  }
  if (!r.ok) throw new Error(trErr(j.error) || t("err_generic"));
  return j;
}

function buildFallbackWALink(v) {
  const jam = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
  const msg = `🔔 *Visitor Baru*\nNama: ${v.name}\nAsal: ${v.company}\nTujuan: ${v.racks.length ? `${v.customer} (Rak ${v.racks.join(", ")}, ${HALL})` : `Customer tidak terdaftar (${HALL})`}\nKeperluan: ${v.purpose}\nNo. HP: ${v.phone}\nMasuk: ${jam}`;
  return `https://wa.me/${NOC_WA}?text=${encodeURIComponent(msg)}`;
}

function logout() {
  token = null;
  isAdmin = false;
  try { sessionStorage.removeItem("tk"); } catch (e) {}
  renderAdmin();
}

function go(v) { location.hash = v; }

function route() {
  const v = location.hash.slice(1) === "admin" ? "admin" : "visitor";
  $("#nv").className = v === "visitor" ? "on" : "";
  $("#na").className = v === "admin" ? "on" : "";
  v === "admin" ? renderAdmin() : renderVisitor();
}
addEventListener("hashchange", route);

let matches = [], lookupTimer = null;

function renderVisitor() {
  matches = [];
  app.innerHTML = `<div class="card">
    <h2>${t("reg_title")}</h2>
    <p class="note">${t("reg_sub", { h: HALL })}</p>
    <div class="row">
      <div><label>${t("name")}</label><input id="vn"></div>
      <div><label>${t("company")}</label><input id="vc" placeholder="${t("company_ph")}" autocomplete="off"></div>
      <div><label>${t("phone")}</label><input id="vp" type="tel"></div>
      <div><label>${t("idno")}</label><input id="vi" inputmode="numeric"></div>
    </div>
    <div id="vcw" style="display:none">
      <label>${t("cust")}</label>
      <select id="vcu"></select>
    </div>
    <label>${t("racks")}</label>
    <div id="vr" class="chips note">${t("fill_company")}</div>
    <label>${t("purpose")}</label>
    <textarea id="vk" rows="2"></textarea>
    <label>${t("photo")}</label>
    <input id="vf" type="file" accept="image/*" capture="environment">
    <img id="prev">
    <label style="display:flex;gap:8px;align-items:flex-start;color:var(--tx)">
      <input id="vs" type="checkbox" style="width:auto;margin-top:3px">
      ${t("agree")}
    </label>
    <button class="btn" id="vb" onclick="submitV()">${t("submit")}</button>
  </div>`;

  const showRacks = () => {
    const g = matches.find(x => x.customer === $("#vcu").value);
    $("#vr").className = g ? "chips" : "chips note";
    $("#vr").innerHTML = g
      ? g.racks.map(r => `<label><input type="checkbox" value="${esc(r.code)}">${esc(r.code)} (${esc(r.capacity)})</label>`).join("")
      : t("fill_company");
  };

  $("#vc").oninput = () => {
    clearTimeout(lookupTimer);
    const q = $("#vc").value.trim();
    matches = [];
    $("#vcw").style.display = "none";
    $("#vr").className = "chips note";
    $("#vr").textContent = q ? t("searching") : t("fill_company");
    if (!q) return;
    lookupTimer = setTimeout(async () => {
      try {
        const res = await api("/lookup?company=" + encodeURIComponent(q));
        if ($("#vc").value.trim() !== q) return; // input sudah berubah
        matches = res;
        if (!res.length) {
          $("#vr").textContent = t("not_reg");
          return;
        }
        $("#vcu").innerHTML = res.map(g => `<option>${esc(g.customer)}</option>`).join("");
        // jika hanya 1 customer cocok, langsung terpilih & select disembunyikan
        $("#vcw").style.display = res.length > 1 ? "block" : "none";
        showRacks();
      } catch (e) {
        $("#vr").textContent = t("load_fail") + e.message;
      }
    }, 400);
  };
  $("#vcu").onchange = showRacks;

  $("#vf").onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 800 / Math.max(im.width, im.height));
      const c = document.createElement("canvas");
      c.width = im.width * k;
      c.height = im.height * k;
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      lastPhoto = c.toDataURL("image/jpeg", 0.6);
      $("#prev").src = lastPhoto;
      $("#prev").style.display = "block";
    };
    im.src = URL.createObjectURL(f);
  };
}

async function submitV() {
  const racks = [...document.querySelectorAll("#vr input:checked")].map(i => i.value);
  const v = {
    name: $("#vn").value.trim(),
    company: $("#vc").value.trim(),
    phone: $("#vp").value.trim(),
    idno: $("#vi").value.trim(),
    customer: matches.length ? $("#vcu").value : "",
    racks,
    purpose: $("#vk").value.trim(),
    photo: lastPhoto
  };
  if (!v.name || !v.company || !v.phone || !v.idno || !v.purpose) {
    return alert(t("fill_all"));
  }
  if (matches.length && !racks.length) return alert(t("pick_rack"));
  if (!lastPhoto) return alert(t("photo_req"));
  if (!$("#vs").checked) return alert(t("agree_req"));

  $("#vb").disabled = true;
  $("#vb").textContent = t("sending");
  try {
    const r = await api("/visits", { method: "POST", body: JSON.stringify(v) });
    lastPhoto = "";
    const waUrl = r.wa_url || buildFallbackWALink(v);
    const waBtn = !r.notified
      ? `<a class="btn" href="${esc(waUrl)}" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none;background:#16a34a;margin-right:8px">${t("wa_btn")}</a>`
      : "";

    app.innerHTML = `<div class="card">
      <h2>${t("saved")}</h2>
      <p>${t("thanks", { n: esc(v.name) })} ${r.notified ? t("notified") : t("notify_manual")}</p>
      <div style="margin-top:14px">${waBtn}<button class="btn sec" onclick="renderVisitor()">${t("new_reg")}</button></div>
    </div>`;
  } catch (e) {
    alert(t("send_fail") + e.message);
    $("#vb").disabled = false;
    $("#vb").textContent = t("submit");
  }
}

function renderAdmin() {
  if (!isAdmin) {
    app.innerHTML = `<div class="card" style="max-width:360px;margin:30px auto">
      <h2>${t("login_title")}</h2>
      <label>Username</label><input id="au">
      <label>Password</label><input id="ap" type="password" onkeydown="if(event.key==='Enter')login()">
      <button class="btn" onclick="login()">${t("login_btn")}</button>
    </div>`;
    return;
  }
  const tb = (k, l) => `<button class="btn sm ${tab === k ? "" : "sec"}" onclick="tab='${k}';renderAdmin()">${l}</button>`;
  app.innerHTML = `<div class="tabs">${tb("riwayat", t("tab_hist"))}${tb("master", t("tab_master"))}<span style="flex:1"></span><button class="btn sec sm" onclick="logout()">${t("logout")}</button></div><div id="body">${t("loading")}</div>`;
  (tab === "riwayat" ? loadRiwayat : loadMaster)().catch(e => {
    if (isAdmin) $("#body").textContent = t("load_fail") + e.message;
  });
}

async function login() {
  try {
    const r = await api("/login", { method: "POST", body: JSON.stringify({ username: $("#au").value, password: $("#ap").value }) });
    token = r.token;
    isAdmin = true;
    try { sessionStorage.setItem("tk", token); } catch (e) {}
    renderAdmin();
  } catch (e) {
    alert(e.message);
  }
}

async function loadRiwayat() {
  visits = await api("/visits");
  const today = new Date().toDateString();
  $("#body").innerHTML = `<div class="stats">
    <div class="stat"><b>${visits.filter(v => !v.time_out).length}</b><span>${t("inside")}</span></div>
    <div class="stat"><b>${visits.filter(v => new Date(v.time_in).toDateString() === today).length}</b><span>${t("today")}</span></div>
    <div class="stat"><b>${visits.length}</b><span>${t("total")}</span></div>
  </div>
  <div class="card">
    <div class="row">
      <div><label>${t("search")}</label><input id="fq" oninput="rows()"></div>
      <div><label>Status</label><select id="fs" onchange="rows()"><option value="">${t("all")}</option><option value="in">${t("st_in")}</option><option value="out">${t("st_out")}</option></select></div>
      <div><label>${t("date")}</label><input id="fd" type="date" onchange="rows()"></div>
    </div>
    <div class="tw"><table><thead><tr><th>${t("th_in")}</th><th>${t("th_out")}</th><th>${t("th_name")}</th><th>${t("th_from")}</th><th>Customer</th><th>${t("th_rack")}</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div>
    <button class="btn sec sm" id="xb" style="margin-top:12px" onclick="exp()">${t("export")}</button>
  </div>`;
  rows();
}

function filt() {
  const q = ($("#fq")?.value || "").toLowerCase(), s = $("#fs")?.value, d = $("#fd")?.value;
  return visits.filter(v =>
    (!q || [v.name, v.company, v.customer, rk(v).join(" ")].join(" ").toLowerCase().includes(q)) &&
    (!s || (s === "in") === !v.time_out) &&
    (!d || new Date(v.time_in).toLocaleDateString("sv") === d)
  );
}

function rows() {
  $("#tb").innerHTML = filt().map(v => `<tr>
    <td>${fmt(v.time_in)}</td>
    <td>${fmt(v.time_out)}</td>
    <td>${esc(v.name)}</td>
    <td>${esc(v.company)}</td>
    <td>${esc(v.customer)}</td>
    <td>${esc(rk(v).join(", ")) || "-"}</td>
    <td><span class="tag ${v.time_out ? "out" : "in"}">${v.time_out ? t("tag_out") : t("st_in")}</span></td>
    <td>
      <button class="btn sm sec" onclick="detail(${v.id})">Detail</button>
      ${v.time_out ? "" : `<button class="btn sm" onclick="co(${v.id})">Check-out</button> `}
      <button class="btn sm dng" onclick="delV(${v.id})">${t("delete")}</button>
    </td>
  </tr>`).join("") || `<tr><td colspan="8" class="note">${t("no_data")}</td></tr>`;
}

async function co(id) {
  try { await api(`/visits/${id}/checkout`, { method: "POST" }); loadRiwayat(); } catch (e) { alert(e.message); }
}

async function delV(id) {
  if (!confirm(t("del_visit"))) return;
  try { await api(`/visits/${id}`, { method: "DELETE" }); loadRiwayat(); } catch (e) { alert(e.message); }
}

async function detail(id) {
  try {
    const v = await api(`/visits/${id}`);
    const waLink = buildFallbackWALink({ ...v, racks: rk(v) });
    $("#dc").innerHTML = `<h2>${esc(v.name)}</h2>
      <p>${esc(v.company)} · ${esc(v.phone)}<br>${t("id_no")}: ${esc(v.idno)}<br>${esc(v.customer)}${rk(v).length ? " · " + t("rack_l") + " " + esc(rk(v).join(", ")) : ""}<br>${t("purpose_l")}: ${esc(v.purpose)}<br>${t("in_l")} ${fmt(v.time_in)} · ${t("out_l")} ${fmt(v.time_out)}</p>
      <img src="${esc(v.photo)}" style="max-width:100%;border-radius:8px;margin-bottom:12px">
      <div><a class="btn sm" href="${esc(waLink)}" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none;background:#16a34a">${t("wa_resend")}</a></div>`;
    dlg.showModal();
  } catch (e) {
    alert(e.message);
  }
}

// ---------- Export Excel (.xlsx) dengan foto ----------
const imgDim = src => new Promise(res => {
  const im = new Image();
  im.onload = () => res({ w: im.width, h: im.height });
  im.onerror = () => res({ w: 4, h: 3 });
  im.src = src;
});

async function exp() {
  const list = filt();
  if (!list.length) return alert(t("no_data"));
  if (typeof ExcelJS === "undefined") return alert(t("xl_fail"));
  const btn = $("#xb"), label = btn.textContent;
  btn.disabled = true;
  try {
    // ambil detail (termasuk foto) tiap visitor, 4 permintaan sekaligus
    const full = new Array(list.length);
    let next = 0, done = 0;
    const worker = async () => {
      while (next < list.length) {
        const n = next++;
        try { full[n] = await api(`/visits/${list[n].id}`); } catch (e) { full[n] = list[n]; }
        btn.textContent = t("xl_prep") + " " + (++done) + "/" + list.length;
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(t("xl_sheet"), { views: [{ state: "frozen", ySplit: 1 }] });
    const widths = [5, 18, 18, 10, 22, 24, 16, 22, 28, 16, 34, 13, 24];
    ws.columns = t("xl_cols").split("|").map((h, i) => ({ header: h, key: "c" + i, width: widths[i] }));
    const line = { style: "thin", color: { argb: "FFCCCCCC" } };
    const border = { top: line, left: line, bottom: line, right: line };

    const hr = ws.getRow(1);
    hr.height = 26;
    hr.eachCell(c => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFA51C1C" } };
      c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      c.border = border;
    });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: widths.length } };

    // Excel menyimpan jam apa adanya, jadi geser ke waktu lokal agar tidak tampil sebagai UTC
    const loc = d => d ? new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000) : "-";

    for (let n = 0; n < full.length; n++) {
      const v = full[n];
      const mins = v.time_out ? Math.max(0, Math.round((new Date(v.time_out) - new Date(v.time_in)) / 60000)) : null;
      const row = ws.addRow([
        n + 1, loc(v.time_in), loc(v.time_out),
        mins === null ? "-" : Math.floor(mins / 60) + "h " + (mins % 60) + "m",
        v.name, v.company, String(v.phone || ""), String(v.idno || ""),
        v.customer || "-", rk(v).join(", ") || "-", v.purpose,
        v.time_out ? t("st_out") : t("st_in"), ""
      ]);
      row.height = v.photo ? 92 : 24;
      row.eachCell({ includeEmpty: true }, c => {
        c.alignment = { vertical: "middle", wrapText: true };
        c.border = border;
      });
      [1, 4, 12].forEach(i => { row.getCell(i).alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
      row.getCell(2).numFmt = "dd/mm/yyyy hh:mm";
      row.getCell(3).numFmt = "dd/mm/yyyy hh:mm";
      row.getCell(7).numFmt = "@";
      row.getCell(8).numFmt = "@";

      if (v.photo && v.photo.startsWith("data:image/")) {
        const d = await imgDim(v.photo), k = Math.min(160 / d.w, 118 / d.h);
        const id = wb.addImage({ base64: v.photo, extension: v.photo.includes("image/png") ? "png" : "jpeg" });
        ws.addImage(id, {
          tl: { col: widths.length - 1 + 0.08, row: row.number - 1 + 0.05 },
          ext: { width: Math.round(d.w * k), height: Math.round(d.h * k) }
        });
      }
    }

    const buf = await wb.xlsx.writeBuffer();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = "visitor-mettadc-" + new Date().toLocaleDateString("sv") + ".xlsx";
    a.click();
  } catch (e) {
    alert(e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

let masterRacks = [];
async function loadMaster() {
  const racks = masterRacks = await api("/racks?all=1");
  $("#body").innerHTML = `<div class="card">
    <h2>${t("add_title")}</h2>
    <div class="row">
      <div><label>${t("rack_code")}</label><input id="rc" placeholder="${t("rack_code")}"></div>
      <div><label>Customer</label><input id="rcu"></div>
      <div><label>${t("capacity")}</label><input id="rp" placeholder="20U"></div>
    </div>
    <button class="btn" onclick="addRack()">${t("add")}</button>
  </div>
  <div class="card">
    <h2>${t("master_title")} (${HALL})</h2>
    <div class="tw"><table><thead><tr><th>${t("th_rack")}</th><th>Customer</th><th>${t("capacity")}</th><th>Status</th><th></th></tr></thead><tbody>${racks.map(r => `<tr>
      <td>${esc(r.code)}</td>
      <td>${esc(r.customer) || `<span class="note">${t("empty")}</span>`}</td>
      <td>${esc(r.capacity)}</td>
      <td><span class="tag ${r.status === "aktif" ? "in" : r.status === "nonaktif" ? "red" : "out"}">${esc(r.status)}</span></td>
      <td>
        <button class="btn sm sec" onclick="editRack(${r.id})">Edit</button>
        <button class="btn sm dng" onclick="delRack(${r.id},'${esc(r.code)}')">${t("delete")}</button>
      </td>
    </tr>`).join("")}</tbody></table></div>
  </div>`;
}

async function addRack() {
  try {
    await api("/racks", { method: "POST", body: JSON.stringify({ code: $("#rc").value, customer: $("#rcu").value, capacity: $("#rp").value }) });
    loadMaster();
  } catch (e) {
    alert(e.message);
  }
}

function editRack(id) {
  const r = masterRacks.find(x => x.id === id);
  if (!r) return;
  const st = ["aktif", "nonaktif", "kosong", "internal"];
  $("#dc").innerHTML = `<h2>${t("edit_title", { c: esc(r.code) })}</h2>
    <label>${t("rack_code")}</label><input id="ec" value="${esc(r.code)}">
    <label>Customer</label><input id="ecu" value="${esc(r.customer)}">
    <label>${t("capacity")}</label><input id="ep" value="${esc(r.capacity)}">
    <label>Status</label><select id="es">${st.map(x => `<option ${x === r.status ? "selected" : ""}>${x}</option>`).join("")}</select>
    <p class="note">${t("edit_note")}</p>
    <div style="margin:12px 0"><button class="btn" onclick="saveRack(${id})">${t("save")}</button></div>`;
  dlg.showModal();
}

async function saveRack(id) {
  try {
    await api(`/racks/${id}`, { method: "PUT", body: JSON.stringify({ code: $("#ec").value, customer: $("#ecu").value, capacity: $("#ep").value, status: $("#es").value }) });
    dlg.close();
    loadMaster();
  } catch (e) {
    alert(e.message);
  }
}

async function delRack(id, code) {
  if (!confirm(t("del_rack", { c: code }))) return;
  try {
    await api(`/racks/${id}`, { method: "DELETE" });
    loadMaster();
  } catch (e) {
    alert(e.message);
  }
}

applyStatic();
route();