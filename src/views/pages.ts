import {
  dependencyGroups,
  isInstallable,
  manualCommandGroups,
  moduleOrder,
  moduleTitles,
  modulesStatus,
} from "../models/installer";
import { getResolverStats, type ResolverStats } from "../models/db";
import { missingBinaries } from "../models/scan";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap');

  :root {
    color-scheme: dark;
    --bg: #1d2021;
    --bg-rgb: 29, 32, 33;
    --surface: #282828;
    --surface-rgb: 40, 40, 40;
    --surface-2: #3c3836;
    --surface-2-rgb: 60, 56, 54;
    --surface-3: #504945;
    --border: #504945;
    --border-soft: #3c3836;
    --border-hover: #665c54;
    --border-strong: #7c6f64;
    --text: #ebdbb2;
    --text-strong: #fbf1c7;
    --text-soft: #d5c4a1;
    --muted: #a89984;
    --icon: #bdae93;
    --dim: #928374;
    --dim-rgb: 146, 131, 116;
    --accent: #b8bb26;
    --accent-dark: #98971a;
    --accent-rgb: 184, 187, 38;
    --pink: #d3869b;
    --pink-rgb: 211, 134, 155;
    --teal: #8ec07c;
    --teal-rgb: 142, 192, 124;
    --blue: #83a598;
    --blue-rgb: 131, 165, 152;
    --red: #fb4934;
    --speed-fast: #8ec07c;
    --speed-normal: #d3869b;
    --speed-slow: #fabd2f;
    --speed-very-slow: #fb4934;
    --speed-varies: #83a598;
    --shadow: 0 8px 24px rgba(0, 0, 0, .35);
    --shadow-hover: 0 10px 28px rgba(0, 0, 0, .5);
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
  button, input, textarea { font: inherit; }
  button { cursor: pointer; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  code, pre {
    font-family: 'DM Mono', ui-monospace, SFMono-Regular, monospace;
    max-width: 100%; min-width: 0; overflow-wrap: anywhere;
  }

  .app-header {
    height: 64px; display: flex; align-items: center; justify-content: space-between;
    gap: 24px; padding: 0 28px; position: sticky; top: 0; z-index: 5;
    border-bottom: 1px solid var(--border-soft);
    background: rgba(var(--bg-rgb), .82); backdrop-filter: blur(12px);
  }
  .header-logo {
    width: 100px; height: 100px; flex: 0 0 auto; object-fit: contain;
    margin: -18px 0; position: relative; z-index: 2;
  }
  .tabs {
    position: absolute; left: 50%; transform: translateX(-50%);
    display: flex; gap: 6px;
  }
  .tabs a, .logout-link {
    padding: 12px 18px; font-size: 13px; font-weight: 500; text-decoration: none;
    color: var(--muted); border-bottom: 2px solid transparent;
  }
  .tabs a:hover, .logout-link:hover { color: var(--text-soft); }
  .tabs a.active { color: var(--accent); border-bottom-color: var(--accent); }
  .header-actions { display: flex; align-items: center; gap: 8px; }
  .content { max-width: 900px; margin: 0 auto; padding: 42px 24px 48px; }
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
  .form-hint { margin: 8px 0 0; font-size: 12px; color: var(--muted); }
  .input {
    flex: 1; min-width: 0; height: 38px; padding: 0 12px; outline: none;
    color: var(--text); background: var(--bg);
    border: 1px solid var(--border); border-radius: 9px; font-size: 13px;
  }
  .input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(var(--accent-rgb), .14); }
  .scan-form { align-items: flex-start; }
  .scan-form .btn { height: 38px; flex: 0 0 auto; }
  .target-input {
    height: 38px; min-height: 38px; max-height: 110px;
    padding: 9px 12px; line-height: 18px;
    resize: none; overflow-y: hidden;
  }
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

  .resolver-warning {
    display: flex; align-items: flex-start; gap: 7px;
    margin: 0 0 16px; padding: 9px 12px; border-radius: 9px;
    font-size: 12px; line-height: 1.45; color: var(--red);
    background: rgba(251, 73, 52, .09); border: 1px solid rgba(251, 73, 52, .3);
  }
  .resolver-warning[hidden] { display: none; }
  .resolver-warning a { color: var(--red); font-weight: 600; }

  .btn-sm { padding: 4px 9px; font-size: 11px; }
  .btn.active { color: var(--accent); border-color: var(--accent-dark); background: rgba(var(--accent-rgb), .1); }
  .module-category { margin-bottom: 12px; }
  .module-category:last-child { margin-bottom: 0; }
  .module-category > summary {
    display: flex; align-items: center; gap: 8px; padding: 8px 2px;
    cursor: pointer; list-style: none; font-size: 13px; font-weight: 600;
    color: var(--text-strong);
  }
  .module-category > summary::-webkit-details-marker { display: none; }
  .module-category > summary::before {
    content: "▸"; display: inline-block; color: var(--muted); font-size: 11px;
    transition: transform .15s;
  }
  .module-category[open] > summary::before { transform: rotate(90deg); }
  .module-category-note { margin-left: auto; font-size: 11px; font-weight: 400; color: var(--muted); }
  .module-category .module-grid { margin-top: 6px; }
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
  .check.unavailable { opacity: .45; cursor: not-allowed; }
  .check.unavailable input { cursor: not-allowed; }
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

  .flow-count {
    margin-left: auto; font-family: 'DM Mono', monospace;
    font-size: 11px; font-weight: 400; color: var(--dim);
  }
  .flow {
    --flow-cols: 4;
    --flow-arrow-w: 24px;
    --flow-cell: calc((100% - (var(--flow-cols) - 1) * var(--flow-arrow-w)) / var(--flow-cols));
    display: flex; flex-direction: column; align-items: stretch; gap: 0;
    width: min(100%, 920px); margin: 0 auto;
    padding: 16px 14px; border-radius: 12px;
    border: 1px solid var(--border-soft);
    background:
      radial-gradient(circle, var(--surface-2) 1px, transparent 1px) 0 0 / 22px 22px,
      radial-gradient(circle at 12% -10%, rgba(var(--accent-rgb), .10), transparent 42%),
      radial-gradient(circle at 90% 0%, rgba(var(--pink-rgb), .08), transparent 38%),
      var(--bg);
  }
  .flow-empty { margin: 0; font-size: 12px; color: var(--muted); }
  .flow-row { display: flex; flex-direction: row; justify-content: flex-start; align-items: stretch; width: 100%; }
  .flow-node {
    position: relative; flex: 0 0 var(--flow-cell); min-height: 76px;
    display: flex; align-items: center; gap: 10px;
    padding: 10px 12px; border-radius: 11px;
    border: 1px solid var(--surface-3);
    background: linear-gradient(145deg, rgba(var(--surface-2-rgb), .98), rgba(var(--surface-rgb), .98));
    box-shadow: var(--shadow);
    transition: opacity .18s, box-shadow .18s, border-color .18s;
  }
  .flow-node::before, .flow-node::after {
    content: ""; position: absolute; top: 50%;
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--surface-3); border: 1px solid var(--border-hover);
    transform: translateY(-50%);
  }
  .flow-node::before { left: -4px; }
  .flow-node::after { right: -4px; }
  .flow-node:hover { border-color: var(--border-strong); box-shadow: var(--shadow-hover); }
  .flow-node.done { border-color: rgba(var(--teal-rgb), .5); }
  .flow-node.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(var(--accent-rgb), .45), var(--shadow-hover);
  }
  .flow-node.active::before, .flow-node.active::after {
    background: var(--accent); border-color: var(--accent);
  }
  .flow-icon {
    width: 32px; height: 32px; flex: 0 0 auto;
    display: grid; place-items: center; border-radius: 8px;
  }
  .flow-icon svg { display: block; width: 18px; height: 18px; }
  .flow-node.kind-subdomain .flow-icon { background: rgba(var(--pink-rgb), .12); color: var(--pink); }
  .flow-node.kind-domain .flow-icon { background: rgba(var(--teal-rgb), .12); color: var(--teal); }
  .flow-node.kind-crawler .flow-icon { background: rgba(var(--blue-rgb), .12); color: var(--blue); }
  .flow-node.kind-suite .flow-icon { background: rgba(250, 189, 47, .12); color: #fabd2f; }
  .flow-node.kind-dns .flow-icon { background: rgba(var(--accent-rgb), .12); color: var(--accent); }
  .flow-node.kind-whois .flow-icon { background: rgba(var(--pink-rgb), .12); color: var(--pink); }
  .flow-node.kind-nmap .flow-icon { background: rgba(var(--accent-rgb), .12); color: var(--accent); }
  .flow-content { min-width: 0; flex: 1; }
  .flow-label {
    display: block; font-size: 12.5px; font-weight: 600;
    line-height: 1.3; color: var(--text-strong); overflow-wrap: anywhere;
  }
  .flow-subtitle {
    display: block; margin-top: 3px; font-size: 10.5px;
    line-height: 1.35; color: var(--muted);
  }
  .flow-badge {
    margin-left: auto; padding: 3px 5px; border-radius: 5px;
    font-family: 'DM Mono', monospace; font-size: 9px; white-space: nowrap;
    background: var(--surface-2); color: var(--icon);
  }
  .flow-node.active .flow-badge {
    background: rgba(var(--accent-rgb), .14); color: var(--accent);
  }
  .flow-node.done .flow-badge {
    background: rgba(var(--teal-rgb), .12); color: var(--teal);
  }
  .flow-node.error .flow-badge {
    background: rgba(251, 73, 52, .14); color: var(--red);
  }
  .flow-arrow {
    position: relative; flex: 0 0 var(--flow-arrow-w); align-self: center;
    height: 1px; background: var(--surface-3);
  }
  .flow-arrow::after {
    content: ""; position: absolute; right: -1px; top: -3px;
    border-left: 5px solid var(--surface-3);
    border-top: 3px solid transparent; border-bottom: 3px solid transparent;
  }
  .flow-arrow.active {
    background: repeating-linear-gradient(90deg, var(--accent) 0 5px, transparent 5px 9px);
    animation: flow-dash .6s linear infinite;
  }
  .flow-arrow.active::after { border-left-color: var(--accent); }
  @keyframes flow-dash { to { background-position: 9px 0; } }

  /* Enlace de retorno: baja desde el último nodo, cruza por el hueco y entra en el primero. */
  .flow-turn {
    position: relative; flex: 0 0 auto; width: 100%;
    height: 100px; margin-top: -38px; margin-bottom: -38px;
    pointer-events: none;
  }
  .flow-turn > span { position: absolute; display: block; background: var(--surface-3); }
  .flow-turn-out { top: 0; right: -9px; width: 9px; height: 1px; }
  .flow-turn-right { top: 0; right: -9px; width: 1px; height: 50px; }
  .flow-turn-across { top: 50px; left: -9px; right: -9px; height: 1px; }
  .flow-turn-left { top: 50px; bottom: 0; left: -9px; width: 1px; }
  .flow-turn-in { bottom: 0; left: -9px; width: 9px; height: 1px; }
  .flow-turn-in::after {
    content: ""; position: absolute; right: -5px; top: -3px;
    border-top: 3px solid transparent; border-bottom: 3px solid transparent;
    border-left: 5px solid var(--surface-3);
  }
  .flow-turn.active > span { background: var(--accent); }
  .flow-turn.active .flow-turn-across {
    background: repeating-linear-gradient(90deg, var(--accent) 0 5px, transparent 5px 9px);
    animation: flow-dash-back .6s linear infinite;
  }
  .flow-turn.active .flow-turn-in::after { border-left-color: var(--accent); }
  @keyframes flow-dash-back { to { background-position: -9px 0; } }

  /* Con una sola columna no hay giro lateral: basta una flecha vertical centrada. */
  .flow-turn--straight {
    height: 24px; margin-top: 0; margin-bottom: 0;
    display: flex; align-items: center; justify-content: center;
  }
  .flow-turn--straight::before, .flow-turn--straight::after { display: none; }
  .flow-arrow--down { flex: 0 0 1px; width: 1px; height: 100%; }
  .flow-arrow--down::after {
    content: ""; position: absolute; bottom: -1px; left: -3px;
    border-left: 3px solid transparent; border-right: 3px solid transparent;
    border-top: 5px solid var(--surface-3);
  }
  .flow-arrow--down.active {
    background: repeating-linear-gradient(180deg, var(--accent) 0 5px, transparent 5px 9px);
    animation: flow-dash-down .6s linear infinite;
  }
  .flow-arrow--down.active::after { border-top-color: var(--accent); }

  .output {
    min-height: 1.2rem; margin: 0; padding: 12px; white-space: pre-wrap;
    max-width: 100%; min-width: 0; overflow-wrap: anywhere;
    font-size: 12px; line-height: 1.55; color: var(--text-soft);
    background: var(--bg); border: 1px solid var(--border); border-radius: 9px;
  }
  .output.running { color: var(--accent); border-color: rgba(var(--accent-rgb), .35); }
  .output.error { color: var(--red); border-color: rgba(251, 73, 52, .4); }

  .result-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .resolver-count {
    margin-left: auto; padding: 2px 9px; border-radius: 999px;
    font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 600;
    color: var(--accent); background: rgba(var(--accent-rgb), .1);
    border: 1px solid rgba(var(--accent-rgb), .28);
  }
  .resolver-actions { margin: 0; }
  .resolver-details { margin-top: 10px; }
  .resolver-details > summary {
    display: flex; align-items: center; gap: 7px; cursor: pointer;
    font-size: 12px; color: var(--muted); list-style: none;
  }
  .resolver-details > summary::-webkit-details-marker { display: none; }
  .resolver-details > summary::before {
    content: "▸"; color: var(--accent); font-size: 10px;
  }
  .resolver-details[open] > summary::before { content: "▾"; }
  .resolver-details > summary:hover { color: var(--text); }
  .resolver-details .result-list {
    margin-top: 10px; max-height: 360px; overflow: auto; padding-right: 4px;
  }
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
  .result-item summary .summary-text { flex: 1; min-width: 0; }
  .summary-label { display: block; }
  .result-item summary:hover { background: var(--surface-2); }
  #clear-results { margin-left: auto; }
  .module-summary { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .module-chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px;
    border-radius: 999px; font-size: 11px; line-height: 1.3;
    color: var(--text-soft); background: var(--surface-2); border: 1px solid var(--border-soft);
  }
  .module-chip strong { color: var(--text); font-weight: 500; }
  .module-chip .chip-count { color: var(--accent); font-family: 'DM Mono', monospace; font-size: 10px; }
  .module-chip.done .chip-count { color: var(--green); }
  .module-chip.error { color: var(--red); border-color: rgba(251, 73, 52, .3); background: rgba(251, 73, 52, .06); }
  .module-chip.error .chip-count { color: var(--red); }
  .module-chip.running { color: var(--speed-slow); border-color: rgba(250, 189, 47, .3); background: rgba(250, 189, 47, .06); }
  .module-chip.pending { opacity: .65; }
  .result-body { padding: 0 14px 14px; }
  .report-duration { margin: 0; font-size: 12px; color: var(--text-soft); }
  .report-total { margin: 6px 0 0; font-size: 12px; color: var(--accent); }
  .result-section { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border-soft); }
  .result-section h3 {
    margin: 0 0 6px; font-size: 9.5px; font-weight: 700; letter-spacing: .12em;
    text-transform: uppercase; color: var(--muted);
  }
  .result-section pre {
    margin: 0; font-size: 12px; line-height: 1.55; color: var(--text-soft); white-space: pre-wrap;
    max-width: 100%; min-width: 0; overflow-wrap: anywhere;
  }
  .source-item {
    text-decoration: underline dotted rgba(235, 219, 178, .3);
    text-underline-offset: 3px;
  }
  .source-item:hover { color: var(--text-strong); text-decoration-color: var(--accent); }
  .result-section.urls pre { max-height: 320px; overflow: auto; }
  .result-section pre a {
    color: var(--accent); text-decoration: none; overflow-wrap: anywhere;
    border-bottom: 1px solid rgba(var(--accent-rgb), .35);
  }
  .result-section pre a:hover { color: var(--text-strong); border-bottom-color: var(--accent); }
  .screenshot-list {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px;
  }
  .screenshot-list a {
    display: block; min-width: 0; color: var(--muted); text-decoration: none;
  }
  .screenshot-thumb {
    display: block; width: 100%; height: 180px;
    object-fit: cover; object-position: top center;
    border: 1px solid var(--border); border-radius: 6px; background: var(--surface);
  }
  .screenshot-caption {
    display: block; margin-top: 6px; font-size: 11px; line-height: 1.4;
    overflow-wrap: anywhere; color: var(--muted);
  }
  .screenshot-list a:hover .screenshot-thumb { border-color: var(--accent); }
  .screenshot-list a:hover .screenshot-caption { color: var(--text-soft); }
  /* Recursos de Firebase: hallazgos y un <details> plegable por JSON exportado. */
  .firebase-report { display: grid; gap: 10px; }
  .firebase-findings {
    margin: 0; font-size: 12px; line-height: 1.55; color: var(--text-soft);
    white-space: pre-wrap; overflow-wrap: anywhere;
  }
  .firebase-resource {
    border: 1px solid var(--border-soft); border-radius: 9px;
    background: rgba(var(--surface-rgb), .35); overflow: hidden;
  }
  .firebase-resource > summary {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 8px 10px; cursor: pointer; list-style: none;
    font-family: 'DM Mono', monospace; font-size: 11px; color: var(--accent);
  }
  .firebase-resource > summary::-webkit-details-marker { display: none; }
  .firebase-resource > summary::before { content: "▸"; font-size: 10px; color: var(--muted); }
  .firebase-resource[open] > summary::before { content: "▾"; }
  .firebase-resource-name { min-width: 0; overflow-wrap: anywhere; }
  .firebase-resource-link {
    flex: none; font-family: Inter, sans-serif; font-size: 10px; text-decoration: none;
    color: var(--blue); border-bottom: 1px solid rgba(var(--blue-rgb), .35);
  }
  .firebase-resource-link:hover { color: var(--text-strong); border-bottom-color: var(--blue); }
  .firebase-resource pre {
    margin: 0; padding: 10px; max-height: 360px; overflow: auto;
    border-top: 1px solid var(--border-soft); white-space: pre-wrap;
    font-size: 11px; line-height: 1.5; color: var(--text-soft);
  }
  .result-section.errors h3, .result-section.errors pre { color: var(--red); }
  .empty { margin: 0; font-size: 13px; color: var(--muted); }

  /* Resultados de Nmap: tabla de puertos plegable por fila. */
  .nmap-report { display: grid; gap: 12px; }
  .nmap-meta {
    margin: 6px 0 0; font-size: 11px; line-height: 1.5;
    color: var(--muted); overflow-wrap: anywhere;
  }
  .nmap-label {
    margin: 12px 0 5px; font-size: 9.5px; font-weight: 700;
    letter-spacing: .12em; text-transform: uppercase; color: var(--muted);
  }
  .nmap-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .nmap-port-table { table-layout: fixed; }
  .nmap-port-cell { padding: 0 !important; }
  .nmap-port-row > summary {
    display: grid; grid-template-columns: 14px 76px 72px 1fr 1fr 1fr;
    gap: 8px; align-items: start; padding: 6px 8px; cursor: pointer;
    list-style: none; font-size: 11px; color: var(--text-soft);
  }
  .nmap-port-row > summary::-webkit-details-marker { display: none; }
  .nmap-port-row > summary::before { content: "▸"; color: var(--accent); font-size: 10px; }
  .nmap-port-row[open] > summary::before { content: "▾"; }
  .nmap-port-row > summary span { min-width: 0; overflow-wrap: anywhere; }
  .nmap-port-detail { padding: 0 10px 10px 30px; }
  .nmap-port-detail .nmap-meta { margin-top: 0; }
  .nmap-table th, .nmap-table td {
    padding: 6px 8px; text-align: left; vertical-align: top;
    border-bottom: 1px solid var(--border-soft); overflow-wrap: anywhere;
  }
  .nmap-table th { font-weight: 600; color: var(--muted); border-bottom-color: var(--border); }
  .nmap-table td { color: var(--text-soft); }
  .nmap-port {
    font-family: 'DM Mono', monospace; color: var(--accent); white-space: nowrap;
  }
  .nmap-open { color: var(--teal); }
  .nmap-closed { color: var(--red); }
  .nmap-script { margin-top: 5px; padding: 8px; border-radius: 7px; background: rgba(0, 0, 0, .22); }
  .nmap-script strong {
    display: block; font-family: 'DM Mono', monospace; font-size: 11px; color: var(--pink);
  }
  .nmap-script pre {
    margin: 4px 0 0; font-size: 11px; line-height: 1.5;
    white-space: pre-wrap; color: var(--text-soft);
  }
  /* Formulario de opciones de Nmap. */
  .nmap-options { display: grid; gap: 12px; margin-top: 10px; }
  .nmap-options-grid, .nmap-option-groups {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px;
  }
  .nmap-option-stack { display: grid; gap: 10px; }
  .nmap-field label { display: block; margin-bottom: 5px; font-size: 11px; color: var(--muted); }
  .nmap-field select {
    width: 100%; height: 38px; padding: 0 10px; outline: none;
    color: var(--text); background: var(--bg);
    border: 1px solid var(--border); border-radius: 9px; font-size: 13px;
  }
  .nmap-field select:focus { border-color: var(--accent); }
  .nmap-field .input { width: 100%; }
  .nmap-option-group {
    padding: 10px; border: 1px solid var(--border-soft);
    border-radius: 8px; background: rgba(var(--surface-rgb), .5);
  }
  .nmap-option-group h3 {
    margin: 0 0 8px; font-size: 9.5px; font-weight: 700;
    letter-spacing: .12em; text-transform: uppercase; color: var(--muted);
  }
  .nmap-option-group .check { margin: 5px 0; font-size: 12px; }
  .nmap-option-group .check code { font-size: 11px; color: var(--accent); }
  .nmap-group-note { margin: 0; font-size: 11px; line-height: 1.5; color: var(--muted); }
  .nmap-field input[readonly] { color: var(--text-soft); }
  .nmap-scripts-field .input { width: 100%; }
  .nmap-script-list {
    display: grid; gap: 2px; max-height: 230px; overflow: auto; margin-top: 8px;
  }
  .nmap-script-option { background: none; padding: 0; }
  .nmap-script-text { display: inline; line-height: 1.35; }
  .nmap-script-text code { color: var(--accent); font-size: 11px; }
  .nmap-script-text small { margin-left: 6px; color: var(--muted); font-size: 10px; }
  .nmap-scripts-selected code { color: var(--accent); }

  .detail-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .detail-title { margin: 0; font-size: 15px; color: var(--text-strong); word-break: break-all; }
  .detail-meta { margin: 5px 0 0; font-size: 12px; color: var(--muted); }
  .back-link { font-size: 12px; color: var(--muted); text-decoration: none; }
  .back-link:hover { color: var(--accent); }
  .layout-switch {
    display: flex; gap: 2px; padding: 2px; border-radius: 8px;
    border: 1px solid var(--border); background: var(--bg);
  }
  .layout-switch button {
    height: 28px; padding: 0 12px; border: 0; border-radius: 6px;
    background: transparent; color: var(--muted); font-size: 12px;
  }
  .layout-switch button.active {
    color: var(--accent); background: var(--surface-3);
    box-shadow: inset 0 0 0 1px var(--accent-dark);
  }
  .detail-switch, .view-panel { margin-top: 14px; }
  .raw-toolbar { display: flex; justify-content: flex-end; margin-bottom: 8px; }
  .raw-tool { margin-top: 10px; border: 1px solid var(--border-soft); border-radius: 9px; background: var(--surface); }
  .raw-tool:first-child { margin-top: 0; }
  .raw-tool-head {
    display: flex; align-items: center; gap: 10px; cursor: pointer; list-style: none;
    padding: 10px 12px; border-bottom: 1px solid var(--border-soft);
  }
  .raw-tool-head::-webkit-details-marker { display: none; }
  .raw-tool-head::before { content: "▸"; font-size: 10px; color: var(--muted); }
  .raw-tool[open] > .raw-tool-head::before { content: "▾"; }
  .raw-tool:not([open]) > .raw-tool-head { border-bottom: 0; border-radius: 9px; }
  .raw-tool-name {
    flex: 1; min-width: 0; word-break: break-all;
    font-family: 'DM Mono', monospace; font-size: 12px; color: var(--accent);
  }
  .raw-tool-meta { font-size: 11px; color: var(--muted); }
  .raw-tool pre {
    margin: 0; padding: 12px; max-height: 420px; overflow: auto; white-space: pre-wrap;
    max-width: 100%; min-width: 0; overflow-wrap: anywhere;
    font-size: 12px; line-height: 1.55; color: var(--text-soft);
    background: rgba(0, 0, 0, .22); border-radius: 0 0 9px 9px;
  }
  .raw-tool.error .raw-tool-name, .raw-tool.error pre { color: var(--red); }

  .login-shell {
    min-height: 100vh; display: grid; place-items: center; padding: 24px;
  }
  .login-card {
    width: 100%; max-width: 380px; padding: 26px;
  }
  .login-brand { display: flex; justify-content: center; margin-bottom: 26px; }
  .login-logo { width: 180px; height: 180px; object-fit: contain; }
  .login-card label {
    display: block; margin-bottom: 12px; font-size: 12px; color: var(--text-soft);
  }
  .login-card .input { width: 100%; margin-top: 6px; }
  .login-card .btn-primary { width: 100%; margin-top: 6px; }

  .settings-form { max-width: 420px; }
  .settings-form label {
    display: block; margin-bottom: 14px; font-size: 12px; color: var(--text-soft);
  }
  .settings-form .input { width: 100%; margin-top: 6px; }
  .settings-form .btn-primary { margin-top: 4px; }

  .config-section > .panel { margin-bottom: 0; }
  .deps-note {
    margin: 0 0 12px; font-size: 11px; line-height: 1.5; color: var(--muted);
    overflow-wrap: anywhere;
  }
  .deps-note a { color: var(--accent); }
  .command-item { align-items: stretch; }
  .module-commands { flex: 1 1 100%; }
  .module-commands summary {
    cursor: pointer; list-style: none; display: inline-block;
    padding: 5px 9px; font-size: 11px; color: var(--accent);
    border: 1px solid var(--border); border-radius: 7px;
  }
  .module-commands summary::-webkit-details-marker { display: none; }
  .module-command-groups { display: grid; gap: 8px; margin-top: 8px; }
  .command-group strong { display: block; margin-bottom: 4px; font-size: 11px; color: var(--accent); }
  .install-code.command-code {
    position: relative; top: auto; right: auto; z-index: auto; flex: 1 1 100%;
    width: 100%; min-width: 0; margin-top: 4px; padding-right: 34px;
  }
  .command-code .copy-icon {
    position: absolute; top: 50%; right: 6px; transform: translateY(-50%);
    display: inline-flex; align-items: center; justify-content: center;
    width: 24px; height: 24px; margin: 0; padding: 0;
    color: var(--muted); background: transparent; border: 1px solid transparent;
    border-radius: 5px; cursor: pointer;
  }
  .command-code .copy-icon:hover,
  .command-code .copy-icon.copied { color: var(--accent); border-color: var(--border); }
  .install-list { display: grid; gap: 8px; }
  .install-item {
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
    padding: 12px; border: 1px solid var(--border-soft); border-radius: 9px;
    background: rgba(var(--surface-rgb), .55);
  }
  .install-info { flex: 1 1 180px; min-width: 0; }
  .install-info strong { font-size: 13px; color: var(--text-strong); }
  .install-meta {
    margin-top: 4px; font-size: 11px; color: var(--muted);
    overflow-wrap: anywhere; line-height: 1.4;
  }
  .install-meta.ok { color: var(--accent); }
  .install-actions { display: flex; align-items: center; gap: 8px; }
  .install-code {
    position: absolute; right: 0; top: calc(100% + 6px); z-index: 3;
    width: min(460px, 80vw); margin: 0; padding: 10px;
    border: 1px solid var(--border); border-radius: 8px; background: var(--surface);
    white-space: pre-wrap; overflow-wrap: anywhere;
    font-size: 11px; line-height: 1.5; color: var(--text-soft);
  }
  .install-code button { margin-top: 8px; }
  .install-item .status { flex: 1 1 100%; margin: 0; }
  .install-output {
    flex: 1 1 100%; max-height: 150px; margin: 0; padding: 8px; overflow: auto;
    border-radius: 7px; background: rgba(var(--bg-rgb), .65);
    white-space: pre-wrap; overflow-wrap: anywhere;
    font-size: 11px; line-height: 1.5; color: var(--text-soft);
  }

  .menu-toggle {
    display: none; width: 38px; height: 38px; flex: 0 0 auto;
    flex-direction: column; align-items: center; justify-content: center; gap: 5px;
    background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px;
  }
  .menu-toggle span {
    width: 18px; height: 2px; border-radius: 2px; background: var(--text);
    transition: transform .15s, opacity .15s;
  }
  .menu-toggle[aria-expanded="true"] span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
  .menu-toggle[aria-expanded="true"] span:nth-child(2) { opacity: 0; }
  .menu-toggle[aria-expanded="true"] span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }
  .tabs .logout-mobile { display: none; }

  @media (max-width: 720px) {
    .app-header { padding: 0 16px; gap: 12px; }
    .menu-toggle { display: inline-flex; order: 3; margin-left: auto; }
    .header-actions { display: none; }
    .tabs {
      display: none; position: absolute; top: calc(100% + 18px); left: 0; right: 0;
      transform: none; flex-direction: column; gap: 0; z-index: 1;
      padding: 8px 16px 14px; background: var(--bg);
      border-bottom: 1px solid var(--border-soft); box-shadow: var(--shadow);
    }
    .tabs.open { display: flex; }
    .tabs a {
      width: 100%; padding: 12px 14px; text-align: left;
      border-bottom: 1px solid var(--border-soft);
    }
    .tabs .logout-mobile { display: block; }
    .content { padding: 42px 16px 48px; }
    .screenshot-thumb { height: 130px; }
  }
