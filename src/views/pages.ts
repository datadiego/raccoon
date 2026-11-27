const styles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap');

  :root {
    color-scheme: dark;
    --bg: #1d2021;
    --bg-rgb: 29, 32, 33;
    --surface: #282828;
    --surface-rgb: 40, 40, 40;
    --surface-2: #3c3836;
    --surface-3: #504945;
    --border: #504945;
    --border-soft: #3c3836;
    --border-hover: #665c54;
    --text: #ebdbb2;
    --text-strong: #fbf1c7;
    --text-soft: #d5c4a1;
    --muted: #a89984;
    --dim: #928374;
    --accent: #b8bb26;
    --accent-dark: #98971a;
    --accent-rgb: 184, 187, 38;
    --red: #fb4934;
    --speed-fast: #8ec07c;
    --speed-normal: #d3869b;
    --speed-slow: #fabd2f;
    --speed-very-slow: #fb4934;
    --speed-varies: #83a598;
    --shadow: 0 8px 24px rgba(0, 0, 0, .35);
  }

  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    color: var(--text); background:
      radial-gradient(circle at 12% -10%, rgba(var(--accent-rgb), .10), transparent 42%),
      radial-gradient(circle at 90% 0%, rgba(211, 134, 155, .07), transparent 38%),
      var(--bg);
  }
  button, input { font: inherit; }
  button { cursor: pointer; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  code, pre { font-family: 'DM Mono', ui-monospace, SFMono-Regular, monospace; }

  .app-header {
    height: 72px; display: flex; align-items: center; justify-content: space-between;
    gap: 24px; padding: 0 28px; position: sticky; top: 0; z-index: 5;
    border-bottom: 1px solid var(--border-soft);
    background: rgba(var(--bg-rgb), .82); backdrop-filter: blur(12px);
  }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand-mark {
    width: 40px; height: 40px; display: grid; place-items: center;
    border-radius: 11px; font-weight: 700; color: var(--accent);
    background: linear-gradient(145deg, var(--surface-3), var(--surface));
    border: 1px solid var(--accent-dark); box-shadow: 0 0 24px rgba(var(--accent-rgb), .13);
  }
  .brand h1 { margin: 0; font-size: 17px; letter-spacing: -.02em; color: var(--text-strong); }
  .brand p { margin: 2px 0 0; font-size: 12px; color: var(--muted); }
  .tabs { display: flex; gap: 6px; }
  .tabs a {
    padding: 12px 18px; font-size: 13px; font-weight: 500; text-decoration: none;
    color: var(--muted); border-bottom: 2px solid transparent;
  }
  .tabs a:hover { color: var(--text-soft); }
  .tabs a.active { color: var(--accent); border-bottom-color: var(--accent); }
  .content { max-width: 900px; margin: 0 auto; padding: 28px 24px 48px; }
  .page-title { margin: 0 0 20px; font-size: 20px; letter-spacing: -.02em; color: var(--text-strong); }

  .panel {
    padding: 18px; margin-bottom: 16px; border-radius: 10px;
    background: rgba(var(--surface-rgb), .4); border: 1px solid var(--border-soft);
  }
  .panel-title {
    display: flex; align-items: center; gap: 8px; margin: 0 0 14px; padding-bottom: 11px;
    border-bottom: 1px solid var(--border-soft); font-size: 14px; color: var(--text-strong);
  }
  .form-row { display: flex; gap: 8px; }
  .input {
    flex: 1; min-width: 0; height: 38px; padding: 0 12px; outline: none;
    color: var(--text); background: var(--bg);
    border: 1px solid var(--border); border-radius: 9px; font-size: 13px;
  }
  .input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), .14); }
  .btn {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 8px 14px; border-radius: 8px; font-size: 13px; font-weight: 500;
    color: var(--text); background: var(--surface-2); border: 1px solid var(--border);
    transition: background .15s, border-color .15s, transform .15s;
  }
  .btn:hover:not(:disabled) { background: var(--surface-3); border-color: var(--border-hover); }
  .btn:active:not(:disabled) { transform: translateY(1px); }
  .btn-primary {
    background: linear-gradient(180deg, var(--accent), var(--accent-dark));
    border-color: var(--accent-dark); color: #1d2021; font-weight: 600;
  }
  .btn-ghost { background: transparent; }
  .btn-danger { color: var(--red); border-color: rgba(251, 73, 52, .25); }
  .btn-danger:hover:not(:disabled) { background: rgba(251, 73, 52, .1); border-color: rgba(251, 73, 52, .45); }

  .status { margin: 10px 0 0; font-size: 12px; color: var(--muted); }
  .status:empty { display: none; }
  .status.ok, .status.error {
    padding: 8px 10px; border-radius: 8px; border: 1px solid transparent;
  }
  .status.ok { color: var(--accent); background: rgba(var(--accent-rgb), .09); border-color: rgba(var(--accent-rgb), .25); }
  .status.error { color: var(--red); background: rgba(251, 73, 52, .09); border-color: rgba(251, 73, 52, .28); }

  .btn-sm { padding: 4px 9px; font-size: 11px; }
  .btn.active { color: var(--accent); border-color: var(--accent-dark); background: rgba(var(--accent-rgb), .1); }
  .module-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
  .module-group { padding: 14px; border-radius: 9px; border: 1px solid var(--border-soft); background: rgba(var(--surface-rgb), .55); }
  .module-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 10px; }
  .module-group h3 {
    margin: 0; font-size: 9.5px; font-weight: 700; letter-spacing: .12em;
    text-transform: uppercase; color: var(--muted);
  }
  .check { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text); cursor: pointer; }
  .check input { accent-color: var(--accent); }
  .check.active { color: var(--accent); }
  .module-tooltip {
    position: fixed; z-index: 50; max-width: 320px; padding: 9px 11px;
    color: var(--text); font-size: 12px; line-height: 1.45;
    background: var(--surface); border: 1px solid var(--border-hover);
    border-radius: 8px; box-shadow: 0 8px 24px rgba(0, 0, 0, .35);
    pointer-events: none; opacity: 0; visibility: hidden; transition: opacity .12s;
  }
  .module-tooltip.visible { opacity: 1; visibility: visible; }
  .tooltip-speed {
    margin-top: 7px; padding-top: 7px;
    border-top: 1px solid var(--border-soft);
  }
  .tooltip-speed-label { color: var(--muted); }
  .tooltip-speed-value { font-weight: 600; }
  .tooltip-speed-value[data-speed="rápido"] { color: var(--speed-fast); }
  .tooltip-speed-value[data-speed="normal"] { color: var(--speed-normal); }
  .tooltip-speed-value[data-speed="lento"] { color: var(--speed-slow); }
  .tooltip-speed-value[data-speed="extremadamente lento"] { color: var(--speed-very-slow); }
  .tooltip-speed-value[data-speed="varía dependiendo del sitio"] { color: var(--speed-varies); }

  .output {
    min-height: 1.2rem; margin: 0; padding: 12px; white-space: pre-wrap;
    font-size: 12px; line-height: 1.55; color: var(--text-soft);
    background: var(--bg); border: 1px solid var(--border); border-radius: 9px;
  }
  .output.running { color: var(--accent); border-color: rgba(var(--accent-rgb), .35); }
  .output.error { color: var(--red); border-color: rgba(251, 73, 52, .4); }

  .result-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .result-item { border: 1px solid var(--border-soft); border-radius: 9px; background: var(--surface); }
  .result-item.highlight { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), .14); }
  .result-item.running { opacity: .62; border-style: dashed; }
  .run-badge {
    display: inline-block; margin-right: 8px; padding: 2px 7px; border-radius: 999px;
    font-size: 10px; font-weight: 600;
    color: var(--speed-slow); background: rgba(250, 189, 47, .12);
    border: 1px solid rgba(250, 189, 47, .3);
  }
  .run-badge.error { color: var(--red); background: rgba(251, 73, 52, .1); border-color: rgba(251, 73, 52, .3); }
  .result-item summary {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 12px 14px; cursor: pointer; font-size: 13px; color: var(--text);
    border-radius: 9px;
  }
  .result-item summary span { flex: 1; min-width: 0; }
  .result-item summary:hover { background: var(--surface-2); }
  #clear-results { margin-left: auto; }
  .result-body { padding: 0 14px 14px; }
  .report-duration { margin: 0; font-size: 12px; color: var(--text-soft); }
  .report-total { margin: 6px 0 0; font-size: 12px; color: var(--accent); }
  .result-section { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border-soft); }
  .result-section h3 {
    margin: 0 0 6px; font-size: 9.5px; font-weight: 700; letter-spacing: .12em;
    text-transform: uppercase; color: var(--muted);
  }
  .result-section pre { margin: 0; font-size: 12px; line-height: 1.55; color: var(--text-soft); white-space: pre-wrap; }
  .empty { margin: 0; font-size: 13px; color: var(--muted); }
