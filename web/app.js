/* ===== MotionGrapher platform ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ago = (ts) => {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return s + "s ago";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
};

/* ---- Toasts ---- */
function toast(msg, type = "") {
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.textContent = msg;
  $("#toasts").appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 300); }, 3200);
}

/* ---- Modal ---- */
function openModal(html) { $("#modal").innerHTML = html; $("#modalBg").classList.add("on"); }
function closeModal() { $("#modalBg").classList.remove("on"); }
$("#modalBg").addEventListener("click", (e) => { if (e.target === $("#modalBg")) closeModal(); });

/* ===== Brand-kit store (localStorage) ===== */
const KIT_KEY = "mg_kits_v1", ACTIVE_KEY = "mg_active_v1";
const FONTS = ["Sora", "Poppins", "Montserrat", "Archivo", "Inter"];
const SEED = [
  { id: "i360", name: "Intelligence360", colors: { primary: "#0d1b2e", accent: "#4dabf7", surface: "#e8f4ff", ink: "#0d1b2e", muted: "#7ba7cc" }, fonts: { heading: "Sora", body: "Inter" }, logoUrl: null, corner: "sharp" },
  { id: "kopi", name: "Kopi Senja", colors: { primary: "#2b1a12", accent: "#f5a623", surface: "#fff6ec", ink: "#2b1a12", muted: "#b58a6a" }, fonts: { heading: "Poppins", body: "Inter" }, logoUrl: null, corner: "soft" },
];
let KITS = [], ACTIVE = "i360";

// Brand kits are server-persisted (so they appear on every device/deployment).
// On first load we also migrate any kits this browser still has in localStorage.
async function loadKits() {
  // local cache first (instant paint / offline fallback)
  try {
    const cached = JSON.parse(localStorage.getItem(KIT_KEY) || "[]");
    if (cached.length) { KITS = cached; ACTIVE = localStorage.getItem(ACTIVE_KEY) || cached[0].id; }
  } catch {}
  try {
    const server = await (await fetch("/api/brandkits")).json();
    let kits = server.kits || [];
    let active = server.activeId;
    // migrate browser-local custom kits that aren't on the server yet
    let local = [];
    try { local = JSON.parse(localStorage.getItem(KIT_KEY) || "[]"); } catch {}
    const serverIds = new Set(kits.map((k) => k.id));
    const migrate = local.filter((k) => !serverIds.has(k.id));
    if (migrate.length) { kits = kits.concat(migrate); await putKits(kits, active); toast(`${migrate.length} local brand kit(s) added to this server`, "success"); }
    KITS = kits; ACTIVE = kits.some((k) => k.id === active) ? active : kits[0].id;
  } catch {
    if (!KITS.length) { KITS = JSON.parse(JSON.stringify(SEED)); ACTIVE = "i360"; }
  }
  cacheKits();
}
function cacheKits() { localStorage.setItem(KIT_KEY, JSON.stringify(KITS)); localStorage.setItem(ACTIVE_KEY, ACTIVE); }
async function putKits(kits, activeId) {
  const r = await fetch("/api/brandkits", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kits, activeId }) });
  return r.json();
}
function saveKits() { cacheKits(); putKits(KITS, ACTIVE).catch(() => toast("Couldn't save kits to server", "error")); }
const activeKit = () => KITS.find((k) => k.id === ACTIVE) || KITS[0];
const selectedKit = () => KITS.find((k) => k.id === $("#brandSel").value) || activeKit();

/* ===== Router ===== */
const VIEWS = { create: initCreate, library: loadLibrary, brands: renderKits, templates: loadTemplates };
function go(view) {
  if (!VIEWS[view]) view = "create";
  $$(".view").forEach((v) => v.classList.toggle("on", v.id === "view-" + view));
  $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
  if (location.hash.slice(1) !== view) location.hash = view;
  VIEWS[view]();
}
$$("#nav button").forEach((b) => (b.onclick = () => go(b.dataset.view)));
window.addEventListener("hashchange", () => go(location.hash.slice(1) || "create"));

/* ===== Capabilities ===== */
let CAPS = { aiBackgrounds: false, provider: "AI" };
async function loadCaps() {
  try { CAPS = await (await fetch("/api/capabilities")).json(); } catch {}
  const on = CAPS.aiBackgrounds;
  $("#aiDot").classList.toggle("off", !on);
  $("#aiStatus").textContent = "AI backdrops: " + (on ? CAPS.provider : "off");
  const wrap = $("#aiToggleWrap"), bg = $("#aiBg");
  if (on) {
    $("#aiHint").textContent = `— real image per scene via ${CAPS.provider}. Storyboards only. ~pennies/scene.`;
    $("#aiCostNote").innerHTML = " · AI shots <b>~$0.01 ea</b>";
  } else {
    wrap.classList.add("disabled"); bg.disabled = true;
    $("#aiHint").textContent = "— needs a provider key (FAL_KEY) on the server. Ask Claudy to wire it.";
  }
}