`;

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function layout(active: string, content: string): string {
  const tab = (name: string, label: string) =>
    `<a href="/${name}" class="${active === name ? "active" : ""}">${label}</a>`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Racoon</title>
  <style>${styles}</style>
</head>
<body>
  <div class="app-shell">
    <header class="app-header">
      <img class="header-logo" src="/logo-minimal.png" alt="raccoon">
      <nav id="tabs" class="tabs">
        ${tab("resolvers", "Resolvers")}${tab("scan", "Scan")}${tab("resultados", "Resultados")}${tab("configuracion", "Configuración")}
        <a class="logout-mobile" href="/logout">Salir</a>
      </nav>
      <div class="header-actions">
        <a class="logout-link" href="/logout">Salir</a>
      </div>
      <button id="menu-toggle" class="menu-toggle" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="tabs">
        <span></span><span></span><span></span>
      </button>
    </header>
    <script>
      function screenshotId(name) {
        return btoa(name).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
      }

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

      // El script va en el head, así que los checkboxes aún no existen al ejecutarse.
      document.addEventListener("DOMContentLoaded", () => {
        for (const label of document.querySelectorAll("[data-doc]")) {
          label.addEventListener("mouseenter", (event) => showTooltip(label, event));
          label.addEventListener("mousemove", (event) => placeTooltip(event.clientX, event.clientY));
          label.addEventListener("mouseleave", hideTooltip);
          label.addEventListener("focus", () => showTooltip(label));
          label.addEventListener("blur", hideTooltip);
        }
      });

      // En los informes, cada dato puede llevar la fuente (módulo) que lo produjo.
      let sourceTarget = null;
      document.addEventListener("mouseover", (event) => {
        const target = event.target.closest?.("[data-source]");
        if (!target || target === sourceTarget) return;
        sourceTarget = target;
        const description = document.createElement("div");
        description.textContent = target.dataset.source;
        tooltip.replaceChildren(description);
        tooltip.classList.add("visible");
        placeTooltip(event.clientX, event.clientY);
      });
      document.addEventListener("mousemove", (event) => {
        if (sourceTarget) placeTooltip(event.clientX, event.clientY);
      });
      document.addEventListener("mouseout", (event) => {
        if (!sourceTarget) return;
        if (event.relatedTarget && sourceTarget.contains(event.relatedTarget)) return;
        sourceTarget = null;
        hideTooltip();
      });

      function parseNmapValues(values) {
        const items = values.map((value) => {
          try { return JSON.parse(value); } catch { return null; }
        }).filter(Boolean);
        return {
          summary: items.find((item) => item.kind === "summary"),
          hosts: items.filter((item) => item.kind === "host" && item.host).map((item) => item.host),
          raw: items.find((item) => item.kind === "raw"),
        };
      }

      function parseFirebaseValues(values) {
        const findings = [];
        const resources = [];
        for (const value of values) {
          try {
            const item = JSON.parse(value);
            if (item && item.kind === "resource" && item.id && item.path) {
              resources.push(item);
              continue;
            }
            if (item && item.kind === "finding" && item.text) {
              findings.push(item.text);
              continue;
            }
          } catch {
            // Compatibilidad con hallazgos guardados antes de los recursos JSON.
          }
          findings.push(value);
        }
        return { findings, resources };
      }

      function buildFirebaseOutput(values, sources) {
        const data = parseFirebaseValues(values || []);
        const container = document.createElement("div");
        container.className = "firebase-report";
        setSource(container, valuesSource(sources, values), true);

        if (data.findings.length) {
          const findings = document.createElement("pre");
          findings.className = "firebase-findings";
          findings.textContent = data.findings.join("\\n");
          container.append(findings);
        }

        for (const resource of data.resources) {
          const details = document.createElement("details");
          details.className = "firebase-resource";
          const summary = document.createElement("summary");
          const name = document.createElement("span");
          name.className = "firebase-resource-name";
          name.textContent = resource.path;
          const link = document.createElement("a");
          link.className = "firebase-resource-link";
          link.href = "/f/" + resource.id;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Abrir JSON";
          summary.append(name, link);
          details.append(summary);

          let content = resource.content || "";
          try {
            content = JSON.stringify(JSON.parse(content), null, 2);
          } catch {
            // Si no es JSON válido se muestra el texto tal cual.
          }
          const pre = document.createElement("pre");
          pre.textContent = content;
          details.append(pre);
          container.append(details);
        }

        return container;
      }

      function nmapNode(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
      }

      function nmapScriptBlock(script) {
        const block = nmapNode("div", "nmap-script");
        block.append(nmapNode("strong", "", script.id || "script"));
        if (script.output) block.append(nmapNode("pre", "", script.output));
        return block;
      }

      function nmapPortTable(ports) {
        const table = nmapNode("table", "nmap-table nmap-port-table");
        const colgroup = document.createElement("colgroup");
        for (const width of ["90px", "72px", "1fr", "1fr", "1fr"]) {
          const col = document.createElement("col");
          col.style.width = width;
          colgroup.append(col);
        }
        table.append(colgroup);
        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");
        for (const title of ["Puerto", "Estado", "Servicio", "Producto / versión", "Motivo"]) {
          headerRow.append(nmapNode("th", "", title));
        }
        thead.append(headerRow);
        table.append(thead);

        const tbody = document.createElement("tbody");
        for (const port of ports) {
          const row = document.createElement("tr");
          const cell = document.createElement("td");
          cell.className = "nmap-port-cell";
          cell.colSpan = 5;

          const detail = document.createElement("details");
          detail.className = "nmap-port-row";
          const summary = nmapNode("summary", "nmap-port-summary");
          summary.append(nmapNode("span", "nmap-port", port.protocol + "/" + port.portId));
          const stateClass = port.state === "open" ? "nmap-open"
            : port.state === "closed" ? "nmap-closed" : "";
          summary.append(nmapNode("span", stateClass, port.state));
          summary.append(nmapNode("span", "", [port.service, port.product].filter(Boolean).join(" ")));
          summary.append(nmapNode("span", "", [port.product, port.version].filter(Boolean).join(" ")));
          summary.append(nmapNode("span", "", port.reason));
          detail.append(summary);

          const body = nmapNode("div", "nmap-port-detail");
          const info = [];
          if (port.service) info.push("Servicio: " + port.service);
          if (port.product) info.push("Producto: " + port.product);
          if (port.version) info.push("Versión: " + port.version);
          if (port.reason) info.push("Motivo: " + port.reason);
          if (info.length) body.append(nmapNode("p", "nmap-meta", info.join(" · ")));
          for (const script of port.scripts || []) body.append(nmapScriptBlock(script));
          if (!info.length && !(port.scripts || []).length) {
            body.append(nmapNode("p", "nmap-meta", "Sin detalles adicionales."));
          }
          detail.append(body);

          cell.append(detail);
          row.append(cell);
          tbody.append(row);
        }
        table.append(tbody);
        return table;
      }

      function buildNmapPorts(hosts) {
        const container = nmapNode("div", "nmap-report");
        for (const host of hosts) {
          container.append(nmapNode("h4", "nmap-label", host.key || "host"));
          if ((host.ports || []).length) container.append(nmapPortTable(host.ports));
          for (const extra of host.extraPorts || []) {
            const reasons = (extra.reasons || [])
              .map((reason) => reason.reason + " (" + reason.count + ")").join(", ");
            container.append(nmapNode("p", "nmap-meta", extra.count + " puertos " + extra.state
              + (reasons ? " · " + reasons : "")));
          }
        }
        return container;
      }

      function nmapResultSections(values) {
        const hosts = parseNmapValues(values || []).hosts;
        const withPorts = hosts.filter((host) => (host.ports || []).length
          || (host.extraPorts || []).length);
        return withPorts.length ? [["Puertos", buildNmapPorts(withPorts)]] : [];
      }

      function asnValues(values) {
        const found = [];
        for (const value of values || []) {
          for (const match of String(value).match(/\\bAS\\d+\\b/gi) || []) {
            found.push(match.toUpperCase());
          }
        }
        return [...new Set(found)];
      }

      const sourceLabels = {
        digip: "IP", reversewhois: "Reverse WHOIS", ripe: "RIPE", asn: "ASN",
        radb: "Rangos RADB", ipranges: "Rangos WHOIS", sublist3r: "Sublist3r",
        crtsh: "crt.sh + httpx",
        reconftw: "ReconFTW",
      };

      function sourceText(modules) {
        return [...new Set((modules || []).filter(Boolean))]
          .map((module) => sourceLabels[module] || module)
          .join(", ");
      }

      function unionSource(sources) {
        const all = [];
        for (const modules of Object.values(sources || {})) {
          for (const module of modules || []) {
            if (!all.includes(module)) all.push(module);
          }
        }
        return all;
      }

      function valuesSource(sources, values) {
        const all = [];
        for (const value of values || []) {
          for (const module of sources?.[value] || []) {
            if (!all.includes(module)) all.push(module);
          }
        }
        return all;
      }

      function setSource(node, modules, block) {
        const text = sourceText(modules);
        if (!text) return node;
        node.dataset.source = "Fuente: " + text;
        node.classList.add(block ? "source-block" : "source-item");
        return node;
      }

      function buildResultsOutput(values, type, sources) {
        if (type === "firebase") return buildFirebaseOutput(values, sources);
        if (type === "asn") {
          const output = document.createElement("pre");
          const groups = new Map();
          for (const value of values || []) {
            for (const match of String(value).match(/\\bAS\\d+\\b/gi) || []) {
              const asn = match.toUpperCase();
              const modules = groups.get(asn) || [];
              for (const module of sources?.[value] || []) {
                if (!modules.includes(module)) modules.push(module);
              }
              groups.set(asn, modules);
            }
          }
          let index = 0;
          for (const [asn, modules] of groups) {
            if (index++) output.append(document.createTextNode("\\n"));
            const span = document.createElement("span");
            span.textContent = asn;
            output.append(setSource(span, modules));
          }
          return output;
        }
        if (type === "screenshot") {
          const list = document.createElement("div");
          list.className = "screenshot-list";
          values.forEach((value) => {
            const parts = value.split("\\t");
            const path = parts[0].trim();
            const source = parts.slice(1).join("\\t").trim();
            const name = path.startsWith("/screenshots/")
              ? path.slice("/screenshots/".length) : "";
            if (!name || !/^[A-Za-z0-9._-]+$/.test(name) || name.includes("..")) return;
            const assetPath = "/s/" + screenshotId(name);
            const link = document.createElement("a");
            link.href = assetPath;
            setSource(link, sources?.[value]);
            const image = document.createElement("img");
            image.src = assetPath;
            image.className = "screenshot-thumb";
            image.decoding = "async";
            image.loading = "lazy";
            image.alt = source ? "Captura de " + source : "Captura";
            if (source) {
              link.title = source;
              image.title = source;
            }
            link.append(image);
            if (source) {
              const caption = document.createElement("span");
              caption.className = "screenshot-caption";
              caption.textContent = source;
              link.append(caption);
            }
            list.append(link);
          });
          return list;
        }
        const output = document.createElement("pre");
        const linked = type === "url" || type === "reversewhois" || type === "ripe";
        values.forEach((value, index) => {
          if (index) output.append(document.createTextNode("\\n"));
          if (!linked) {
            const span = document.createElement("span");
            span.textContent = value;
            output.append(setSource(span, sources?.[value]));
            return;
          }
          let parsed;
          try {
            parsed = new URL(value);
            if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
          } catch {
            const span = document.createElement("span");
            span.textContent = value;
            output.append(setSource(span, sources?.[value]));
            return;
          }
          const link = document.createElement("a");
          link.href = parsed.href;
          link.textContent = type === "reversewhois" ? "ViewDNS"
            : type === "ripe" ? "ripe.net" : value;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          output.append(setSource(link, sources?.[value]));
        });
        return output;
      }
    </script>
    <main class="content">${content}</main>
  </div>
  <script>
    const menuToggle = document.getElementById("menu-toggle");
    const tabs = document.getElementById("tabs");

    function closeMenu() {
      tabs.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }

    menuToggle.addEventListener("click", () => {
      const open = tabs.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    tabs.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!tabs.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });
  </script>
</body>
</html>`;
}

