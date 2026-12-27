const BRANCH = "main";

const $ = (id) => document.getElementById(id);

let pass = sessionStorage.getItem("ww_pass") || "";

async function gh(path, method = "GET", body = null) {
  const resp = await fetch(`/.netlify/functions/gh?path=${encodeURIComponent(path)}`, {
    method,
    headers: { "Content-Type": "application/json", "x-admin-pass": pass },
    body: body ? JSON.stringify(body) : null,
  });
  if (resp.status === 401) { showGate(); throw new Error("unauthorized"); }
  const text = await resp.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { message: text }; }
  if (!resp.ok) throw new Error(data.message || `${resp.status}`);
  return data;
}

async function getFile(path) {
  const data = await gh(`/contents/${path}?ref=${BRANCH}`);
  const bytes = Uint8Array.from(atob(data.content.replace(/\n/g, "")), (c) => c.charCodeAt(0));
  return { content: JSON.parse(new TextDecoder("utf-8").decode(bytes)), sha: data.sha };
}

async function putFile(path, contentObj, message) {
  const { sha } = await getFile(path).catch(() => ({ sha: null }));
  return gh(`/contents/${path}`, "PUT", {
    message,
    branch: BRANCH,
    sha: sha || undefined,
    content: btoa(unescape(encodeURIComponent(JSON.stringify(contentObj, null, 2) + "\n"))),
  });
}

/* ---------------- mot de passe ---------------- */

function showGate() {
  $("gate").hidden = false;
  $("app").hidden = true;
  $("gate-pass").value = "";
  $("gate-pass").focus();
}

async function tryPass(p) {
  pass = p;
  try {
    await gh(`/actions/runs?per_page=1`);
    sessionStorage.setItem("ww_pass", p);
    $("gate").hidden = true;
    $("app").hidden = false;
    boot();
  } catch {
    $("gate-status").textContent = "mot de passe incorrect";
  }
}

/* ---------------- filtres ---------------- */

const NUM_KEYS = ["rooms_min", "rooms_max", "area_min", "area_max", "rent_net_min", "rent_net_max",
  "rent_total_min", "rent_total_max", "level_min", "level_max"];

const CHIP_GROUPS = {
  wbs: {
    el: "chips-wbs",
    multi: false,
    options: [
      { v: "", label: "toutes les offres" },
      { v: "1", label: "WBS requis" },
      { v: "0", label: "sans WBS uniquement" },
    ],
  },
  districts: { el: "chips-districts", multi: true, allLabel: "tous" },
  companies: { el: "chips-companies", multi: true, allLabel: "toutes" },
  ortsteile: { el: "chips-ortsteile", multi: true, allLabel: "tous" },
};

let ortExpanded = false;
const ORT_LIMIT = 20;

// Ortsteil chips depend on the selected Bezirke: re-render whenever they change.
function selectedBezirkIds() {
  return readChips(CHIP_GROUPS.districts); // [] = "tous" = all
}

function renderOrtsteile() {
  const bez = selectedBezirkIds();
  const cands = ORTSTEILE.filter((o) => bez.length === 0 || bez.includes(String(o.bezirk_id)));
  // live selection from the DOM (not the saved config), so adding a Bezirk keeps
  // existing Ortsteil picks; an Ortsteil is dropped only if its Bezirk was deselected
  const el0 = $(CHIP_GROUPS.ortsteile.el);
  const liveSel = el0.children.length
    ? [...el0.querySelectorAll(".chip.active:not(.chip-all)")].map((c) => c.dataset.v)
    : ((config.filters && config.filters.ortsteile) || []).map(String); // initial render: from saved config
  const sel = liveSel.filter((name) => cands.some((o) => o.name === name));
  // actifs d'abord, pour qu'ils restent visibles même dans une liste repliée
  const vis = [
    ...cands.filter((o) => sel.includes(o.name)),
    ...cands.filter((o) => !sel.includes(o.name)),
  ];
  const el = $(CHIP_GROUPS.ortsteile.el);
  el.innerHTML = "";

  const all = document.createElement("button");
  all.type = "button";
  all.className = "chip chip-all";
  all.textContent = "tous";
  all.dataset.v = "__all__";
  const allActive = sel.length === 0 || (vis.length > 0 && vis.every((o) => sel.includes(o.name)));
  if (allActive) all.classList.add("active");
  all.addEventListener("click", () => {
    const act = !all.classList.contains("active");
    el.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", act));
  });
  el.appendChild(all);

  const shown = ortExpanded ? vis : vis.slice(0, ORT_LIMIT);
  shown.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (sel.includes(o.name) ? " active" : "");
    b.textContent = o.name;
    b.dataset.v = o.name;
    b.addEventListener("click", () => {
      b.classList.toggle("active");
      const normal = [...el.querySelectorAll(".chip:not(.chip-all):not(.chip-more)")];
      all.classList.toggle("active", normal.length > 0 && normal.every((c) => c.classList.contains("active")));
    });
    el.appendChild(b);
  });

  if (vis.length > ORT_LIMIT && !ortExpanded) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "chip chip-more";
    more.textContent = `+ ${vis.length - ORT_LIMIT} de plus`;
    more.addEventListener("click", () => { ortExpanded = true; renderOrtsteile(); });
    el.appendChild(more);
  } else if (ortExpanded && vis.length > ORT_LIMIT) {
    const less = document.createElement("button");
    less.type = "button";
    less.className = "chip chip-more";
    less.textContent = "afficher moins";
    less.addEventListener("click", () => { ortExpanded = false; renderOrtsteile(); });
    el.appendChild(less);
  }
}

let config = null;
let options = { districts: [], companies: [] };