/* ===== CREATE ===== */
const EXAMPLES = [
  "3 angka pencapaian tahun ini: 12.400 pesanan, 98% puas, omzet naik 3.2x",
  "Slogan brand: bikin konten video kelas agency tanpa tim agency",
  "Logo intro, tagline 'video gerak untuk brand yang bergerak', motiongrapher.app",
  "00-03 hook: kelola apotek masih manual?  03-06 reveal: dashboard otomatis modern  06-08 fitur: stok, kasir, laporan  08-10 cta: upgrade sekarang, digital360.id",
];
let createReady = false, fmt = "square", duration = 5, logoData = null, engine = "template";
function initCreate() {
  renderBrandSelector();
  if (createReady) return;
  createReady = true;

  const exEl = $("#examples");
  EXAMPLES.forEach((t) => { const c = document.createElement("span"); c.className = "chip"; c.textContent = t.slice(0, 46) + (t.length > 46 ? "…" : ""); c.onclick = () => { $("#brief").value = t; }; exEl.appendChild(c); });

  $$("#format button").forEach((b) => (b.onclick = () => {
    $$("#format button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); fmt = b.dataset.f;
    $("#stage").className = "stage " + fmt;
  }));
  const durEl = $("#dur");
  durEl.oninput = () => { duration = +durEl.value; $("#durVal").textContent = duration + "s"; };

  $$("#engine button").forEach((b) => (b.onclick = () => {
    $$("#engine button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); engine = b.dataset.e;
    $("#engineNote").textContent = engine === "author"
      ? "Author: Claude Code writes bespoke animation code for THIS brief — unique each time, more ambitious. Slower (~30–90s) & experimental; falls back to templates if it errors."
      : "Smart: fast, picks a polished template + animation styles. Reliable.";
  }));

  $("#go").onclick = runGenerate;
}
function renderBrandSelector() {
  const sel = $("#brandSel");
  if (!sel) return;
  sel.innerHTML = KITS.map((k) => `<option value="${k.id}" ${k.id === ACTIVE ? "selected" : ""}>${esc(k.name)}${k.id === ACTIVE ? " (active)" : ""}</option>`).join("");
}
function showProgress(stageName, label, pct) {
  const steps = ["directing", "rendering", "done"];
  const idx = steps.indexOf(stageName === "queued" ? "directing" : stageName);
  $("#stage").innerHTML = `<div class="prog">
    <div class="stage-label">${esc(label)}</div>
    <div class="bar"><div class="fill" style="width:${Math.round(pct * 100)}%"></div></div>
    <div class="steps"><span>${idx >= 0 ? "<b>① Naskah</b>" : "① Naskah"}</span><span>${idx >= 1 ? "<b>② Render</b>" : "② Render"}</span><span>${idx >= 2 ? "<b>③ Selesai</b>" : "③ Selesai"}</span></div>
  </div>`;
}
async function runGenerate() {
  const brief = $("#brief").value.trim();
  const err = $("#err"), go = $("#go"), stage = $("#stage"), meta = $("#meta");
  if (!brief) { err.style.display = "block"; err.textContent = "Write a brief first."; return; }
  err.style.display = "none"; go.disabled = true; go.textContent = "Working…";
  meta.innerHTML = ""; showProgress("queued", "Mengantre…", 0.04);
  const brand = selectedKit();
  try {
    const r = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief, format: fmt, durationSeconds: duration, engine, aiBackgrounds: $("#aiBg").checked && !$("#aiBg").disabled, brand }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "request failed");
    let creep = 0.08;
    while (true) {
      await sleep(650);
      const j = await (await fetch("/api/job/" + d.jobId)).json();
      if (j.stage === "directing") { creep = Math.min(0.45, creep + 0.04); showProgress("directing", j.label, creep); }
      else if (j.stage === "rendering") showProgress("rendering", j.label, 0.5 + j.progress * 0.45);
      else if (j.stage === "done") { renderResult(j.result); toast("Video ready — saved to Library", "success"); break; }
      else if (j.stage === "error") throw new Error(j.error || "job failed");
    }
  } catch (e) {
    stage.innerHTML = `<div class="empty"><div class="big">⚠</div>${esc(e.message)}</div>`;
    toast(e.message, "error");
  } finally { go.disabled = false; go.textContent = "Generate video"; }
}
function renderResult(v) {
  $("#stage").innerHTML = `<video src="${v.videoUrl}" autoplay loop muted playsinline></video>`;
  const scenes = v.props && Array.isArray(v.props.scenes) ? v.props.scenes : null;
  $("#meta").innerHTML = `
    <div><span class="badge">${v.templateId}</span> · ${v.durationSeconds}s${v.aiImages ? ` · <span class="badge gold">${v.aiImages} AI shots</span>` : ""}</div>
    ${v.rationale ? `<div>${esc(v.rationale)}</div>` : ""}
    ${scenes ? `<div class="scene-list">${scenes.map((s) => `<div class="scene-row"><span class="t">${esc(s.type)}</span><span class="s">${s.seconds}s</span> ${esc(s.title || s.cta || (s.items || []).join(" · "))}</div>`).join("")}</div>` : ""}
    <div>director <b>${v.timings.directorMs}ms</b> · render <b>${v.timings.renderMs}ms</b></div>
    <a class="dl" href="${v.videoUrl}" download>↓ download mp4</a>`;
}