/** Aviso rojo discreto cuando la lista de resolvers lleva más de 24 h sin validarse. */
function resolverWarning(stats: ResolverStats, withLink = false): string {
  const when = stats.lastValidated
    ? new Date(stats.lastValidated).toLocaleString("es-ES", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      })
    : "";
  const detail = when ? ` Última validación: ${when}.` : "";
  const link = withLink ? ` <a href="/resolvers">Validar ahora</a>` : "";
  return `<p id="resolver-warning" class="resolver-warning"${stats.stale ? "" : " hidden"} role="status"><span aria-hidden="true">⚠</span><span>La lista de resolvers lleva más de 24 h sin actualizarse.${detail}${link}</span></p>`;
}

function resolversScript(): string {
  return `
<script>
  const form = document.getElementById("validate-form");
  const urlInput = document.getElementById("source-url");
  const status = document.getElementById("status");
  const count = document.getElementById("resolver-count");
  const warning = document.getElementById("resolver-warning");
  const list = document.getElementById("resolver-list");

  function render(items, stats) {
    const valid = stats?.valid ?? items.length;
    const total = stats?.total ?? 0;
    count.textContent = total > 0 ? valid + "/" + total : String(valid);
    if (warning) warning.hidden = !stats?.stale;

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
    render(data.resolvers, data.stats);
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
      status.textContent = data.total > 0
        ? data.count + " de " + data.total + " resolvers válidos guardados."
        : data.count + " resolvers válidos guardados.";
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
  const stats = getResolverStats();
  return layout(
    "resolvers",
    `<h1 class="page-title">Resolvers</h1>
${resolverWarning(stats)}
<section class="panel">
  <h2 class="panel-title">Validar lista</h2>
  <form id="validate-form" class="form-row">
    <input id="source-url" class="input" type="url" value="https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt" required>
    <button class="btn btn-primary" type="submit">Validar</button>
  </form>
  <p id="status" class="status"></p>
</section>
<section class="panel">
  <h2 class="panel-title">Servidores válidos <span id="resolver-count" class="resolver-count">0</span></h2>
  <p class="resolver-actions"><button id="clear" class="btn btn-ghost" type="button">Vaciar lista</button></p>
  <details class="resolver-details">
    <summary>Lista completa</summary>
    <ul id="resolver-list" class="result-list"></ul>
  </details>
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
  const TARGET_MAX_HEIGHT = 110;

  function targetLines() {
    return targetInput.value.split(/\\r?\\n/).map((line) => line.trim()).filter(Boolean);
  }

  // Una línea mantiene el alto original; con varias crece hasta cinco líneas y el resto hace scroll.
  function resizeTargetInput() {
    targetInput.style.height = "38px";
    // scrollHeight no incluye el borde de 1 px de cada lado.
    const needed = targetInput.scrollHeight + 2;
    targetInput.style.height = Math.min(Math.max(needed, 38), TARGET_MAX_HEIGHT) + "px";
    targetInput.style.overflowY = needed > TARGET_MAX_HEIGHT ? "auto" : "hidden";
  }

  function modulesIn(root) {
    return Array.from(root.querySelectorAll('input[name="module"]'));
  }

  function availableModules(root) {
    return modulesIn(root).filter((checkbox) => !checkbox.disabled);
  }

  function allSelected(root) {
    const checkboxes = availableModules(root);
    return checkboxes.length > 0 && checkboxes.every((checkbox) => checkbox.checked);
  }

  function syncButtons() {
    document.getElementById("select-all").classList.toggle("active", allSelected(document));
    for (const button of document.querySelectorAll("[data-select-section]")) {
      button.classList.toggle("active", allSelected(button.closest("[data-module-section]")));
    }
  }

  const flow = document.getElementById("flow");
  const flowCount = document.getElementById("flow-count");
  const flowInfo = {
    shuffledns: { label: "shuffledns", subtitle: "fuerza bruta DNS", kind: "subdomain" },
    subfinder: { label: "subfinder", subtitle: "fuentes pasivas", kind: "subdomain" },
    assetfinder: { label: "assetfinder", subtitle: "dominios relacionados", kind: "subdomain" },
    sublist3r: { label: "Sublist3r", subtitle: "OSINT + motores", kind: "subdomain" },
    reversewhois: { label: "Reverse WHOIS", subtitle: "ViewDNS", kind: "whois" },
    ripe: { label: "RIPE", subtitle: "ripe.net", kind: "whois" },
    alterx: { label: "alterx + dnsx", subtitle: "permutaciones", kind: "subdomain" },
    crtsh: { label: "crt.sh + httpx", subtitle: "Certificate Transparency", kind: "subdomain" },
    ctfr: { label: "ctfr", subtitle: "crt.sh HTTPS", kind: "subdomain" },
    analyticsrelationships: { label: "analyticsrelationships", subtitle: "ID de Analytics", kind: "domain" },
    dig: { label: "dig", subtitle: "registros DNS", kind: "dns" },
    digip: { label: "IP", subtitle: "direcciones IP", kind: "ip" },
    asn: { label: "ASN", subtitle: "sistema autónomo", kind: "whois" },
    radb: { label: "Rangos RADB", subtitle: "CIDR por ASN", kind: "ip" },
    ipranges: { label: "Rangos WHOIS", subtitle: "CIDR por IP", kind: "ip" },
    whois: { label: "whois", subtitle: "datos de registro", kind: "whois" },
    cero: { label: "cero", subtitle: "certificados TLS", kind: "domain" },
    katana: { label: "katana", subtitle: "crawl + URLs", kind: "crawler" },
    gau: { label: "gau", subtitle: "URLs históricas", kind: "crawler" },
    reconftw: { label: "ReconFTW · Subdominios", subtitle: "-s subdominios + web", kind: "suite" },
    reconftw_passive: { label: "ReconFTW · Pasivo", subtitle: "-p solo fuentes pasivas", kind: "suite" },
    reconftw_web: { label: "ReconFTW · Web", subtitle: "-w análisis web", kind: "suite" },
    reconftw_full: { label: "ReconFTW · Completo", subtitle: "-r OSINT + vulns", kind: "suite" },
    nmap: { label: "nmap", subtitle: "puertos, servicios y SO", kind: "nmap" },
    burningbase: { label: "burningbase", subtitle: "configuración Firebase", kind: "firebase" },
    gowitness: { label: "gowitness", subtitle: "capturas full-page", kind: "crawler" },
  };

  const flowIconShapes = {
    subdomain: [
      { tag: "circle", cx: 5, cy: 5, r: 2 },
      { tag: "circle", cx: 5, cy: 19, r: 2 },
      { tag: "circle", cx: 19, cy: 12, r: 2 },
      { tag: "path", d: "M7 6 17 11" },
      { tag: "path", d: "M7 18 17 13" },
    ],
    domain: [
      { tag: "circle", cx: 12, cy: 12, r: 8 },
      { tag: "path", d: "M4 12h16" },
      { tag: "path", d: "M12 4c2.6 2.2 2.6 13.8 0 16" },
      { tag: "path", d: "M12 4c-2.6 2.2-2.6 13.8 0 16" },
    ],
    crawler: [
      { tag: "ellipse", cx: 12, cy: 12, rx: 3, ry: 3.5 },
      { tag: "circle", cx: 12, cy: 7.5, r: 1.5 },
      { tag: "path", d: "M9 9 5.5 6.5" },
      { tag: "path", d: "M8.5 11 4.5 10.5" },
      { tag: "path", d: "M8.5 13 4.5 15" },
      { tag: "path", d: "M9 15 5.5 18" },
      { tag: "path", d: "M15 9 18.5 6.5" },
      { tag: "path", d: "M15.5 11 19.5 10.5" },
      { tag: "path", d: "M15.5 13 19.5 15" },
      { tag: "path", d: "M15 15 18.5 18" },
    ],
    suite: [
      { tag: "path", d: "M12 3 4.5 6v5.5c0 4.6 3 7.9 7.5 9.5 4.5-1.6 7.5-4.9 7.5-9.5V6L12 3Z" },
      { tag: "circle", cx: 12, cy: 11.5, r: 2.5 },
      { tag: "path", d: "M12 14v3" },
    ],
    dns: [
      { tag: "path", d: "M20 6c0 1.7-3.6 3-8 3S4 7.7 4 6s3.6-3 8-3 8 1.3 8 3Z" },
      { tag: "path", d: "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" },
      { tag: "path", d: "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" },
    ],
    ip: [
      { tag: "rect", x: 3, y: 4, width: 18, height: 7, rx: 1.5 },
      { tag: "path", d: "M6 7.5h.01" },
      { tag: "path", d: "M6 12v8" },
      { tag: "path", d: "M18 12v8" },
      { tag: "path", d: "M6 17h12" },
      { tag: "circle", cx: 6, cy: 20, r: 1 },
      { tag: "circle", cx: 18, cy: 20, r: 1 },
    ],
    whois: [
      { tag: "path", d: "M6 3h8l4 4v14H6z" },
      { tag: "path", d: "M14 3v4h4" },
      { tag: "circle", cx: 12, cy: 14, r: 3 },
      { tag: "path", d: "m14.2 16.2 2.8 2.8" },
    ],
    nmap: [
      { tag: "circle", cx: 12, cy: 12, r: 9 },
      { tag: "circle", cx: 12, cy: 12, r: 5 },
      { tag: "circle", cx: 12, cy: 12, r: 1.5 },
      { tag: "path", d: "M12 12 19 5" },
    ],
    firebase: [
      { tag: "path", d: "M12 3c1 3-1 4-1 6 0 1.2.8 2 1.8 2.2C13.5 12.8 15 14.2 15 16.5A5 5 0 0 1 5 16.5c0-2.8 2-4.5 3.2-6.1.4 1.3 1.2 2 2 2.2-.8-2.3.4-4.5 1.8-6.2Z" },
      { tag: "path", d: "M10 20a3.5 3.5 0 0 0 7-1c0-2.3-2-4-3-5-.3 1.6-1.3 2.5-2.5 3.2-.8.5-1.5 1.5-1.5 2.8Z" },
    ],
  };

  function makeFlowIcon(kind) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    for (const [name, value] of Object.entries({
      viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round",
      "aria-hidden": "true",
    })) svg.setAttribute(name, value);

    for (const shape of flowIconShapes[kind] ?? flowIconShapes.domain) {
      const element = document.createElementNS("http://www.w3.org/2000/svg", shape.tag);
      for (const [name, value] of Object.entries(shape)) {
        if (name !== "tag") element.setAttribute(name, String(value));
      }
      svg.append(element);
    }
    return svg;
  }

  function executionOrder() {
    const selected = availableModules(document).filter((checkbox) => checkbox.checked)
      .map((checkbox) => checkbox.value);
    const vertical = new Set();
    const nmapSet = new Set(["nmap"]);
    const extras = new Set(["burningbase"]);
    const last = new Set(["gowitness"]);
    const dnsIp = ["dig", "whois", "digip", "reversewhois", "ripe", "asn", "radb", "ipranges"];
    const dnsIpSet = new Set(dnsIp);
    const horizontal = selected.filter(
      (module) => !vertical.has(module) && !nmapSet.has(module)
        && !extras.has(module) && !last.has(module)
    );
    const rest = horizontal.filter((module) => !dnsIpSet.has(module));
    // DNS + IP, resto horizontal, alterx, vertical, nmap, extras y, al final, gowitness.
    return [
      ...dnsIp.filter((module) => horizontal.includes(module)),
      ...rest.filter((module) => module !== "alterx"),
      ...rest.filter((module) => module === "alterx"),
      ...selected.filter((module) => vertical.has(module)),
      ...selected.filter((module) => nmapSet.has(module)),
      ...selected.filter((module) => extras.has(module)),
      ...selected.filter((module) => last.has(module)),
    ];
  }

  let flowState = { current: "", scans: [] };

  function flowColumns() {
    const width = flow.clientWidth - 28; // padding horizontal del panel
    if (width >= 760) return 4;
    if (width >= 560) return 3;
    if (width >= 360) return 2;
    return 1;
  }

  function makeFlowArrow(direction, active) {
    const arrow = document.createElement("span");
    arrow.className = "flow-arrow flow-arrow--" + direction + (active ? " active" : "");
    arrow.setAttribute("aria-hidden", "true");
    return arrow;
  }

  function renderFlow(current = flowState.current, scans = flowState.scans) {
    flowState = { current, scans };
    flow.replaceChildren();
    const modules = executionOrder();
    flowCount.textContent = modules.length ? modules.length + " pasos" : "";
    if (!modules.length) {
      const empty = document.createElement("p");
      empty.className = "flow-empty";
      empty.textContent = "Marca módulos para ver el orden de ejecución.";
      flow.append(empty);
      return;
    }

    const cols = flowColumns();
    flow.style.setProperty("--flow-cols", String(cols));
    const byModule = new Map(scans.map((scan) => [scan.module, scan]));
    const rows = [];
    for (let i = 0; i < modules.length; i += cols) rows.push(modules.slice(i, i + cols));

    rows.forEach((rowModules, rowIndex) => {
      const row = document.createElement("div");
      row.className = "flow-row";

      rowModules.forEach((module, offset) => {
        if (offset > 0) row.append(makeFlowArrow("right", module === current));

        const info = flowInfo[module] ?? { label: module, subtitle: "", kind: "" };
        const scan = byModule.get(module);
        const node = document.createElement("div");
        node.className = "flow-node kind-" + info.kind;
        if (scan?.error) node.classList.add("error");
        else if (module === current) node.classList.add("active");
        else if (scan) node.classList.add("done");

        const icon = document.createElement("span");
        icon.className = "flow-icon";
        icon.append(makeFlowIcon(info.kind));
        const content = document.createElement("div");
        content.className = "flow-content";
        const label = document.createElement("span");
        label.className = "flow-label";
        label.textContent = info.label;
        const subtitle = document.createElement("span");
        subtitle.className = "flow-subtitle";
        subtitle.textContent = info.subtitle;
        content.append(label, subtitle);
        const badge = document.createElement("span");
        badge.className = "flow-badge";
        badge.textContent = scan?.error ? "Error" : String(rowIndex * cols + offset + 1);
        node.append(icon, content, badge);
        row.append(node);
      });

      flow.append(row);
      const nextRow = rows[rowIndex + 1];
      if (!nextRow) return;

      const activeTurn = nextRow[0] === current;
      const turn = document.createElement("div");
      if (cols === 1) {
        turn.className = "flow-turn flow-turn--straight" + (activeTurn ? " active" : "");
        turn.append(makeFlowArrow("down", activeTurn));
      } else {
        turn.className = "flow-turn" + (activeTurn ? " active" : "");
        turn.setAttribute("aria-hidden", "true");
        for (const part of ["out", "right", "across", "left", "in"]) {
          const segment = document.createElement("span");
          segment.className = "flow-turn-" + part;
          turn.append(segment);
        }
      }
      flow.append(turn);
    });
  }

  function toggleModules(root) {
    const checked = allSelected(root);
    for (const checkbox of availableModules(root)) checkbox.checked = !checked;
    syncButtons();
    renderFlow();
  }

  document.getElementById("select-all").addEventListener("click", () => toggleModules(document));
  for (const button of document.querySelectorAll("[data-select-section]")) {
    button.addEventListener("click", () => toggleModules(button.closest("[data-module-section]")));
  }
  for (const checkbox of modulesIn(document)) {
    checkbox.addEventListener("change", () => {
      syncButtons();
      renderFlow();
    });
  }
  syncButtons();
  renderFlow();

  const nmapProfile = document.getElementById("nmap-profile");
  const nmapPorts = document.getElementById("nmap-ports");
  const nmapTiming = document.getElementById("nmap-timing");
  const nmapTimeout = document.getElementById("nmap-timeout");
  const nmapHostTimeout = document.getElementById("nmap-host-timeout");
  const nmapScriptsFilter = document.getElementById("nmap-scripts-filter");
  const nmapScriptList = document.getElementById("nmap-script-list");
  const nmapScriptsSelected = document.getElementById("nmap-scripts-selected");
  const nmapCommand = document.getElementById("nmap-command");
  const nmapZombie = document.getElementById("nmap-zombie");
  const nmapRelay = document.getElementById("nmap-relay");
  const nmapZombieField = document.getElementById("nmap-zombie-field");
  const nmapRelayField = document.getElementById("nmap-relay-field");
  const selectedNmapScripts = new Set();

  // Catálogo de scripts NSE más habituales; el filtro busca por nombre, categoría y descripción.
  const nseCatalog = [
    { name: "http-title", categories: ["http", "safe"], description: "Muestra el título de la página web." },
    { name: "http-headers", categories: ["http", "safe"], description: "Muestra las cabeceras HTTP del servidor." },
    { name: "http-methods", categories: ["http", "safe"], description: "Comprueba los métodos HTTP permitidos." },
    { name: "http-enum", categories: ["http", "intrusive"], description: "Enumera aplicaciones y rutas web habituales." },
    { name: "http-robots.txt", categories: ["http", "safe"], description: "Lee y muestra robots.txt." },
    { name: "http-favicon", categories: ["http", "safe"], description: "Obtiene el favicon y calcula su hash." },
    { name: "http-trace", categories: ["http", "safe"], description: "Comprueba si el método TRACE está habilitado." },
    { name: "ssl-cert", categories: ["ssl", "safe"], description: "Muestra los certificados TLS del servicio." },
    { name: "ssl-known-key", categories: ["ssl", "safe"], description: "Detecta claves TLS conocidas y vulnerables." },
    { name: "ssh-hostkey", categories: ["ssh", "safe"], description: "Muestra la huella de la clave del servidor SSH." },
    { name: "ssh-auth-methods", categories: ["ssh", "safe"], description: "Enumera los métodos de autenticación SSH." },
    { name: "ftp-anon", categories: ["ftp", "safe"], description: "Comprueba si el servidor FTP permite acceso anónimo." },
    { name: "ftp-bounce", categories: ["ftp", "safe"], description: "Comprueba si el FTP permite reenvío de conexiones." },
    { name: "smtp-commands", categories: ["smtp", "safe"], description: "Enumera los comandos SMTP soportados." },
    { name: "dns-brute", categories: ["dns", "intrusive"], description: "Fuerza bruta de registros DNS del dominio." },
    { name: "dns-service-discovery", categories: ["dns", "safe"], description: "Descubre servicios anunciados por DNS-SD." },
    { name: "nbstat", categories: ["netbios", "safe"], description: "Obtiene el nombre NetBIOS y la dirección MAC." },
    { name: "smb-os-discovery", categories: ["smb", "safe"], description: "Obtiene el sistema operativo mediante SMB." },
    { name: "smb-security-mode", categories: ["smb", "safe"], description: "Muestra la configuración de seguridad SMB." },
    { name: "snmp-sysdescr", categories: ["snmp", "safe"], description: "Lee la descripción del sistema por SNMP." },
    { name: "snmp-info", categories: ["snmp", "safe"], description: "Recoge información básica del dispositivo por SNMP." },
    { name: "telnet-encryption", categories: ["telnet", "safe"], description: "Indica si la sesión Telnet está cifrada." },
    { name: "vnc-info", categories: ["vnc", "safe"], description: "Muestra la versión y opciones del servidor VNC." },
    { name: "mysql-info", categories: ["mysql", "safe"], description: "Muestra la versión y el protocolo de MySQL." },
    { name: "ms-sql-info", categories: ["mssql", "safe"], description: "Muestra información del servidor SQL Server." },
    { name: "redis-info", categories: ["redis", "safe"], description: "Obtiene información del servidor Redis." },
    { name: "mongodb-info", categories: ["mongodb", "safe"], description: "Obtiene información del servidor MongoDB." },
    { name: "upnp-info", categories: ["upnp", "safe"], description: "Extrae información de dispositivos UPnP." },
    { name: "safe", categories: ["categoría"], description: "Script de la categoría segura: solo productos y versiones." },
    { name: "default", categories: ["categoría"], description: "Script de la categoría por defecto." },
    { name: "discovery", categories: ["categoría"], description: "Script de la categoría de descubrimiento." },
    { name: "vuln", categories: ["categoría"], description: "Script de la categoría de vulnerabilidades." },
  ];

  const nmapOptionBoxes = () => Array.from(document.querySelectorAll("[data-nmap-option]"));
  const nmapProfileFlags = {
    quick: ["-F", "--open"],
    hosts: ["-sn", "-n", "--max-retries=1"],
    deep: ["-sn", "-PR", "-PE", "-PP", "-PM", "-PS80,443,5223", "-PA80,443", "-PU5353,1900", "-n", "--max-retries=2"],
    service: ["-sV", "-sC", "--open"],
    full: ["-sV", "-sC", "-O", "-p-"],
    custom: [],
  };

  function renderNmapScripts() {
    const query = nmapScriptsFilter.value.trim().toLowerCase();
    nmapScriptList.replaceChildren();
    const visible = nseCatalog.filter((script) =>
      !query || [script.name, ...script.categories, script.description]
        .join(" ").toLowerCase().includes(query));
    if (!visible.length) {
      nmapScriptList.textContent = "No hay scripts que coincidan con la búsqueda.";
      return;
    }
    for (const script of visible) {
      const label = document.createElement("label");
      label.className = "check nmap-script-option";
      label.title = script.description;
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = selectedNmapScripts.has(script.name);
      box.setAttribute("data-nmap-script", script.name);
      box.addEventListener("change", () => {
        if (box.checked) selectedNmapScripts.add(script.name);
        else selectedNmapScripts.delete(script.name);
        resolveNmapConflicts();
        syncNmapScripts();
        updateNmapCommand();
      });
      const text = document.createElement("span");
      text.className = "nmap-script-text";
      const code = document.createElement("code");
      code.textContent = script.name;
      const categories = document.createElement("small");
      categories.textContent = script.categories.join(" · ");
      text.append(code, categories);
      label.append(box, text);
      nmapScriptList.append(label);
    }
  }

  function syncNmapScripts() {
    const defaultScripts = nmapOptionBoxes().find((box) => box.value === "-sC");
    if (selectedNmapScripts.size && defaultScripts?.checked) defaultScripts.checked = false;
    const names = [...selectedNmapScripts].sort();
    nmapScriptsSelected.textContent = names.length
      ? "Seleccionados: --script=" + names.join(",") : "";
  }

  function refreshNmapArgFields() {
    const checked = nmapOptionBoxes().filter((box) => box.checked).map((box) => box.value);
    nmapZombieField.hidden = !checked.includes("-sI");
    nmapRelayField.hidden = !checked.includes("-b");
  }

  function resolveNmapConflicts() {
    const boxes = nmapOptionBoxes();
    const checked = boxes.filter((box) => box.checked).map((box) => box.value);
    const has = (flag) => checked.includes(flag);
    const uncheck = (flags) => boxes.forEach((box) => {
      if (flags.includes(box.value)) box.checked = false;
    });
    const tcp = ["-sS", "-sT", "-sN", "-sF", "-sX", "-sA", "-sW", "-sM", "-sY", "-sZ"];

    if (has("-Pn")) {
      uncheck(["-PE", "-PR", "-PP", "-PM", "-PS80,443,5223", "-PA80,443", "-PU5353,1900"]);
    }
    if (has("-n")) uncheck(["-R"]);
    if (has("-R")) uncheck(["-n"]);
    const activeTcp = tcp.find(has);
    if (activeTcp) uncheck(tcp.filter((flag) => flag !== activeTcp));
    if (has("-sO")) uncheck([...tcp, "-sU", "-sn", "-sL", "-A"]);
    if (has("-sU")) uncheck(["-sO", "-sn", "-sL"]);
    if (has("-sn") || has("-sL")) uncheck([...tcp, "-sU", "-sO", "-A", "-Pn"]);
    if (has("-sL")) {
      uncheck(boxes.filter((box) => box.checked
        && !["-sL", "-n", "-R", "-6"].includes(box.value)).map((box) => box.value));
    }
    if (nmapPorts.value.trim()) uncheck(["-p-"]);
    if (selectedNmapScripts.size) uncheck(["-sC"]);
  }

  function nmapOptions() {
    const flags = [];
    for (const box of nmapOptionBoxes()) {
      if (!box.checked) continue;
      if (box.value === "-sI") {
        flags.push("-sI" + (nmapZombie.value.trim() || "zombie"));
      } else if (box.value === "-b") {
        flags.push("-b" + (nmapRelay.value.trim() || "ftp.relay"));
      } else {
        flags.push(box.value);
      }
    }
    return {
      profile: nmapProfile.value,
      ports: nmapPorts.value.trim(),
      timing: nmapTiming.value,
      timeoutMs: nmapTimeout.value ? Number(nmapTimeout.value) : "",
      hostTimeoutMs: nmapHostTimeout.value ? Number(nmapHostTimeout.value) : "",
      options: flags,
      scripts: [...selectedNmapScripts].sort().join(","),
      command: "",
    };
  }

  function updateNmapCommand() {
    const opts = nmapOptions();
    const args = [];
    if (opts.hostTimeoutMs) args.push("--host-timeout", opts.hostTimeoutMs + "ms");
    args.push(...opts.options);
    if (opts.scripts) args.push("--script=" + opts.scripts);
    args.push(opts.timing);
    if (opts.ports) args.push("-p", opts.ports);
    // Con varios objetivos cada uno se lanza en su propio informe; el comando
    // mostrado usa el primero para no sugerir una lista pasada a nmap.
    args.push("-oX", "-", targetLines()[0] || "<target>");
    nmapCommand.value = "nmap " + args.join(" ");
  }

  function applyNmapProfile() {
    const flags = nmapProfileFlags[nmapProfile.value] || [];
    for (const box of nmapOptionBoxes()) box.checked = flags.includes(box.value);
    selectedNmapScripts.clear();
    resolveNmapConflicts();
    syncNmapScripts();
    refreshNmapArgFields();
    renderNmapScripts();
    updateNmapCommand();
  }

  nmapProfile.addEventListener("change", applyNmapProfile);
  for (const box of nmapOptionBoxes()) {
    box.addEventListener("change", () => {
      if (box.value === "-sC" && box.checked) selectedNmapScripts.clear();
      resolveNmapConflicts();
      syncNmapScripts();
      refreshNmapArgFields();
      renderNmapScripts();
      updateNmapCommand();
    });
  }
  nmapScriptsFilter.addEventListener("input", renderNmapScripts);
  for (const field of [nmapPorts, nmapZombie, nmapRelay]) {
    field.addEventListener("input", () => { resolveNmapConflicts(); updateNmapCommand(); });
  }
  for (const field of [nmapTiming, nmapTimeout, nmapHostTimeout]) {
    field.addEventListener("change", updateNmapCommand);
  }
  targetInput.addEventListener("input", () => {
    resizeTargetInput();
    updateNmapCommand();
  });
  applyNmapProfile();
  resizeTargetInput();

  let flowResizeTimer = null;
  window.addEventListener("resize", () => {
    resizeTargetInput();
    if (flowResizeTimer) clearTimeout(flowResizeTimer);
    flowResizeTimer = setTimeout(() => renderFlow(), 120);
  });

  function formatResults(results) {
    const sections = [];
    if (results.domain.length) sections.push("Dominios:\\n" + results.domain.join("\\n"));
    if (results.subdomain.length) sections.push("Subdominios:\\n" + results.subdomain.join("\\n"));
    if (results.ip?.length) sections.push("Direcciones IP:\\n" + results.ip.join("\\n"));
    if (results.asn?.length) sections.push("ASN:\\n" + asnValues(results.asn).join("\\n"));
    if (results.iprange?.length) sections.push("Rangos IP:\\n" + results.iprange.join("\\n"));
    if (results.whois?.length) sections.push("WHOIS:\\n" + results.whois.join("\\n"));
    if (results.url.length) sections.push("URLs:\\n" + results.url.join("\\n"));
    if (results.reversewhois?.length) {
      sections.push("Reverse Whois:\\n" + results.reversewhois.map(() => "ViewDNS").join("\\n"));
    }
    if (results.ripe?.length) {
      sections.push("RIPE:\\n" + results.ripe.map(() => "ripe.net").join("\\n"));
    }
    if (results.screenshot?.length) {
      sections.push("Capturas:\\n" + results.screenshot.map(() => "Ver captura").join("\\n"));
    }
    if (results.firebase?.length) {
      const data = parseFirebaseValues(results.firebase);
      const lines = data.findings.slice();
      for (const resource of data.resources) lines.push(resource.path + " (JSON)");
      sections.push("Firebase:\\n" + lines.join("\\n"));
    }
    if (results.nmap?.length) {
      const data = parseNmapValues(results.nmap);
      const lines = [];
      if (data.summary?.command) lines.push("Comando: " + data.summary.command);
      if (data.summary?.summary) lines.push(data.summary.summary);
      for (const host of data.hosts) {
        const ports = (host.ports || []).map((port) => port.protocol + "/" + port.portId
          + " " + port.state + (port.service ? " " + port.service : ""));
        lines.push((host.key || "host") + ": "
          + (ports.length ? ports.join(", ") : (host.state || "sin puertos")));
      }
      sections.push("Nmap:\\n" + lines.join("\\n"));
    }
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

  function setModules(modules, current, scans = []) {
    for (const checkbox of availableModules(document)) {
      checkbox.checked = modules.includes(checkbox.value);
      checkbox.closest("label").classList.toggle("active", checkbox.value === current);
    }
    syncButtons();
    renderFlow(current, scans);
  }

  function renderRun(run, scans) {
    const byModule = new Map(scans.map((scan) => [scan.module, scan]));
    const blocks = [];
    for (const module of run.modules) {
      const scan = byModule.get(module);
      if (scan) {
        const text = module + ":\\n" + formatResults(scan.results);
        blocks.push(scan.error ? text + "\\nError: " + scan.error : text);
      } else if (module === run.current_module) {
        blocks.push(module + ":\\nEjecutando...");
      } else if (run.status === "running") {
        blocks.push(module + ":\\nPendiente");
      }
    }

    output.className = run.status === "error" ? "output error"
      : run.status === "running" ? "output running" : "output";
    output.textContent = blocks.length ? blocks.join("\\n\\n") : "Sin resultados.";
    if (run.error && !scans.some((scan) => scan.error)) {
      output.textContent += "\\n\\n" + run.error;
    }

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
    resizeTargetInput();
    setModules(data.run.modules, data.run.current_module, data.scans);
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
    const modules = executionOrder();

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
        body: JSON.stringify({
          target: targetInput.value,
          modules,
          ...(modules.includes("nmap") ? { options: { nmap: nmapOptions() } } : {}),
        })
      });
      const groups = data.groups?.length
        ? data.groups
        : [{ groupId: data.groupId, target: data.target }];
      if (groups.length > 1) {
        // Varios objetivos: cada uno tiene su propio informe. /resultados ya
        // muestra y actualiza todos los lanzamientos en curso.
        output.className = "output running";
        output.textContent = "Iniciados " + groups.length + " escaneos independientes:\\n"
          + groups.map((group) => "· " + group.target).join("\\n");
        setTimeout(() => {
          location.href = "/resultados?scan=" + encodeURIComponent(groups[0].groupId);
        }, 900);
        return;
      }
      // El id queda en la URL para poder reanudar la vista si se recarga la página.
      history.replaceState(null, "", "/scan?scan=" + encodeURIComponent(groups[0].groupId));
      loadRun(groups[0].groupId, true);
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