`;

function layout(active: string, content: string): string {
  const tab = (name: string, label: string) =>
    `<a href="/${name}" class="${active === name ? "active" : ""}">${label}</a>`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>raccoon — ${active}</title>
  <style>${styles}</style>
</head>
<body>
  <div class="app-shell">
    <header class="app-header">
      <div class="brand">
        <span class="brand-mark">R</span>
        <div><h1>raccoon</h1><p>recon toolkit</p></div>
      </div>
      <nav class="tabs">${tab("resolvers", "Resolvers")}${tab("scan", "Scan")}${tab("resultados", "Resultados")}</nav>
    </header>
    <main class="content">${content}</main>
  </div>
</body>
</html>`;
}

function resolversScript(): string {
  return `
<script>
  const form = document.getElementById("validate-form");
  const urlInput = document.getElementById("source-url");
  const status = document.getElementById("status");
  const list = document.getElementById("resolver-list");

  function render(items) {
    list.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "Sin resolvers validados todavía.";
      list.append(empty);
      return;
    }
    for (const item of items) {
      const li = document.createElement("li");
      li.textContent = item.address;
      list.append(li);
    }
  }

  async function refresh() {
    const response = await fetch("/api/resolvers");
    const data = await response.json();
    render(data.resolvers);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    status.className = "status";
    status.textContent = "Validando...";
    try {
      const response = await fetch("/api/resolvers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.value })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Error al validar");
      status.className = "status ok";
      status.textContent = data.count + " resolvers válidos guardados.";
      await refresh();
    } catch (error) {
      status.className = "status error";
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("clear").addEventListener("click", async () => {
    await fetch("/api/resolvers", { method: "DELETE" });
    status.className = "status ok";
    status.textContent = "Lista vaciada.";
    await refresh();
  });

  refresh();
</script>`;
}