/* ===== LIBRARY ===== */
async function loadLibrary() {
  const c = $("#libContent");
  c.innerHTML = `<div class="empty-state"><div class="spin" style="margin:0 auto"></div></div>`;
  let items = [];
  try { items = await (await fetch("/api/history")).json(); } catch {}
  if (!items.length) {
    c.innerHTML = `<div class="empty-state"><div class="big">▤</div>No videos yet.<br>Generate your first one in Create.<br><button class="btn btn-primary" onclick="go('create')">Go to Create</button></div>`;
    return;
  }
  c.innerHTML = `<div class="grid-cards">${items.map(libCard).join("")}</div>`;
}
function libCard(it) {
  return `<div class="vcard" data-id="${it.id}">
    <div class="thumb" onclick="playVideo('${it.videoUrl}')"><video src="${it.videoUrl}#t=0.5" preload="metadata" muted></video><div class="play">▶</div></div>
    <div class="body">
      <div class="vtitle">${esc(it.brief.slice(0, 90))}${it.brief.length > 90 ? "…" : ""}</div>
      <div class="vmeta"><span class="badge">${it.templateId}</span><span class="badge">${it.format}</span><span class="badge">${it.durationSeconds}s</span>${it.aiImages ? `<span class="badge gold">${it.aiImages} AI</span>` : ""}<span class="when">${ago(it.createdAt)}</span></div>
      <div class="vacts"><a class="btn btn-ghost btn-sm" href="${it.videoUrl}" download>↓ Download</a><button class="btn btn-danger btn-sm" onclick="delVideo('${it.id}')">Delete</button></div>
    </div></div>`;
}
function playVideo(url) {
  openModal(`<video src="${url}" controls autoplay loop style="width:100%;border-radius:10px;background:#000"></video>`);
}
async function delVideo(id) {
  if (!confirm("Delete this video permanently?")) return;
  try { await fetch("/api/history/" + id, { method: "DELETE" }); toast("Deleted", "success"); loadLibrary(); }
  catch { toast("Delete failed", "error"); }
}