export async function scanPage(): Promise<string> {
  const stats = getResolverStats();
  const moduleCheckbox = async (
    module: string,
    title: string,
    doc: string,
    speed: string,
    checked = true
  ): Promise<string> => {
    const missing = await missingBinaries(module);
    const note = missing.length ? " No está instalado; falta " + missing.join(", ") + "." : "";
    const state = missing.length ? " disabled" : checked ? " checked" : "";
    return `<label class="check${missing.length ? " unavailable" : ""}" data-doc="${doc}${note}" data-speed="${speed}"><input type="checkbox"${state} name="module" value="${module}"> ${title}</label>`;
  };

  const nmapOption = (flag: string, label: string) =>
    `<label class="check"><input type="checkbox" data-nmap-option value="${flag}"> <code>${flag}</code> ${label}</label>`;
  const optionGroup = (title: string, options: readonly (readonly [string, string])[]): string =>
    `<div class="nmap-option-group"><h3>${title}</h3>${options.map(([flag, label]) => nmapOption(flag, label)).join("")}</div>`;

  return layout(
    "scan",
    `<h1 class="page-title">Scan</h1>
${resolverWarning(stats, true)}
<section class="panel">
  <h2 class="panel-title">Objetivo</h2>
  <form id="scan-form" class="form-row scan-form">
    <textarea id="target" class="input target-input" rows="1" placeholder="target.com&#10;https://app.example.com/login" required>target.com</textarea>
    <button class="btn btn-primary" type="submit">Scan</button>
  </form>
  <p class="form-hint">Escribe un objetivo por línea: cada uno se lanza como un informe independiente con los módulos marcados. Puedes mezclar dominios, IP, CIDR y URLs.</p>
  <p id="scan-status" class="status"></p>
</section>
<section class="panel">
  <h2 class="panel-title">Módulos <button id="select-all" class="btn btn-sm btn-ghost" type="button">Escaneo completo</button></h2>
  <details class="module-category" open>
    <summary>Reconocimiento horizontal <span class="module-category-note">superficie del objetivo</span></summary>
    <div class="module-grid">
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Subdominios</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("shuffledns", "shuffledns", "Fuerza subdominios con una wordlist sobre MassDNS y resuelve los válidos filtrando wildcards; usa los resolvers validados.", "normal")}
        ${await moduleCheckbox("subfinder", "subfinder", "Descubre subdominios de forma pasiva con subfinder, combinando fuentes OSINT seleccionadas como certificados, motores de búsqueda y APIs, sin enviar tráfico directo al objetivo.", "rápido")}
        ${await moduleCheckbox("assetfinder", "assetfinder", "Encuentra dominios y subdominios potencialmente relacionados con el objetivo usando fuentes pasivas como crt.sh, certspotter, Wayback Machine o VirusTotal, sin enviar tráfico directo.", "rápido")}
        ${await moduleCheckbox("sublist3r", "Sublist3r", "Enumera subdominios con Sublist3r a partir de motores de búsqueda y fuentes OSINT como Netcraft, Virustotal, DNSdumpster y Certificate Transparency; sin activar su módulo de fuerza bruta.", "lento")}
        ${await moduleCheckbox("alterx", "alterx + dnsx", "Genera permutaciones de los subdominios ya encontrados con AlterX y dnsx comprueba cuáles resuelven; repite con los hallazgos nuevos.", "varía dependiendo del sitio")}
        ${await moduleCheckbox("crtsh", "crt.sh + httpx", "Consulta en paralelo cuatro fuentes de Certificate Transparency (crt.sh, certspotter, crt.name y Shodan CTL) para enumerar subdominios; httpx filtra los que responden.", "varía dependiendo del sitio")}
        ${await moduleCheckbox("ctfr", "ctfr", "Abusa de los registros de Certificate Transparency de crt.sh para obtener subdominios HTTPS del objetivo, sin wordlist ni fuerza bruta.", "normal")}
      </div>
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Dominios</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("analyticsrelationships", "analyticsrelationships", "Extrae el ID de Google Analytics del objetivo y busca otros dominios y subdominios que compartan ese mismo ID.", "rápido")}
        ${await moduleCheckbox("cero", "cero", "Se conecta por TLS al objetivo y extrae dominios de sus certificados; descarta wildcards, IPs y nombres inválidos.", "rápido")}
      </div>
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>DNS + IP</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("dig", "dig", "Consulta con dig los registros CNAME, MX, NS y SOA del objetivo y recoge los nombres de host que aparecen en ellos.", "rápido")}
        ${await moduleCheckbox("whois", "whois", "Consulta el registro WHOIS del objetivo, extrae los servidores de nombres y el WHOIS de referencia para encontrar dominios relacionados y muestra en su propia sección los datos del registro (registrador, fechas, estados, contactos de abuso, DNSSEC, etc.).", "normal")}
        ${await moduleCheckbox("digip", "IP", "Obtiene la dirección IP del dominio con dig +short y la muestra en una sección propia de direcciones IP. Es una consulta DNS directa.", "rápido")}
        ${await moduleCheckbox("reversewhois", "Reverse WHOIS", "Añade la consulta de Reverse WHOIS en ViewDNS: https://viewdns.info/reversewhois/", "rápido")}
        ${await moduleCheckbox("ripe", "RIPE", "Añade la consulta a la base de datos de RIPE: https://apps.db.ripe.net", "rápido")}
        ${await moduleCheckbox("asn", "ASN", "Obtiene las IPs del objetivo con dig +short, consulta el whois de cada una y extrae las líneas con número de sistema autónomo (AS).", "normal")}
        ${await moduleCheckbox("radb", "Rangos RADB", "Obtiene el ASN de las IPs y consulta RADB con -i origin para extraer los rangos IPv4 en CIDR que registra el origen de cada ASN.", "normal")}
        ${await moduleCheckbox("ipranges", "Rangos WHOIS", "Consulta whois -b de cada IP del objetivo y extrae los rangos IPv4 en CIDR que devuelve su registro.", "normal")}
      </div>
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Crawlers</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("katana", "katana", "Rastrea el sitio (JavaScript, robots.txt y sitemap.xml), extrae con unfurl los dominios únicos y conserva también todas las URLs del crawl.", "extremadamente lento")}
        ${await moduleCheckbox("gau", "gau", "Recupera con gau las URLs históricas del dominio desde AlienVault OTX, Wayback Machine, Common Crawl y URLScan, usando 5 hilos.", "varía dependiendo del sitio")}
      </div>
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Integral</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("reconftw", "ReconFTW · Subdominios", "Ejecuta la fase de subdominios de ReconFTW con ./reconftw.sh -d target.com -s: enumeración de subdominios y web probing. Es el modo recomendado para el informe y conserva los hallazgos parciales si se interrumpe. *CUIDADO* con el modo activo de ReconFTW, puede ser detectado como un ataque de denegación de servicio. Repositorio: https://github.com/six2dez/reconftw", "extremadamente lento")}
        ${await moduleCheckbox("reconftw_passive", "ReconFTW · Pasivo", "Ejecuta el modo pasivo de ReconFTW con ./reconftw.sh -d target.com -p: OSINT y enumeración pasiva de subdominios sin fuerza bruta ni escaneo web completo. Las fuentes OSINT pueden tardar mucho. *CUIDADO* con el tráfico que genera ReconFTW. Repositorio: https://github.com/six2dez/reconftw", "extremadamente lento", false)}
        ${await moduleCheckbox("reconftw_web", "ReconFTW · Web", "Ejecuta el modo web de ReconFTW con ./reconftw.sh -d target.com -w: web probing y análisis web (tecnologías, WAF, nuclei, fuzzing) sobre el objetivo o los subdominios que ya tenga en su carpeta Recon. Es muy lento y activo. Repositorio: https://github.com/six2dez/reconftw", "extremadamente lento", false)}
        ${await moduleCheckbox("reconftw_full", "ReconFTW · Completo", "Ejecuta el recon completo de ReconFTW con ./reconftw.sh -d target.com -r: OSINT, subdominios, web probing, nuclei y fuzzing. Puede tardar horas; se conservan los hallazgos parciales si se interrumpe. *CUIDADO* con el modo activo de ReconFTW, puede ser detectado como un ataque de denegación de servicio. Repositorio: https://github.com/six2dez/reconftw", "extremadamente lento", false)}
      </div>
    </div>
  </details>
  <details class="module-category" open>
    <summary>Reconocimiento vertical <span class="module-category-note">puertos, servicios y sistemas</span></summary>
    <div class="module-grid">
    </div>
    <div class="module-grid">
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Puertos y servicios</h3>
        </div>
        ${await moduleCheckbox("nmap", "nmap", "Escanea hosts y puertos con Nmap y muestra un informe escrito con servicios, versiones, scripts NSE, sistema operativo y traceroute. Admite nombres, IP, CIDR y rangos; con varios objetivos, escribe uno por línea.", "varía dependiendo del sitio")}
        <div class="nmap-options">
          <div class="nmap-options-grid">
            <div class="nmap-field">
              <label for="nmap-profile">Perfil</label>
              <select id="nmap-profile">
                <option value="quick">Rápido (-F --open)</option>
                <option value="hosts">Solo hosts (-sn -n)</option>
                <option value="deep">Descubrimiento profundo</option>
                <option value="service" selected>Servicios (-sV -sC --open)</option>
                <option value="full">Completo (-sV -sC -O -p-)</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
            <div class="nmap-field">
              <label for="nmap-ports">Puertos (ej. 80,443,1000-2000)</label>
              <input id="nmap-ports" class="input" type="text" placeholder="80,443,1000-2000" maxlength="200">
            </div>
            <div class="nmap-field">
              <label for="nmap-timing">Timing</label>
              <select id="nmap-timing">
                <option value="-T0">-T0 (paranoico)</option>
                <option value="-T1">-T1 (sigiloso)</option>
                <option value="-T2">-T2 (educado)</option>
                <option value="-T3">-T3 (normal)</option>
                <option value="-T4" selected>-T4 (agresivo)</option>
                <option value="-T5">-T5 (insano)</option>
              </select>
            </div>
            <div class="nmap-field">
              <label for="nmap-timeout">Timeout general</label>
              <select id="nmap-timeout">
                <option value="">Sin límite</option>
                <option value="300000">5 minutos</option>
                <option value="900000">15 minutos</option>
                <option value="1800000">30 minutos</option>
                <option value="3600000">1 hora</option>
                <option value="7200000">2 horas</option>
              </select>
            </div>
            <div class="nmap-field">
              <label for="nmap-host-timeout">Timeout por host</label>
              <select id="nmap-host-timeout">
                <option value="">Sin límite</option>
                <option value="15000">15 segundos</option>
                <option value="30000">30 segundos</option>
                <option value="60000">1 minuto</option>
                <option value="120000">2 minutos</option>
                <option value="300000">5 minutos</option>
              </select>
            </div>
          </div>
          <div class="nmap-option-groups">
            ${optionGroup("Técnica de escaneo", [
              ["-sS", "SYN"], ["-sT", "connect"], ["-sU", "UDP"], ["-sN", "NULL"],
              ["-sF", "FIN"], ["-sX", "Xmas"], ["-sA", "ACK"], ["-sW", "Window"],
              ["-sM", "Maimon"], ["-sY", "SCTP SYN"], ["-sZ", "SCTP ACK"],
              ["-sO", "protocolos IP"], ["-sn", "solo hosts"], ["-sL", "solo listar"],
              ["-A", "agresivo"], ["-sI", "zombie indirecto"], ["-b", "relay FTP"],
              ["--scanflags=SYNACK", "flags TCP"],
            ])}
            <div class="nmap-option-stack">
              ${optionGroup("Servicios y sistema operativo", [
                ["-sV", "detección de versiones"], ["--version-light", "versiones rápidas"],
                ["-sC", "scripts por defecto"], ["-O", "detección de SO"],
                ["--osscan-limit", "limitar SO"],
              ])}
              <div class="nmap-option-group nmap-scripts-field">
                <h3>Scripts NSE</h3>
                <input id="nmap-scripts-filter" class="input" type="search" placeholder="Buscar por nombre, categoría o descripción" aria-label="Buscar scripts NSE" maxlength="100">
                <div id="nmap-script-list" class="nmap-script-list"></div>
                <p id="nmap-scripts-selected" class="nmap-group-note"></p>
              </div>
            </div>
            <div class="nmap-option-stack">
              ${optionGroup("Descubrimiento y puertos", [
                ["-Pn", "sin ping"], ["-PE", "ICMP echo"], ["-PR", "ARP"],
                ["-PP", "ICMP timestamp"], ["-PM", "ICMP netmask"],
                ["-PS80,443,5223", "SYN 80,443,5223"], ["-PA80,443", "ACK 80,443"],
                ["-PU5353,1900", "UDP 5353,1900"], ["-F", "puertos rápidos"],
                ["-p-", "todos los puertos"], ["--max-retries=1", "un reintento"],
              ])}
              ${optionGroup("DNS, red y salida", [
                ["-n", "sin resolución DNS"], ["-R", "resolver nombres"],
                ["-6", "IPv6"], ["--open", "solo puertos abiertos"],
                ["--traceroute", "traceroute"],
              ])}
            </div>
          </div>
          <div class="nmap-options-grid">
            <div class="nmap-field" id="nmap-zombie-field" hidden>
              <label for="nmap-zombie">Zombie para -sI</label>
              <input id="nmap-zombie" class="input" type="text" placeholder="zombie" maxlength="255">
            </div>
            <div class="nmap-field" id="nmap-relay-field" hidden>
              <label for="nmap-relay">Relay FTP para -b</label>
              <input id="nmap-relay" class="input" type="text" placeholder="ftp.relay" maxlength="255">
            </div>
          </div>
          <div class="nmap-field">
            <label for="nmap-command">Comando</label>
            <input id="nmap-command" class="input" type="text" readonly aria-label="Comando de Nmap">
          </div>
        </div>
      </div>
    </div>
  </details>
  <details class="module-category" open>
    <summary>Extras <span class="module-category-note">después de todo el reconocimiento</span></summary>
    <div class="module-grid">
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Firebase</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("burningbase", "burningbase", "Busca la configuración de Firebase en el objetivo y ejecuta un full-scan: prueba autenticación anónima y por email, y consulta Realtime Database y Firestore. *CUIDADO*: es activo y genera tráfico contra el proyecto Firebase. Repositorio: https://github.com/datadiego/burningbase", "varía dependiendo del sitio")}
      </div>
      <div class="module-group" data-module-section>
        <div class="module-group-head">
          <h3>Screenshots</h3>
          <button class="btn btn-sm btn-ghost" data-select-section type="button">Seleccionar todos</button>
        </div>
        ${await moduleCheckbox("gowitness", "gowitness", "Se ejecuta al final del lanzamiento, cuando ya están todos los hallazgos: intenta una captura completa (full-page) con Chrome headless de cada dominio y subdominio encontrado. Guarda las imágenes en data/screenshots y deja una miniatura por captura en el informe, con la URL de origen en el título. Repositorio: https://github.com/sensepost/gowitness", "extremadamente lento")}
      </div>
    </div>
  </details>
</section>
<section class="panel">
  <h2 class="panel-title">Orden de ejecución <span id="flow-count" class="flow-count"></span></h2>
  <div id="flow" class="flow" aria-live="polite"></div>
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
  const items = new Map();
  const signatures = new Map();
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

  const resultTypeNames = {
    domain: "dominios", subdomain: "subdominios", ip: "IP", asn: "ASN",
    iprange: "rangos IP", whois: "WHOIS", url: "URLs", reversewhois: "Reverse Whois",
    ripe: "RIPE", screenshot: "capturas", firebase: "hallazgos Firebase", nmap: "hallazgos nmap",
  };
  const moduleNames = {
    shuffledns: "shuffledns", subfinder: "subfinder", assetfinder: "assetfinder",
    sublist3r: "Sublist3r", alterx: "alterx + dnsx", crtsh: "crt.sh + httpx", ctfr: "ctfr",
    analyticsrelationships: "analyticsrelationships", dig: "dig", digip: "IP", asn: "ASN",
    radb: "Rangos RADB", ipranges: "Rangos WHOIS", whois: "whois", cero: "cero",
    katana: "katana", gau: "gau", reconftw: "ReconFTW · Subdominios",
    reconftw_passive: "ReconFTW · Pasivo", reconftw_web: "ReconFTW · Web",
    reconftw_full: "ReconFTW · Completo", nmap: "nmap", burningbase: "burningbase",
    gowitness: "gowitness",
  };

  function moduleLabel(module) {
    return moduleNames[module] || module;
  }

  function shortList(values, max) {
    return values.length > max
      ? values.slice(0, max).join(", ") + " +" + (values.length - max)
      : values.join(", ");
  }

  function addModuleChips(container, scan) {
    const modules = scan.module_summary || [];
    if (!modules.length) return;

    for (const module of modules) {
      if (module.status === "pending") continue;
      const chip = document.createElement("span");
      chip.className = "module-chip " + module.status;
      if (module.error) chip.title = module.error;
      const name = document.createElement("strong");
      name.textContent = moduleLabel(module.module);
      const count = document.createElement("span");
      count.className = "chip-count";
      if (module.status === "error") {
        count.textContent = "error";
      } else if (module.status === "running") {
        count.textContent = "en curso";
      } else {
        const counts = [];
        for (const [type, label] of Object.entries(resultTypeNames)) {
          const value = module.counts?.[type] || 0;
          if (value) counts.push(value + " " + label);
        }
        count.textContent = counts.length ? counts.join(" · ") : "0";
      }
      chip.append(name, count);
      container.append(chip);
    }

    const pending = modules.filter((module) => module.status === "pending");
    if (pending.length) {
      const chip = document.createElement("span");
      chip.className = "module-chip pending";
      const name = document.createElement("strong");
      name.textContent = "Pendientes";
      const count = document.createElement("span");
      count.className = "chip-count";
      count.textContent = pending.length + " módulos";
      chip.append(name, count);
      container.append(chip);
    }

    const empty = modules.filter((module) =>
      module.status === "done" && !module.error && !module.total);
    if (empty.length) {
      const chip = document.createElement("span");
      chip.className = "module-chip pending";
      const name = document.createElement("strong");
      name.textContent = "Sin resultados";
      const count = document.createElement("span");
      count.className = "chip-count";
      count.textContent = shortList(empty.map((module) => moduleLabel(module.module)), 6);
      chip.append(name, count);
      container.append(chip);
    }
  }

  function showEmpty() {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Todavía no hay resultados de escaneos.";
    list.replaceChildren(empty);
  }

  function buildItem(scan, justFinished) {
    const running = scan.status === "running";
    const isLatest = scan.id === targetId;
    const item = document.createElement("details");
    item.dataset.id = scan.id;
    const classes = ["result-item"];
    if (isLatest) classes.push("highlight");
    if (running) classes.push("running");
    item.className = classes.join(" ");
    item.open = openState.has(scan.id)
      ? openState.get(scan.id)
      : (isLatest && (firstRender || justFinished));
    item.addEventListener("toggle", () => openState.set(scan.id, item.open));

    const summary = document.createElement("summary");
    const summaryText = document.createElement("div");
    summaryText.className = "summary-text";

    const label = document.createElement("span");
    label.className = "summary-label";
    label.textContent = scan.target + " — " + scan.created_at;
    if (running || scan.status === "error") {
      const badge = document.createElement("span");
      badge.className = "run-badge" + (scan.status === "error" ? " error" : "");
      badge.textContent = running
        ? "En curso" + (scan.current_module ? " · " + scan.current_module : "")
        : "Error";
      label.prepend(badge);
    }
    summaryText.append(label);

    // Resumen visible antes de abrir el informe completo: qué aportó cada módulo.
    const chips = document.createElement("div");
    chips.className = "module-summary";
    addModuleChips(chips, scan);
    if (chips.children.length) summaryText.append(chips);
    summary.append(summaryText);

    // En curso vuelve a /scan con la salida parcial; terminado abre su vista detalle.
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      location.href = running
        ? "/scan?scan=" + encodeURIComponent(scan.id)
        : "/resultados/" + encodeURIComponent(scan.id);
    });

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
        items.delete(scan.id);
        signatures.delete(scan.id);
        previousStatus.delete(scan.id);
        openState.delete(scan.id);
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
    for (const [type, title] of [
      ["domain", "Dominios"], ["subdomain", "Subdominios"], ["ip", "Direcciones IP"], ["asn", "ASN"], ["iprange", "Rangos IP"], ["whois", "WHOIS"], ["url", "URLs"], ["reversewhois", "Reverse Whois"], ["ripe", "RIPE"], ["screenshot", "Capturas"], ["firebase", "Firebase"]
    ]) {
      const values = scan.results[type];
      if (!values.length) continue;
      found = true;
      const section = document.createElement("div");
      section.className = "result-section" + (type === "url" ? " urls" : "");
      const heading = document.createElement("h3");
      heading.textContent = type === "url" ? title + " (" + values.length + ")" : title;
      const output = buildResultsOutput(values, type, scan.sources?.[type]);
      section.append(heading, output);
      body.append(section);
    }

    const nmapSections = nmapResultSections(scan.results.nmap || []);
    if (nmapSections.length) {
      found = true;
      const nmapSources = unionSource(scan.sources?.nmap);
      for (const [title, output] of nmapSections) {
        const section = document.createElement("div");
        section.className = "result-section";
        const heading = document.createElement("h3");
        heading.textContent = title;
        setSource(output, nmapSources.length ? nmapSources : ["nmap"], true);
        section.append(heading, output);
        body.append(section);
      }
    }

    if (scan.error) {
      found = true;
      const section = document.createElement("div");
      section.className = "result-section errors";
      const heading = document.createElement("h3");
      heading.textContent = "Errores";
      const output = document.createElement("pre");
      output.textContent = scan.error;
      section.append(heading, output);
      body.append(section);
    }

    if (!found) {
      const output = document.createElement("pre");
      output.textContent = "Sin resultados.";
      body.append(output);
    }

    item.append(body);
    return item;
  }

  // Solo se reconstruye el bloque que está en curso o acaba de terminar. Los
  // informes ya cerrados conservan sus nodos e imágenes, sin volver a pedirlas.
  function render(data) {
    if (data.scans.length === 0) {
      items.clear();
      signatures.clear();
      list.replaceChildren();
      showEmpty();
      firstRender = false;
      return;
    }

    const ids = new Set(data.scans.map((scan) => scan.id));
    for (const [id, item] of items) {
      if (ids.has(id)) continue;
      item.remove();
      items.delete(id);
      signatures.delete(id);
      previousStatus.delete(id);
      openState.delete(id);
    }

    const ordered = [];
    for (const scan of data.scans) {
      const previous = previousStatus.get(scan.id);
      const justFinished = previous === "running" && scan.status !== "running";
      const existing = items.get(scan.id);
      // Solo se reconstruye un escaneo en curso cuando sus datos cambian; así
      // el polling no recrea nodos ni capturas si no hay novedades.
      const signature = scan.status === "running" ? JSON.stringify(scan) : "";
      const changed = scan.status === "running" && signatures.get(scan.id) !== signature;
      let item = existing;
      if (!existing || justFinished || changed) {
        // Conserva el estado abierto/cerrado si hay que sustituir el nodo.
        if (existing && (existing.open || openState.has(scan.id))) {
          openState.set(scan.id, existing.open);
        }
        const fresh = buildItem(scan, justFinished);
        if (existing) existing.replaceWith(fresh);
        item = fresh;
        items.set(scan.id, item);
      }
      if (scan.status === "running") signatures.set(scan.id, signature);
      else signatures.delete(scan.id);
      ordered.push(item);
      if (justFinished && scan.id === targetId) playAudio();
      previousStatus.set(scan.id, scan.status);
    }

    const current = Array.from(list.children);
    if (current.length !== ordered.length
      || current.some((node, index) => node !== ordered[index])) {
      list.replaceChildren(...ordered);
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
      }, 2500);
    }
  }

  clearButton.addEventListener("click", async () => {
    clearButton.disabled = true;
    showStatus("");
    try {
      await request("/api/scans", { method: "DELETE" });
      openState.clear();
      previousStatus.clear();
      signatures.clear();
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

function resultadoScript(): string {
  return `
<script>
  const panel = document.getElementById("detail-panel");
  const id = panel.dataset.id;
  const head = document.getElementById("detail-head");
  const status = document.getElementById("detail-status");
  const informeButton = document.getElementById("view-informe");
  const rawButton = document.getElementById("view-raw");
  const informePanel = document.getElementById("panel-informe");
  const rawPanel = document.getElementById("panel-raw");
  const rawList = document.getElementById("raw-list");
  const rawToggle = document.getElementById("raw-toggle");
  const openRawTools = new Set();
  const requested = new URLSearchParams(location.search).get("view");
  let mode = requested === "raw" || requested === "informe" ? requested : "informe";
  let timer = null;
  let lastReport = "";
  let lastScans = "";

  function setMode(next) {
    mode = next;
    informeButton.classList.toggle("active", mode === "informe");
    rawButton.classList.toggle("active", mode === "raw");
    informeButton.setAttribute("aria-pressed", String(mode === "informe"));
    rawButton.setAttribute("aria-pressed", String(mode === "raw"));
    informePanel.hidden = mode !== "informe";
    rawPanel.hidden = mode !== "raw";
    const url = new URL(location.href);
    if (mode === "informe") url.searchParams.delete("view");
    else url.searchParams.set("view", "raw");
    history.replaceState(null, "", url);
  }

  informeButton.addEventListener("click", () => setMode("informe"));
  rawButton.addEventListener("click", () => setMode("raw"));
  setMode(mode);

  function rawBlocks() {
    return [...rawList.querySelectorAll("details.raw-tool")];
  }

  function updateRawToggle() {
    const blocks = rawBlocks();
    const allOpen = blocks.length > 0 && blocks.every((block) => block.open);
    rawToggle.hidden = blocks.length === 0;
    rawToggle.textContent = allOpen ? "Colapsar todos" : "Abrir todos";
    rawToggle.setAttribute("aria-pressed", String(allOpen));
  }

  rawToggle.addEventListener("click", () => {
    const blocks = rawBlocks();
    const shouldOpen = !blocks.every((block) => block.open);
    openRawTools.clear();
    for (const block of blocks) {
      block.open = shouldOpen;
      if (shouldOpen) openRawTools.add(block.dataset.id);
    }
    updateRawToggle();
  });

  async function request(url) {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo cargar el informe.");
    return data;
  }

  function formatDuration(ms) {
    if (!ms) return "desconocido";
    if (ms < 1000) return ms + " ms";
    const seconds = ms / 1000;
    if (seconds < 60) return seconds.toFixed(1).replace(".", ",") + " s";
    return Math.floor(seconds / 60) + " min " + Math.round(seconds % 60) + " s";
  }

  function formatResults(results) {
    const sections = [];
    if (results.domain.length) sections.push("Dominios:\\n" + results.domain.join("\\n"));
    if (results.subdomain.length) sections.push("Subdominios:\\n" + results.subdomain.join("\\n"));
    if (results.ip?.length) sections.push("Direcciones IP:\\n" + results.ip.join("\\n"));
    if (results.asn?.length) sections.push("ASN:\\n" + asnValues(results.asn).join("\\n"));
    if (results.iprange?.length) sections.push("Rangos IP:\\n" + results.iprange.join("\\n"));
    if (results.whois?.length) sections.push("WHOIS:\\n" + results.whois.join("\\n"));
    if (results.url.length) sections.push("URLs:\\n" + results.url.join("\\n"));
    if (results.reversewhois?.length) {
      sections.push("Reverse Whois:\\n" + results.reversewhois.map(() => "ViewDNS").join("\\n"));
    }
    if (results.ripe?.length) {
      sections.push("RIPE:\\n" + results.ripe.map(() => "ripe.net").join("\\n"));
    }
    if (results.screenshot?.length) {
      sections.push("Capturas:\\n" + results.screenshot.map(() => "Ver captura").join("\\n"));
    }
    if (results.firebase?.length) {
      const data = parseFirebaseValues(results.firebase);
      const lines = data.findings.slice();
      for (const resource of data.resources) lines.push(resource.path + " (JSON)");
      sections.push("Firebase:\\n" + lines.join("\\n"));
    }
    if (results.nmap?.length) {
      const data = parseNmapValues(results.nmap);
      const lines = [];
      if (data.summary?.command) lines.push("Comando: " + data.summary.command);
      if (data.summary?.summary) lines.push(data.summary.summary);
      for (const host of data.hosts) {
        const ports = (host.ports || []).map((port) => port.protocol + "/" + port.portId
          + " " + port.state + (port.service ? " " + port.service : ""));
        lines.push((host.key || "host") + ": "
          + (ports.length ? ports.join(", ") : (host.state || "sin puertos")));
      }
      if (data.raw?.text) lines.push("Raw (-oN):\\n" + data.raw.text);
      sections.push("Nmap:\\n" + lines.join("\\n"));
    }
    return sections.length ? sections.join("\\n\\n") : "Sin resultados.";
  }

  function renderHead(report) {
    head.replaceChildren();
    const title = document.createElement("h2");
    title.className = "detail-title";
    title.textContent = report.target;
    const meta = document.createElement("p");
    meta.className = "detail-meta";
    meta.textContent = report.created_at + " · " + report.results.domain.length
      + " dominios · " + report.results.subdomain.length + " subdominios";
    head.append(title, meta);

    status.className = "status" + (report.status === "error" ? " error"
      : report.status === "done" ? " ok" : "");
    status.textContent = report.status === "running"
      ? "En curso" + (report.current_module ? " · " + report.current_module : "")
      : report.status === "error" ? "Error: " + report.error : "Finalizado";
  }

  function renderInforme(report) {
    informePanel.replaceChildren();
    const duration = document.createElement("p");
    duration.className = "report-duration";
    duration.textContent = "Tiempo total: " + formatDuration(report.duration_ms);
    const total = document.createElement("p");
    total.className = "report-total";
    total.textContent = report.results.domain.length + " dominios · "
      + report.results.subdomain.length + " subdominios";
    informePanel.append(duration, total);

    for (const [type, title] of [
      ["domain", "Dominios"], ["subdomain", "Subdominios"], ["ip", "Direcciones IP"], ["asn", "ASN"], ["iprange", "Rangos IP"], ["whois", "WHOIS"], ["url", "URLs"], ["reversewhois", "Reverse Whois"], ["ripe", "RIPE"], ["screenshot", "Capturas"], ["firebase", "Firebase"]
    ]) {
      const values = report.results[type];
      if (!values.length) continue;
      const section = document.createElement("div");
      section.className = "result-section" + (type === "url" ? " urls" : "");
      const heading = document.createElement("h3");
      heading.textContent = type === "url" ? title + " (" + values.length + ")" : title;
      const output = buildResultsOutput(values, type, report.sources?.[type]);
      section.append(heading, output);
      informePanel.append(section);
    }
    const nmapSources = unionSource(report.sources?.nmap);
    for (const [title, output] of nmapResultSections(report.results.nmap || [])) {
      const section = document.createElement("div");
      section.className = "result-section";
      const heading = document.createElement("h3");
      heading.textContent = title;
      setSource(output, nmapSources.length ? nmapSources : ["nmap"], true);
      section.append(heading, output);
      informePanel.append(section);
    }
    if (report.error) {
      const section = document.createElement("div");
      section.className = "result-section errors";
      const heading = document.createElement("h3");
      heading.textContent = "Errores";
      const output = document.createElement("pre");
      output.textContent = report.error;
      section.append(heading, output);
      informePanel.append(section);
    }
    if (!report.error && !report.results.domain.length && !report.results.subdomain.length
      && !report.results.ip?.length
      && !report.results.asn?.length
      && !report.results.iprange?.length
      && !report.results.whois?.length
      && !report.results.url.length && !report.results.reversewhois.length
      && !report.results.ripe.length && !report.results.screenshot.length
      && !report.results.firebase?.length
      && !nmapResultSections(report.results.nmap || []).length) {
      const output = document.createElement("pre");
      output.textContent = "Sin resultados.";
      informePanel.append(output);
    }
  }

  function renderRaw(scans) {
    rawList.replaceChildren();
    if (!scans.length) {
      rawToggle.hidden = true;
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Todavía no hay resultados por herramienta.";
      rawList.append(empty);
      return;
    }

    rawToggle.hidden = false;
    for (const scan of scans) {
      const block = document.createElement("details");
      block.className = "raw-tool";
      block.dataset.id = String(scan.id);
      block.addEventListener("toggle", () => {
        if (block.open) openRawTools.add(block.dataset.id);
        else openRawTools.delete(block.dataset.id);
        updateRawToggle();
      });
      const blockHead = document.createElement("summary");
      blockHead.className = "raw-tool-head";
      if (scan.error) {
        block.classList.add("error");
        const badge = document.createElement("span");
        badge.className = "run-badge error";
        badge.textContent = "Error";
        blockHead.append(badge);
      }
      const name = document.createElement("span");
      name.className = "raw-tool-name";
      name.textContent = scan.module;
      const meta = document.createElement("span");
      meta.className = "raw-tool-meta";
      const count = scan.results.domain.length + scan.results.subdomain.length
        + (scan.results.nmap?.length || 0)
        + (scan.results.firebase?.length || 0)
        + (scan.results.ip?.length || 0)
        + (scan.results.asn?.length || 0)
        + (scan.results.iprange?.length || 0)
        + (scan.results.whois?.length || 0);
      meta.textContent = count + " resultados · " + formatDuration(scan.duration_ms);
      const copy = document.createElement("button");
      copy.className = "btn btn-sm btn-ghost";
      copy.type = "button";
      copy.textContent = "Copiar";
      const text = formatResults(scan.results)
        + (scan.error ? "\\n\\nError: " + scan.error : "");
      copy.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = "Copiado";
          setTimeout(() => { copy.textContent = "Copiar"; }, 1200);
        } catch {
          copy.textContent = "No se pudo copiar";
        }
      });
      blockHead.append(name, meta, copy);

      const output = document.createElement("pre");
      output.textContent = text;
      block.append(blockHead, output);
      if (openRawTools.has(block.dataset.id)) block.open = true;
      rawList.append(block);
    }
    updateRawToggle();
  }

  async function load() {
    try {
      const data = await request("/api/scans/" + encodeURIComponent(id));
      // No se reconstruye el informe si el polling no trae cambios: así no se
      // vuelven a pedir las capturas ni se pierde el estado de los desplegables.
      const reportSignature = JSON.stringify(data.report);
      if (reportSignature !== lastReport) {
        renderHead(data.report);
        renderInforme(data.report);
        lastReport = reportSignature;
      }
      const scansSignature = JSON.stringify(data.scans);
      if (scansSignature !== lastScans) {
        renderRaw(data.scans);
        lastScans = scansSignature;
      }
      if (data.report.status === "running" && !timer) {
        timer = setTimeout(() => { timer = null; load(); }, 2500);
      }
    } catch (error) {
      status.className = "status error";
      status.textContent = error.message;
    }
  }

  load();