function renderChips(group, opts, selected) {
  const el = $(group.el);
  el.innerHTML = "";
  const sel = (selected || []).map(String);

  let allChip = null;
  if (group.multi) {
    allChip = document.createElement("button");
    allChip.type = "button";
    allChip.className = "chip chip-all";
    allChip.textContent = group.allLabel || "tous";
    allChip.dataset.v = "__all__";
    const allActive = opts.length > 0 && opts.every((o) => sel.includes(String(o.v)));
    if (allActive || sel.length === 0) allChip.classList.add("active");
    allChip.addEventListener("click", () => {
      const activate = !allChip.classList.contains("active");
      el.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", activate));
    });
    el.appendChild(allChip);
  }

  // actifs d'abord, pour qu'ils restent visibles même dans une liste repliée
  const sorted = opts.slice().sort((a, b) =>
    (sel.includes(String(b.v)) ? 1 : 0) - (sel.includes(String(a.v)) ? 1 : 0));

  sorted.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (sel.includes(String(o.v)) ? " active" : "");
    b.textContent = o.label;
    b.dataset.v = o.v;
    b.addEventListener("click", () => {
      if (!group.multi) {
        el.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        b.classList.add("active");
      } else {
        b.classList.toggle("active");
        const normal = [...el.querySelectorAll(".chip:not(.chip-all)")];
        allChip.classList.toggle("active", normal.length > 0 && normal.every((c) => c.classList.contains("active")));
      }
    });
    el.appendChild(b);
  });
}

function readChips(group) {
  const active = [...$(group.el).querySelectorAll(".chip.active")];
  if (active.some((c) => c.dataset.v === "__all__")) return []; // « tous » = aucun filtre
  return active.map((c) => c.dataset.v);
}

function fillForm() {
  const f = config.filters || {};
  NUM_KEYS.forEach((k) => { if ($("f-" + k)) $("f-" + k).value = f[k] ?? ""; });
  renderChips(CHIP_GROUPS.wbs, CHIP_GROUPS.wbs.options, [f.wbs ?? ""]);
  renderChips(CHIP_GROUPS.districts, options.districts.map((d) => ({ v: d.id, label: d.name })), f.districts || []);
  renderChips(CHIP_GROUPS.companies, options.companies.filter((c) => c.id !== "0").map((c) => ({ v: c.id, label: c.name.replace(/^Wohnungen der /, "") })), f.companies || []);
  renderOrtsteile();
}

function readForm() {
  const f = {};
  NUM_KEYS.forEach((k) => {
    const el = $("f-" + k);
    const v = el.value.trim();
    f[k] = v === "" ? null : Number(v);
  });
  f.wbs = readChips(CHIP_GROUPS.wbs)[0] ?? "";
  f.sort = "created_at.desc"; // toujours les plus récentes d'abord
  f.districts = readChips(CHIP_GROUPS.districts);
  f.ortsteile = readChips(CHIP_GROUPS.ortsteile);
  f.companies = readChips(CHIP_GROUPS.companies);
  config.filters = f;
  return config;
}

/* ---------------- statut (footer) ---------------- */

const STATUS_FR = {
  completed: "terminée", success: "réussie", failure: "échouée",
  in_progress: "en cours", queued: "en attente", cancelled: "annulée",
};

async function loadFooter() {
  try {
    const runs = await gh(`/actions/runs?per_page=1`);
    const r = runs.workflow_runs[0];
    $("run-status").innerHTML = r
      ? `Dernière exécution : <b>${STATUS_FR[r.status] || r.status}</b> (${STATUS_FR[r.conclusion] || r.conclusion || "—"})`
      : "pas encore d'exécution";
  } catch (e) {
    if (String(e.message) !== "unauthorized") $("run-status").textContent = "Statut indisponible : " + e.message;
  }

  try {
    const tg = (await getFile("telegram.json")).content;
    $("tg-status").textContent =
      `Telegram : ${tg.ok ? "connectée" : "non connectée"}` +
      (tg.updated ? ` · maj ${tg.updated}` : "");
  } catch (e) {
    if (String(e.message) !== "unauthorized") $("tg-status").textContent = "État du canal illisible : " + e.message;
  }
}

/* ---------------- wiring ---------------- */

$("btn-save").addEventListener("click", async () => {
  $("filter-status").textContent = "enregistrement…";
  try {
    await putFile("config.json", readForm(), "chore: update filters via admin");
    $("filter-status").textContent = "Enregistré ✔";
  } catch (e) { $("filter-status").textContent = "Erreur : " + e.message; }
});

// re-render Ortsteil chips whenever the Bezirk selection changes
$("chips-districts").addEventListener("click", () => setTimeout(renderOrtsteile, 0));

$("gate-btn").addEventListener("click", () => tryPass($("gate-pass").value));
$("gate-pass").addEventListener("keydown", (e) => { if (e.key === "Enter") tryPass($("gate-pass").value); });

// number inputs must not change on scroll wheel
document.addEventListener("wheel", (e) => {
  if (e.target instanceof Element && e.target.matches("input[type=number]")) {
    e.preventDefault();
    e.target.blur();
  }
}, { passive: false });

/* ---------------- boot ---------------- */

async function boot() {
  try {
    config = (await getFile("config.json")).content;
    try { options = (await getFile("options.json")).content; } catch { /* premier run */ }
    fillForm();
    $("boot-status").hidden = true;
    $("status-body").hidden = false;
    await loadFooter();
  } catch (e) {
    if (String(e.message) !== "unauthorized") {
      $("boot-status").textContent = "Erreur au chargement : " + e.message;
      $("boot-status").hidden = false;
      $("status-body").hidden = false;
    }
  }
}

if (pass) {
  tryPass(pass);
} else {
  showGate();
}