/* ===== BRAND KITS ===== */
function renderKits() {
  $("#kitGrid").innerHTML = KITS.map(kitCard).join("");
}
function kitCard(k) {
  const c = k.colors;
  return `<div class="kcard ${k.id === ACTIVE ? "active" : ""}">
    ${k.id === ACTIVE ? '<span class="kactive">ACTIVE</span>' : ""}
    <h3>${esc(k.name)}</h3>
    <div class="kbar"><span style="background:${c.primary}"></span><span style="background:${c.accent}"></span><span style="background:${c.surface}"></span></div>
    <div class="kmeta">${esc(k.fonts.heading)} · ${k.corner} corners${k.logoUrl ? " · logo ✓" : ""}</div>
    <div class="vacts">
      ${k.id === ACTIVE ? '<button class="btn btn-ghost btn-sm" disabled>Active</button>' : `<button class="btn btn-primary btn-sm" onclick="setActiveKit('${k.id}')">Set active</button>`}
      <button class="btn btn-ghost btn-sm" onclick="editKit('${k.id}')">Edit</button>
      ${KITS.length > 1 ? `<button class="btn btn-danger btn-sm" onclick="delKit('${k.id}')">Delete</button>` : ""}
    </div></div>`;
}
function setActiveKit(id) { ACTIVE = id; saveKits(); renderKits(); renderBrandSelector(); toast("Active brand kit updated", "success"); }
function delKit(id) {
  if (!confirm("Delete this brand kit?")) return;
  KITS = KITS.filter((k) => k.id !== id);
  if (ACTIVE === id) ACTIVE = KITS[0].id;
  saveKits(); renderKits(); renderBrandSelector(); toast("Brand kit deleted");
}
let editLogo = null;
function editKit(id) {
  const k = id ? KITS.find((x) => x.id === id) : { name: "", colors: { primary: "#0d1b2e", accent: "#4dabf7", surface: "#e8f4ff" }, fonts: { heading: "Sora" }, corner: "sharp", logoUrl: null };
  editLogo = k.logoUrl || null;
  const c = k.colors;
  openModal(`
    <h2>${id ? "Edit" : "New"} brand kit</h2>
    <div class="field"><span class="label">Name</span><input type="text" id="kName" value="${esc(k.name)}" placeholder="Brand name" /></div>
    <div class="field"><span class="label">Colors</span><div class="swatches">
      <div class="swatch"><input type="color" id="kPrimary" value="${c.primary}"><span>primary</span></div>
      <div class="swatch"><input type="color" id="kAccent" value="${c.accent}"><span>accent</span></div>
      <div class="swatch"><input type="color" id="kSurface" value="${c.surface}"><span>surface</span></div>
      <div class="mini-field" style="margin-left:auto"><select id="kFont">${FONTS.map((f) => `<option ${f === k.fonts.heading ? "selected" : ""}>${f}</option>`).join("")}</select><span>heading font</span></div>
      <div class="mini-field"><select id="kCorner"><option value="sharp" ${k.corner === "sharp" ? "selected" : ""}>sharp</option><option value="soft" ${k.corner === "soft" ? "selected" : ""}>soft</option></select><span>corners</span></div>
    </div></div>
    <div class="logo-up">
      <span class="label">Logo (optional)</span>
      <label class="logo-btn" for="kLogo">↑ Upload logo</label>
      <input type="file" id="kLogo" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden />
      <div class="logo-prev" id="kLogoPrev" style="${editLogo ? "" : "display:none"}"><img id="kLogoImg" src="${editLogo || ""}" /><span class="logo-x" onclick="clearKitLogo()">✕ remove</span></div>
    </div>
    <div class="btn-row"><button class="btn btn-primary" onclick="saveKit('${id || ""}')">Save kit</button><button class="btn btn-ghost" onclick="closeModal()">Cancel</button></div>
  `);
  $("#kLogo").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 4 * 1024 * 1024) { toast("Logo too large (max 4MB)", "error"); return; }
    const fr = new FileReader(); fr.onload = () => { editLogo = fr.result; $("#kLogoImg").src = editLogo; $("#kLogoPrev").style.display = "flex"; }; fr.readAsDataURL(f);
  };
}
function clearKitLogo() { editLogo = null; $("#kLogoPrev").style.display = "none"; }
function saveKit(id) {
  const name = $("#kName").value.trim();
  if (!name) { toast("Name required", "error"); return; }
  const primary = $("#kPrimary").value;
  const kit = {
    id: id || "k" + Math.random().toString(36).slice(2, 8),
    name,
    colors: { primary, accent: $("#kAccent").value, surface: $("#kSurface").value, ink: primary, muted: "#7ba7cc" },
    fonts: { heading: $("#kFont").value, body: "Inter" },
    logoUrl: editLogo, corner: $("#kCorner").value,
  };
  const i = KITS.findIndex((k) => k.id === kit.id);
  if (i >= 0) KITS[i] = kit; else KITS.push(kit);
  saveKits(); renderKits(); renderBrandSelector(); closeModal();
  toast(id ? "Brand kit saved" : "Brand kit created", "success");
}
$("#newKit").onclick = () => editKit(null);

// Export / import — carry kits between your local app and the online one.
$("#exportKits").onclick = () => {
  const blob = new Blob([JSON.stringify({ kits: KITS, activeId: ACTIVE }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "motiongrapher-brandkits.json"; a.click();
  toast("Exported brand kits", "success");
};
$("#importKits").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const data = JSON.parse(fr.result);
      const incoming = Array.isArray(data) ? data : data.kits;
      if (!Array.isArray(incoming) || !incoming.length) throw new Error("no kits in file");
      const byId = new Map(KITS.map((k) => [k.id, k]));
      incoming.forEach((k) => { if (k && k.id && k.name) byId.set(k.id, k); }); // imported wins on id clash
      KITS = [...byId.values()];
      saveKits(); renderKits(); renderBrandSelector();
      toast(`Imported ${incoming.length} brand kit(s)`, "success");
    } catch (err) { toast("Import failed: " + err.message, "error"); }
    e.target.value = "";
  };
  fr.readAsText(f);
};

