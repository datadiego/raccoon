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

  .output {
    min-height: 1.2rem; margin: 0; padding: 12px; white-space: pre-wrap;
    font-size: 12px; line-height: 1.55; color: var(--text-soft);
    background: var(--bg); border: 1px solid var(--border); border-radius: 9px;
  }
  .output.error { color: var(--red); border-color: rgba(251, 73, 52, .4); }

  .result-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .result-item { border: 1px solid var(--border-soft); border-radius: 9px; background: var(--surface); }
  .result-item summary {
    padding: 12px 14px; cursor: pointer; font-size: 13px; color: var(--text);
    border-radius: 9px;
  }
  .result-item summary:hover { background: var(--surface-2); }
  .result-body { padding: 0 14px 14px; }
  .result-meta { margin: 0 0 10px; font-size: 11px; color: var(--muted); }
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

  function formatResults(results) {
    const sections = [];
    if (results.domain.length) sections.push("Dominios:\\n" + results.domain.join("\\n"));
    if (results.subdomain.length) sections.push("Subdominios:\\n" + results.subdomain.join("\\n"));
    return sections.length ? sections.join("\\n\\n") : "Sin resultados.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const modules = Array.from(document.querySelectorAll('input[name="module"]:checked'))
      .map((checkbox) => checkbox.value);

    button.disabled = true;
    output.className = "output";
    output.textContent = "Escaneando...";
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: targetInput.value, modules })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Error en el escaneo");
      output.textContent = data.scans.map((item) =>
        item.module + ":\\n" + formatResults(item.results)
      ).join("\\n\\n");
    } catch (error) {
      output.className = "output error";
      output.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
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
</section>
<section class="panel">
  <h2 class="panel-title">Módulos <button id="select-all" class="btn btn-sm btn-ghost" type="button">Escaneo completo</button></h2>
  <div class="module-grid">
    <div class="module-group" data-module-section>
      <div class="module-group-head">
        <h3>Subdominios</h3>
        <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
      </div>
      <label class="check"><input type="checkbox" name="module" value="shuffledns"> shuffledns</label>
    </div>
    <div class="module-group" data-module-section>
      <div class="module-group-head">
        <h3>Dominios</h3>
        <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
      </div>
      <label class="check"><input type="checkbox" name="module" value="analyticsrelationships"> analyticsrelationships</label>
      <label class="check"><input type="checkbox" name="module" value="cero"> cero</label>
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

  async function load() {
    const response = await fetch("/api/scans");
    const data = await response.json();
    list.replaceChildren();

    if (data.scans.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "Todavía no hay resultados de escaneos.";
      list.append(empty);
      return;
    }

    for (const scan of data.scans) {
      const item = document.createElement("details");
      item.className = "result-item";
      const summary = document.createElement("summary");
      summary.textContent = scan.target + " — " + scan.created_at;
      item.append(summary);

      const body = document.createElement("div");
      body.className = "result-body";
      const meta = document.createElement("p");
      meta.className = "result-meta";
      const kind = scan.module_type === "subdomain" ? "Subdominios" : "Dominios";
      meta.textContent = "Módulo: " + scan.module + " · Tipo de resultado: " + kind;
      body.append(meta);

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
    }
  }

  load();
</script>`;
}

export function resultadosPage(): string {
  return layout(
    "resultados",
    `<h1 class="page-title">Resultados</h1>
<section class="panel">
  <h2 class="panel-title">Escaneos</h2>
  <ul id="scan-list" class="result-list"></ul>
</section>
${resultadosScript()}`
  );
}