</script>`;
}

export function resultadoPage(id: string): string {
  return layout(
    "resultados",
    `<p><a class="back-link" href="/resultados">← Resultados</a></p>
<h1 class="page-title">Informe</h1>
<section class="panel" id="detail-panel" data-id="${escapeAttr(id)}">
  <div class="detail-head" id="detail-head"></div>
  <p id="detail-status" class="status"></p>
  <div class="detail-switch">
    <div class="layout-switch" role="group" aria-label="Modo de visualización">
      <button id="view-informe" type="button" aria-pressed="true">Informe</button>
      <button id="view-raw" type="button" aria-pressed="false">Raw</button>
    </div>
  </div>
  <div id="panel-informe" class="view-panel"></div>
  <div id="panel-raw" class="view-panel" hidden>
    <div class="raw-toolbar">
      <button id="raw-toggle" class="btn btn-sm btn-ghost" type="button" aria-pressed="false">Abrir todos</button>
    </div>
    <div id="raw-list"></div>
  </div>
</section>
${resultadoScript()}`
  );
}

function loginScript(): string {
  return `
<script>
  const form = document.getElementById("login-form");
  const status = document.getElementById("login-status");
  const button = document.getElementById("login-button");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.className = "status";
    status.textContent = "";
    button.disabled = true;
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: document.getElementById("login-username").value,
          password: document.getElementById("login-password").value
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo iniciar sesión.");
      window.location.href = "/resolvers";
    } catch (error) {
      status.className = "status error";
      status.textContent = error instanceof Error ? error.message : String(error);
      button.disabled = false;
    }
  });