/* ===== TEMPLATES ===== */
const SCENE_DOCS = [
  ["hook", "Problem / opening — scale-bounce headline over drifting particles."],
  ["statement", "One punchy word/line flying in from depth (Connect / Scale)."],
  ["device", "Floating phone — cursor clicks an app icon, screen bursts open."],
  ["network", "Neural-network nodes & edges pulsing and connecting."],
  ["reveal", "2.5D glass dashboard assembling from particles."],
  ["dataviz", "Holographic charts orbiting a glowing core."],
  ["core", "Crystal shards converging into a rotating tech core."],
  ["flashFeatures", "Rapid-flash feature words."],
  ["cta", "Logo implosion + shockwave + CTA + URL."],
];
const TEXTFX_DOCS = [
  ["chars-rise", "Per-character stagger rise (GSAP SplitText)."],
  ["chars-blur", "Soft blur-in per character — premium/elegant."],
  ["word-rise", "Words sweep up behind a clip mask — editorial."],
  ["line-mask", "Whole line slides up behind a mask."],
  ["typewriter", "Types out char-by-char with a blinking cursor."],
  ["scramble", "Decodes from random glyphs (GSAP ScrambleText) — data/AI/tech."],
  ["elastic", "Springy scale-bounce — punchy, 'hentakan'."],
  ["flip3d", "Characters flip in on the X-axis — bold."],
  ["wave", "Characters float in on a sine wave — energetic."],
  ["fade-zoom", "Whole line rushes in from depth — cinematic."],
];
const BG_DOCS = [
  ["grid", "Perspective tech grid + glow orbs (default)."],
  ["aurora", "Flowing colored glow blobs — premium."],
  ["mesh", "Soft drifting gradient mesh."],
  ["bokeh", "Dreamy out-of-focus light circles."],
  ["scanlines", "Retro CRT scanlines + sweep — terminal/tech."],
  ["starfield", "Parallax star depth — space/launch."],
  ["solid", "Flat brand color — minimal."],
];
async function loadTemplates() {
  let tpls = [];
  try { tpls = await (await fetch("/api/templates")).json(); } catch {}
  $("#tplGrid").innerHTML = tpls.map((t) => `<div class="tcard">
    <h3>${t.id}${t.id === "Storyboard" ? ' <span class="tag">multi-scene</span>' : ""}</h3>
    <p>${esc(t.brief.split(".")[0])}.</p>
    <button class="btn btn-ghost btn-sm" onclick="useTemplate('${t.id}')">Use in Create</button>
  </div>`).join("");
  const docCard = ([n, d]) => `<div class="tcard"><h3><span class="tag">${n}</span></h3><p>${d}</p></div>`;
  $("#sceneGrid").innerHTML = SCENE_DOCS.map(docCard).join("");
  $("#textfxGrid").innerHTML = TEXTFX_DOCS.map(docCard).join("");
  $("#bgGrid").innerHTML = BG_DOCS.map(docCard).join("");
}
const TEMPLATE_HINTS = {
  StatReel: "3 angka pencapaian: 12.400 pesanan, 98% puas, omzet naik 3.2x",
  KineticQuote: "Slogan brand: [tulis tagline punchy di sini]",
  LogoSting: "Logo intro untuk [brand], tagline '[tagline]', [website]",
  ProductPromo: "Promo [produk], diskon dari [harga lama] jadi [harga baru], [benefit], pesan via WhatsApp",
  Explainer: "Cara kerja dalam 3 langkah: [langkah 1], [langkah 2], [langkah 3]",
  Storyboard: "00-03 hook: [masalah]  03-06 reveal: [solusi]  06-08 fitur: [a], [b], [c]  08-10 cta: [ajakan], [website]",
};
function useTemplate(id) {
  go("create");
  $("#brief").value = TEMPLATE_HINTS[id] || "";
  $("#brief").focus();
  toast(`Brief pre-filled for ${id} — edit and generate`, "success");
}

/* ===== Boot ===== */
(async () => {
  await loadKits();
  loadCaps();
  go(location.hash.slice(1) || "create");
})();