export function resolversPage(): string {
  return layout(
    "resolvers",
    `<h1 class="page-title">Resolvers</h1>
<section class="panel">
  <h2 class="panel-title">Validar lista</h2>
  <form id="validate-form" class="form-row">
    <input id="source-url" class="input" type="url" value="https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt" required>
    <button class="btn btn-primary" type="submit">Validar</button>
  </form>
  <p id="status" class="status"></p>
</section>
<section class="panel">
  <h2 class="panel-title">Servidores válidos</h2>
  <p><button id="clear" class="btn btn-ghost" type="button">Vaciar lista</button></p>
  <ul id="resolver-list" class="result-list"></ul>
</section>
${resolversScript()}`
  );
}

function scanScript(): string {
  return `
<script>
  const form = document.getElementById("scan-form");
  const targetInput = document.getElementById("target");
  const output = document.getElementById("scan-output");

  function modulesIn(root) {
    return Array.from(root.querySelectorAll('input[name="module"]'));
  }

  function allSelected(root) {
    const checkboxes = modulesIn(root);
    return checkboxes.length > 0 && checkboxes.every((checkbox) => checkbox.checked);
  }

  function syncButtons() {
    document.getElementById("select-all").classList.toggle("active", allSelected(document));
    for (const button of document.querySelectorAll("[data-select-section]")) {
      button.classList.toggle("active", allSelected(button.closest("[data-module-section]")));
    }
  }

  function toggleModules(root) {
    const checked = allSelected(root);
    for (const checkbox of modulesIn(root)) checkbox.checked = !checked;
    syncButtons();
  }

  document.getElementById("select-all").addEventListener("click", () => toggleModules(document));
  for (const button of document.querySelectorAll("[data-select-section]")) {
    button.addEventListener("click", () => toggleModules(button.closest("[data-module-section]")));
  }
  for (const checkbox of modulesIn(document)) {
    checkbox.addEventListener("change", syncButtons);
  }
  syncButtons();

  const tooltip = document.createElement("div");
  tooltip.className = "module-tooltip";
  document.body.append(tooltip);

  function placeTooltip(x, y) {
    const pad = 12;
    const rect = tooltip.getBoundingClientRect();
    let left = x + 14;
    let top = y + 14;
    if (left + rect.width > window.innerWidth - pad) left = x - rect.width - 14;
    if (top + rect.height > window.innerHeight - pad) top = y - rect.height - 14;
    tooltip.style.left = Math.max(pad, left) + "px";
    tooltip.style.top = Math.max(pad, top) + "px";
  }

  function showTooltip(label, event) {
    const description = document.createElement("div");
    description.textContent = label.dataset.doc;

    const speed = document.createElement("div");
    speed.className = "tooltip-speed";
    const speedLabel = document.createElement("span");
    speedLabel.className = "tooltip-speed-label";
    speedLabel.textContent = "Velocidad: ";
    const speedValue = document.createElement("span");
    speedValue.className = "tooltip-speed-value";
    speedValue.dataset.speed = label.dataset.speed;
    speedValue.textContent = label.dataset.speed;
    speed.append(speedLabel, speedValue);

    tooltip.replaceChildren(description, speed);
    tooltip.classList.add("visible");
    if (event && "clientX" in event) {
      placeTooltip(event.clientX, event.clientY);
    } else {
      const rect = label.getBoundingClientRect();
      placeTooltip(rect.right, rect.bottom);
    }
  }

  function hideTooltip() {
    tooltip.classList.remove("visible");
  }

  for (const label of document.querySelectorAll("[data-doc]")) {
    label.addEventListener("mouseenter", (event) => showTooltip(label, event));
    label.addEventListener("mousemove", (event) => placeTooltip(event.clientX, event.clientY));
    label.addEventListener("mouseleave", hideTooltip);
    label.addEventListener("focus", () => showTooltip(label));
    label.addEventListener("blur", hideTooltip);
  }

  function formatResults(results) {
    const sections = [];
    if (results.domain.length) sections.push("Dominios:\\n" + results.domain.join("\\n"));
    if (results.subdomain.length) sections.push("Subdominios:\\n" + results.subdomain.join("\\n"));
    return sections.length ? sections.join("\\n\\n") : "Sin resultados.";
  }

  const status = document.getElementById("scan-status");
  const runId = new URLSearchParams(location.search).get("scan");
  let audio = null;
  let pollTimer = null;

  async function request(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
    return data;
  }

  // El audio se desbloquea dentro del gesto del usuario y se reproduce al terminar.
  function unlockAudio() {
    if (audio) return;
    audio = new Audio("/success.mp3");
    audio.preload = "auto";
    const unlocking = audio.play();
    if (unlocking && typeof unlocking.then === "function") {
      unlocking.then(() => { audio.pause(); audio.currentTime = 0; }).catch(() => {});
    }
  }

  function playAudio() {
    if (!audio) return;
    audio.currentTime = 0;
    const playing = audio.play();
    if (playing && typeof playing.catch === "function") playing.catch(() => {});
  }

  function setModules(modules, current) {
    for (const checkbox of modulesIn(document)) {
      checkbox.checked = modules.includes(checkbox.value);
      checkbox.closest("label").classList.toggle("active", checkbox.value === current);
    }
    syncButtons();
  }

  function renderRun(run, scans) {
    const byModule = new Map(scans.map((scan) => [scan.module, scan]));
    const blocks = [];
    for (const module of run.modules) {
      const scan = byModule.get(module);
      if (scan) {
        blocks.push(module + ":\\n" + formatResults(scan.results));
      } else if (module === run.current_module) {
        blocks.push(module + ":\\nEjecutando...");
      } else if (run.status === "running") {
        blocks.push(module + ":\\nPendiente");
      }
    }

    output.className = run.status === "error" ? "output error"
      : run.status === "running" ? "output running" : "output";
    output.textContent = blocks.length ? blocks.join("\\n\\n") : "Sin resultados.";
    if (run.status === "error" && run.error) output.textContent += "\\n\\n" + run.error;

    if (run.status === "running") {
      status.className = "status";
      status.textContent = "En curso" + (run.current_module ? " · " + run.current_module : "") + "...";
    } else if (run.status === "error") {
      status.className = "status error";
      status.textContent = "El escaneo terminó con errores.";
    } else {
      status.className = "status ok";
      status.textContent = "Escaneo finalizado.";
    }
  }

  async function loadRun(id, launchedHere) {
    let data;
    try {
      data = await request("/api/scan-runs/" + encodeURIComponent(id));
    } catch (error) {
      output.className = "output error";
      output.textContent = error.message;
      return;
    }
    targetInput.value = data.run.target;
    setModules(data.run.modules, data.run.current_module);
    renderRun(data.run, data.scans);

    if (data.run.status === "running") {
      pollTimer = setTimeout(() => loadRun(id, launchedHere), 1500);
      return;
    }
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
    if (launchedHere) {
      playAudio();
      setTimeout(() => {
        location.href = "/resultados?scan=" + encodeURIComponent(id);
      }, 800);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const selected = Array.from(document.querySelectorAll('input[name="module"]:checked'))
      .map((checkbox) => checkbox.value);
    // alterx+dnsx se ejecuta al final, usando los subdominios que aporten los demás módulos.
    const modules = [
      ...selected.filter((module) => module !== "alterx"),
      ...selected.filter((module) => module === "alterx"),
    ];

    if (modules.length === 0) {
      output.className = "output error";
      output.textContent = "Selecciona al menos un módulo.";
      return;
    }

    button.disabled = true;
    unlockAudio();
    output.className = "output running";
    output.textContent = "Iniciando escaneo...";

    try {
      const data = await request("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: targetInput.value, modules })
      });
      // El id queda en la URL para poder reanudar la vista si se recarga la página.
      history.replaceState(null, "", "/scan?scan=" + encodeURIComponent(data.groupId));
      loadRun(data.groupId, true);
    } catch (error) {
      output.className = "output error";
      output.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  if (runId) loadRun(runId, false);
</script>`;
}