</script>`;
}

export function loginPage(): string {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Racoon</title>
  <style>${styles}</style>
</head>
<body>
  <div class="login-shell">
    <form id="login-form" class="login-card">
      <div class="login-brand">
        <img class="login-logo" src="/logo.png" alt="raccoon">
      </div>
      <label>Usuario
        <input id="login-username" class="input" name="username" type="text" autocomplete="username" required autofocus>
      </label>
      <label>Contraseña
        <input id="login-password" class="input" name="password" type="password" autocomplete="current-password" required>
      </label>
      <p id="login-status" class="status" role="alert"></p>
      <button id="login-button" class="btn btn-primary" type="submit">Entrar</button>
    </form>
  </div>
  ${loginScript()}
</body>
</html>`;
}

function configuracionScript(): string {
  return `
<script>
  const form = document.getElementById("password-form");
  const status = document.getElementById("password-status");
  const button = document.getElementById("password-button");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.className = "status";
    status.textContent = "";
    button.disabled = true;
    try {
      const response = await fetch("/api/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: document.getElementById("current-password").value,
          newPassword: document.getElementById("new-password").value,
          confirmPassword: document.getElementById("confirm-password").value
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo cambiar la contraseña.");
      form.reset();
      status.className = "status ok";
      status.textContent = "Contraseña actualizada.";
    } catch (error) {
      status.className = "status error";
      status.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      button.disabled = false;
    }
  });

  for (const installButton of document.querySelectorAll("[data-install]")) {
    installButton.addEventListener("click", async () => {
      const module = installButton.getAttribute("data-install");
      const item = installButton.closest("[data-module]");
      const state = item.querySelector(".install-status");
      const output = item.querySelector(".install-output");
      installButton.disabled = true;
      output.hidden = true;
      state.className = "status";
      state.textContent = "Instalando...";
      try {
        const response = await fetch("/api/install/" + encodeURIComponent(module), { method: "POST" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "No se pudo instalar el módulo.");
        state.className = "status ok";
        state.textContent = data.message || "Módulo instalado.";
        if (data.output) {
          output.textContent = data.output;
          output.hidden = false;
        }
        const stillMissing = Array.isArray(data.stillMissing) ? data.stillMissing : [];
        if (stillMissing.length === 0) {
          const meta = item.querySelector(".install-meta");
          if (meta) {
            meta.textContent = "Instalado";
            meta.classList.add("ok");
          }
          const actions = item.querySelector(".install-actions");
          if (actions) actions.replaceChildren();
        } else {
          installButton.disabled = false;
        }
      } catch (error) {
        state.className = "status error";
        state.textContent = error instanceof Error ? error.message : String(error);
        installButton.disabled = false;
      }
    });
  }

  const copySvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  const checkSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Algunos navegadores lo bloquean; probamos el método clásico.
      }
    }
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "-1000px";
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    helper.remove();
    return ok;
  }

  for (const copyButton of document.querySelectorAll("[data-copy]")) {
    copyButton.addEventListener("click", async () => {
      const code = document.getElementById(copyButton.getAttribute("data-copy"));
      if (!code) return;
      try {
        const text = code.cloneNode(true);
        text.querySelectorAll("button").forEach((button) => button.remove());
        if (!(await copyText(text.textContent.trim()))) throw new Error("No se pudo copiar");
        copyButton.innerHTML = checkSvg;
        copyButton.classList.add("copied");
        copyButton.setAttribute("aria-label", "Copiado");
        copyButton.setAttribute("title", "Copiado");
        window.setTimeout(() => {
          copyButton.innerHTML = copySvg;
          copyButton.classList.remove("copied");
          copyButton.setAttribute("aria-label", "Copiar");
          copyButton.setAttribute("title", "Copiar");
        }, 1200);
      } catch {
        copyButton.innerHTML = copySvg;
        copyButton.classList.remove("copied");
        copyButton.setAttribute("aria-label", "No se pudo copiar");
        copyButton.setAttribute("title", "No se pudo copiar");
      }
    });
  }
</script>`;
}

