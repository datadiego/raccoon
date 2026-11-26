const styles = `
  body { font: 16px system-ui, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; color: #222; }
  nav { display: flex; gap: 1rem; border-bottom: 1px solid #ddd; padding-bottom: .75rem; margin-bottom: 1.5rem; }
  nav a { color: #444; text-decoration: none; }
  nav a.active { font-weight: bold; color: #000; text-decoration: underline; }
  h1 { font-size: 1.3rem; }
  form { display: flex; gap: .5rem; margin: 1rem 0; }
  input { flex: 1; padding: .5rem; font: inherit; }
  button { padding: .5rem .8rem; font: inherit; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
  ul { padding-left: 1.2rem; }
  li { margin: .25rem 0; }
  #status { min-height: 1.2rem; color: #555; }
  .muted { color: #777; }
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
  <nav>${tab("resolvers", "Resolvers")}${tab("scan", "Scan")}${tab("resultados", "Resultados")}</nav>
  <main>${content}</main>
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
    status.textContent = "Validando...";
    try {
      const response = await fetch("/api/resolvers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.value })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Error al validar");
      status.textContent = data.count + " resolvers válidos guardados.";
      await refresh();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("clear").addEventListener("click", async () => {
    await fetch("/api/resolvers", { method: "DELETE" });
    status.textContent = "Lista vaciada.";
    await refresh();
  });

  refresh();
</script>`;
}

export function resolversPage(): string {
  return layout(
    "resolvers",
    `<h1>Resolvers</h1>
<form id="validate-form">
  <input id="source-url" type="url" value="https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt" required>
  <button type="submit">Validar</button>
</form>
<p id="status"></p>
<h2>Servidores válidos</h2>
<p><button id="clear" type="button">Vaciar lista</button></p>
<ul id="resolver-list"></ul>
${resolversScript()}`
  );
}

export function scanPage(): string {
  return layout(
    "scan",
    `<h1>Scan</h1>
<p class="muted">Aquí se lanzarán los escaneos cuando estén disponibles los módulos.</p>`
  );
}

export function resultadosPage(): string {
  return layout(
    "resultados",
    `<h1>Resultados</h1>
<p class="muted">Todavía no hay resultados de escaneos.</p>`
  );
}