export function scanPage(): string {
  return layout(
    "scan",
    `<h1 class="page-title">Scan</h1>
<section class="panel">
  <h2 class="panel-title">Objetivo</h2>
  <form id="scan-form" class="form-row">
    <input id="target" class="input" type="text" value="target.com" placeholder="target.com" required>
    <button class="btn btn-primary" type="submit">Scan</button>
  </form>
  <p id="scan-status" class="status"></p>
</section>
<section class="panel">
  <h2 class="panel-title">Módulos <button id="select-all" class="btn btn-sm btn-ghost" type="button">Escaneo completo</button></h2>
  <div class="module-grid">
    <div class="module-group" data-module-section>
      <div class="module-group-head">
        <h3>Subdominios</h3>
        <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
      </div>
      <label class="check" data-doc="Fuerza subdominios con una wordlist sobre MassDNS y resuelve los válidos filtrando wildcards; usa los resolvers validados." data-speed="normal"><input type="checkbox" name="module" value="shuffledns"> shuffledns</label>
      <label class="check" data-doc="Genera permutaciones de los subdominios ya encontrados con AlterX y dnsx comprueba cuáles resuelven; repite con los hallazgos nuevos." data-speed="varía dependiendo del sitio"><input type="checkbox" name="module" value="alterx"> alterx + dnsx</label>
      <label class="check" data-doc="Consulta en paralelo cuatro fuentes de Certificate Transparency (crt.sh, certspotter, crt.name y Shodan CTL) para enumerar subdominios; httpx filtra los que responden." data-speed="varía dependiendo del sitio"><input type="checkbox" name="module" value="crtsh"> crt.sh + httpx</label>
      <label class="check" data-doc="Abusa de los registros de Certificate Transparency de crt.sh para obtener subdominios HTTPS del objetivo, sin wordlist ni fuerza bruta." data-speed="normal"><input type="checkbox" name="module" value="ctfr"> ctfr</label>
    </div>
    <div class="module-group" data-module-section>
      <div class="module-group-head">
        <h3>Dominios</h3>
        <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
      </div>
      <label class="check" data-doc="Extrae el ID de Google Analytics del objetivo y busca otros dominios y subdominios que compartan ese mismo ID." data-speed="rápido"><input type="checkbox" name="module" value="analyticsrelationships"> analyticsrelationships</label>
      <label class="check" data-doc="Se conecta por TLS al objetivo y extrae dominios de sus certificados; descarta wildcards, IPs y nombres inválidos." data-speed="rápido"><input type="checkbox" name="module" value="cero"> cero</label>
      <label class="check" data-doc="Rastrea el sitio (JavaScript, robots.txt y sitemap.xml) y extrae con unfurl los dominios únicos de las URLs encontradas." data-speed="extremadamente lento"><input type="checkbox" name="module" value="katana"> katana</label>
    </div>
  </div>
</section>
<section class="panel">
  <h2 class="panel-title">Salida</h2>
  <pre id="scan-output" class="output"></pre>
</section>
${scanScript()}`
  );
}