function copyIconButton(id: string): string {
  return `<button class="copy-icon" data-copy="${id}" type="button" aria-label="Copiar" title="Copiar"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>`;
}

function commandGroupBlock(id: string, label: string, commands: string[]): string {
  return `<div class="command-group">
      <strong>${escapeAttr(label)}</strong>
      <div id="${id}" class="install-code command-code">${escapeAttr(commands.join("\n"))}${copyIconButton(id)}</div>
    </div>`;
}

function commandGroupCard(id: string, label: string, commands: string[]): string {
  return `<div class="install-item command-item">
      <div class="install-info">
        <strong>${escapeAttr(label)}</strong>
      </div>
      <div id="${id}" class="install-code command-code">${escapeAttr(commands.join("\n"))}${copyIconButton(id)}</div>
    </div>`;
}

export async function configuracionPage(): Promise<string> {
  const status = await modulesStatus();
  const depBlocks = dependencyGroups().map((group, index) =>
    commandGroupCard(`commands-deps-${index}`, group.label, group.commands)
  ).join("\n");
  const modules = moduleOrder.map((module) => {
    const missing = status[module] ?? [];
    const groups = manualCommandGroups(module);
    const installButton = isInstallable(module)
      ? `<button class="btn btn-sm btn-primary" data-install="${module}" type="button">Instalar</button>`
      : "";
    const action = missing.length === 0 ? "" : installButton;
    const commandDetails = groups.length && missing.length
      ? `<details class="module-commands">
          <summary>Ver comandos</summary>
          <div class="module-command-groups">
            ${groups.map((group, index) =>
              commandGroupBlock(`commands-${module}-${index}`, group.label, group.commands)
            ).join("\n")}
          </div>
        </details>`
      : "";

    return `<div class="install-item" data-module="${module}">
      <div class="install-info">
        <strong>${moduleTitles[module] ?? module}</strong>
        <div class="install-meta${missing.length ? "" : " ok"}">${missing.length ? "Falta " + escapeAttr(missing.join(", ")) : "Instalado"}</div>
      </div>
      ${action ? `<div class="install-actions">${action}</div>` : ""}
      ${commandDetails}
      <p class="install-status status" role="status"></p>
      <pre class="install-output" hidden></pre>
    </div>`;
  }).join("\n");

  return layout(
    "configuracion",
    `<h1 class="page-title">Configuración</h1>
<details class="module-category config-section">
  <summary>Dependencias del sistema</summary>
  <section class="panel">
    <p class="deps-note">
      Instala antes estos requisitos: Go 1.26 o superior
      (<a href="https://go.dev/doc/install" target="_blank" rel="noopener">instrucciones</a>),
      gcc y make (compilan <code>massdns</code>), git, Python 3 con <code>venv</code> y
      <code>pip</code>, y curl.
    </p>
    <div class="install-list">
      ${depBlocks}
    </div>
  </section>
</details>
<details class="module-category config-section">
  <summary>Módulos</summary>
  <section class="panel">
    <div class="install-list">
      ${modules}
    </div>
  </section>
</details>
<details class="module-category config-section">
  <summary>Contraseña</summary>
  <section class="panel">
    <form id="password-form" class="settings-form">
      <label>Contraseña actual
        <input id="current-password" class="input" type="password" name="currentPassword" autocomplete="current-password" required>
      </label>
      <label>Nueva contraseña
        <input id="new-password" class="input" type="password" name="newPassword" autocomplete="new-password" required>
      </label>
      <label>Repite la nueva contraseña
        <input id="confirm-password" class="input" type="password" name="confirmPassword" autocomplete="new-password" required>
      </label>
      <p id="password-status" class="status" role="status"></p>
      <button id="password-button" class="btn btn-primary" type="submit">Cambiar contraseña</button>
    </form>
  </section>
</details>
${configuracionScript()}`
  );
}