function resultadosScript(): string {
  return `
<script>
  const list = document.getElementById("scan-list");
  const clearButton = document.getElementById("clear-results");
  const status = document.getElementById("results-status");
  const targetId = new URLSearchParams(location.search).get("scan");
  const openState = new Map();
  const previousStatus = new Map();
  let pollTimer = null;
  let firstRender = true;
  let audio = null;

  function playAudio() {
    if (!audio) audio = new Audio("/success.mp3");
    const playing = audio.play();
    if (playing && typeof playing.catch === "function") playing.catch(() => {});
  }

  function showStatus(message, ok = false) {
    status.textContent = message;
    status.className = message ? "status " + (ok ? "ok" : "error") : "status";
  }

  async function request(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
    return data;
  }

  function formatDuration(ms) {
    if (!ms) return "desconocido";
    if (ms < 1000) return ms + " ms";
    const seconds = ms / 1000;
    if (seconds < 60) return seconds.toFixed(1).replace(".", ",") + " s";
    const minutes = Math.floor(seconds / 60);
    return minutes + " min " + Math.round(seconds % 60) + " s";
  }

  function showEmpty() {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Todavía no hay resultados de escaneos.";
    list.replaceChildren(empty);
  }

  function render(data) {
    list.replaceChildren();

    if (data.scans.length === 0) {
      showEmpty();
      firstRender = false;
      return;
    }

    for (const scan of data.scans) {
      const running = scan.status === "running";
      const isLatest = scan.id === targetId;
      const item = document.createElement("details");
      const classes = ["result-item"];
      if (isLatest) classes.push("highlight");
      if (running) classes.push("running");
      item.className = classes.join(" ");
      const justFinished = previousStatus.get(scan.id) === "running" && scan.status !== "running";
      item.open = openState.has(scan.id)
        ? openState.get(scan.id)
        : (isLatest && (firstRender || justFinished));
      item.addEventListener("toggle", () => openState.set(scan.id, item.open));

      const summary = document.createElement("summary");
      const label = document.createElement("span");
      label.textContent = scan.target + " — " + scan.created_at;
      if (running || scan.status === "error") {
        const badge = document.createElement("span");
        badge.className = "run-badge" + (scan.status === "error" ? " error" : "");
        badge.textContent = running
          ? "En curso" + (scan.current_module ? " · " + scan.current_module : "")
          : "Error";
        label.prepend(badge);
      }
      summary.append(label);

      // Un informe en curso no se despliega: vuelve a /scan con la salida parcial.
      if (running) {
        summary.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          location.href = "/scan?scan=" + encodeURIComponent(scan.id);
        });
      }

      const removeButton = document.createElement("button");
      removeButton.className = "btn btn-sm btn-ghost btn-danger";
      removeButton.type = "button";
      removeButton.textContent = "Borrar";
      removeButton.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();
        removeButton.disabled = true;
        try {
          await request("/api/scans/" + scan.id, { method: "DELETE" });
          item.remove();
          showStatus("");
          if (!list.querySelector(".result-item")) load();
        } catch (error) {
          removeButton.disabled = false;
          showStatus(error.message);
        }
      });
      summary.append(removeButton);
      item.append(summary);

      const body = document.createElement("div");
      body.className = "result-body";

      const duration = document.createElement("p");
      duration.className = "report-duration";
      duration.textContent = "Tiempo total: " + formatDuration(scan.duration_ms);
      body.append(duration);

      const total = document.createElement("p");
      total.className = "report-total";
      total.textContent = scan.results.domain.length + " dominios · "
        + scan.results.subdomain.length + " subdominios";
      body.append(total);

      let found = false;
      for (const [type, title] of [["domain", "Dominios"], ["subdomain", "Subdominios"]]) {
        const values = scan.results[type];
        if (!values.length) continue;
        found = true;
        const section = document.createElement("div");
        section.className = "result-section";
        const heading = document.createElement("h3");
        heading.textContent = title;
        const output = document.createElement("pre");
        output.textContent = values.join("\\n");
        section.append(heading, output);
        body.append(section);
      }

      if (!found) {
        const output = document.createElement("pre");
        output.textContent = "Sin resultados.";
        body.append(output);
      }

      item.append(body);
      list.append(item);

      if (isLatest && firstRender) item.scrollIntoView({ block: "center" });
      if (justFinished && isLatest) playAudio();
      previousStatus.set(scan.id, scan.status);
    }
    firstRender = false;
  }

  async function load() {
    const data = await request("/api/scans");
    render(data);
    if (data.scans.some((scan) => scan.status === "running") && !pollTimer) {
      pollTimer = setTimeout(() => {
        pollTimer = null;
        load();
      }, 1500);
    }
  }

  clearButton.addEventListener("click", async () => {
    clearButton.disabled = true;
    showStatus("");
    try {
      await request("/api/scans", { method: "DELETE" });
      openState.clear();
      previousStatus.clear();
      await load();
      showStatus("Resultados borrados.", true);
    } catch (error) {
      showStatus(error.message);
    } finally {
      clearButton.disabled = false;
    }
  });

  load();
</script>`;
}

export function resultadosPage(): string {
  return layout(
    "resultados",
    `<h1 class="page-title">Resultados</h1>
<section class="panel">
  <h2 class="panel-title">Escaneos <button id="clear-results" class="btn btn-sm btn-ghost btn-danger" type="button">Borrar todos</button></h2>
  <p id="results-status" class="status"></p>
  <ul id="scan-list" class="result-list"></ul>
</section>
${resultadosScript()}`
  );
}
