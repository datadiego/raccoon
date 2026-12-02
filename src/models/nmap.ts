/**
 * Opciones, construcción del comando y parseo del XML de Nmap.
 *
 * Las opciones vienen de un formulario, nunca de un shell: se validan contra una
 * whitelist y se pasan a Bun.spawn como array. No se añade ninguna dependencia
 * externa: el XML de Nmap es suficientemente regular para parsearlo aquí.
 */

export type NmapProfile = "quick" | "hosts" | "deep" | "service" | "full" | "custom";

export type NmapOptions = {
  profile: NmapProfile;
  ports: string;
  timing: string;
  timeoutMs: number | "";
  hostTimeoutMs: number | "";
  options: string[];
  scripts: string;
  command: string;
};

export type NmapScript = { id: string; output: string };
export type NmapPort = {
  protocol: string;
  portId: string;
  state: string;
  reason: string;
  service: string;
  product: string;
  version: string;
  scripts: NmapScript[];
};
export type NmapHost = {
  key: string;
  state: string;
  reason: string;
  addresses: { addr: string; type: string; vendor: string }[];
  hostnames: { name: string; type: string }[];
  ports: NmapPort[];
  extraPorts: { state: string; count: string; reasons: { reason: string; count: string }[] }[];
  os: { name: string; accuracy: string }[];
  osClasses: { vendor: string; family: string; gen: string; type: string; accuracy: string; cpe: string[] }[];
  scripts: NmapScript[];
  traces: { port: string; proto: string; hops: { ttl: string; rtt: string; host: string; ip: string }[] }[];
  uptime: string;
  distance: string;
};

export const nmapProfiles: Record<NmapProfile, string[]> = {
  quick: ["-F", "--open"],
  hosts: ["-sn", "-n", "--max-retries=1"],
  deep: [
    "-sn", "-PR", "-PE", "-PP", "-PM", "-PS80,443,5223", "-PA80,443",
    "-PU5353,1900", "-n", "--max-retries=2",
  ],
  service: ["-sV", "-sC", "--open"],
  full: ["-sV", "-sC", "-O", "-p-"],
  custom: [],
};

export const nmapDefaults: NmapOptions = {
  profile: "service",
  ports: "",
  timing: "-T4",
  timeoutMs: "",
  hostTimeoutMs: "",
  options: [...nmapProfiles.service],
  scripts: "",
  command: "",
};

const allowedFlags = new Set([
  "-sS", "-sT", "-sU", "-sN", "-sF", "-sX", "-sA", "-sW", "-sM", "-sY", "-sZ",
  "-sO", "-sn", "-sL", "-sV", "--version-light", "-sC", "-O", "--osscan-limit", "-A",
  "--open", "-F", "-p-", "-Pn", "-PE", "-PP", "-PM", "-PR", "-n", "-R", "-6",
  "--traceroute", "--max-retries=1", "--max-retries=2", "--scanflags=SYNACK",
  "-sIzombie", "-bftp.relay", "-PS80,443", "-PA80,443", "-PU53,1900",
]);

const timings = new Set(["-T0", "-T1", "-T2", "-T3", "-T4", "-T5"]);
const timeouts = new Set([300000, 900000, 1800000, 3600000, 7200000]);
const hostTimeouts = new Set([15000, 30000, 60000, 120000, 300000]);
const dangerous = /[\n\r;|&$`><(){}!]/;

function allowedToken(token: string): boolean {
  return allowedFlags.has(token)
    || /^-sI[A-Za-z0-9._:-]{1,255}$/.test(token)
    || /^-b(?:[A-Za-z0-9._-]+(?::[A-Za-z0-9._-]+)?@)?[A-Za-z0-9._-]+(?::\d{1,5})?$/.test(token)
    || /^--scanflags=[A-Z]{1,64}$/.test(token)
    || /^-P[SUA][A-Za-z0-9,.-]{1,80}$/.test(token)
    || /^--script=[A-Za-z0-9][A-Za-z0-9._-]*(?:,[A-Za-z0-9][A-Za-z0-9._-]*)*$/.test(token)
    || /^--max-retries=\d{1,3}$/.test(token);
}

function unique(values: string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

function validPorts(ports: string): boolean {
  if (ports.length > 200 || !/^[0-9,\s-]+$/.test(ports)) return false;
  return ports.split(/[\s,]+/).filter(Boolean).every((token) => {
    const range = token.split("-");
    if (range.length > 2 || range.some((part) => !/^\d+$/.test(part))) return false;
    return range.every((part) => Number(part) >= 1 && Number(part) <= 65535);
  });
}

/** Aplica las mismas exclusividades que el formulario de nmap-atlas. */
function resolveConflicts(flags: string[]): string[] {
  let result = unique(flags);
  const has = (flag: string) => result.includes(flag);
  const remove = (predicate: (flag: string) => boolean) => {
    result = result.filter((flag) => !predicate(flag));
  };

  if (has("-Pn")) {
    remove((flag) => flag !== "-Pn"
      && (/^-P[ERPM]/.test(flag) || /^-P[SUA]\d/.test(flag)));
  }
  if (has("-n")) remove((flag) => flag === "-R");
  if (has("-R")) remove((flag) => flag === "-n");

  const tcp = ["-sS", "-sT", "-sN", "-sF", "-sX", "-sA", "-sW", "-sM", "-sY", "-sZ"];
  if (tcp.some(has)) {
    const active = tcp.find(has);
    remove((flag) => tcp.includes(flag) && flag !== active);
  }
  if (has("-sO")) {
    remove((flag) => [...tcp, "-sU", "-sn", "-sL", "-A"].includes(flag));
  }
  if (has("-sU")) remove((flag) => flag === "-sO" || flag === "-sn" || flag === "-sL");
  if (has("-sn") || has("-sL")) {
    remove((flag) => [...tcp, "-sU", "-sO", "-A", "-Pn"].includes(flag));
  }
  if (has("-sL")) {
    result = result.filter((flag) =>
      ["-sL", "-n", "-R", "-6"].includes(flag) || timings.has(flag));
  }
  if (result.some((flag) => flag.startsWith("--script="))) remove((flag) => flag === "-sC");
  return result;
}

export function parseNmapOptions(raw: unknown): NmapOptions {
  if (raw === undefined || raw === null) return { ...nmapDefaults, options: [...nmapDefaults.options] };
  if (typeof raw !== "object") return { ...nmapDefaults, options: [...nmapDefaults.options] };
  const value = raw as Record<string, unknown>;
  const profile: NmapProfile =
    typeof value.profile === "string" && value.profile in nmapProfiles
      ? value.profile as NmapProfile
      : nmapDefaults.profile;
  const ports = typeof value.ports === "string" ? value.ports.trim() : "";
  if (ports && !validPorts(ports)) throw new Error("La lista de puertos de Nmap no es válida.");

  const timing = typeof value.timing === "string" && timings.has(value.timing)
    ? value.timing : nmapDefaults.timing;
  const timeoutMs = typeof value.timeoutMs === "number" && timeouts.has(value.timeoutMs)
    ? value.timeoutMs : "";
  const hostTimeoutMs = typeof value.hostTimeoutMs === "number" && hostTimeouts.has(value.hostTimeoutMs)
    ? value.hostTimeoutMs : "";

  const scripts = typeof value.scripts === "string"
    ? value.scripts.trim().replace(/^--script=/, "") : "";
  if (scripts && !/^[A-Za-z0-9][A-Za-z0-9._-]*(?:,[A-Za-z0-9][A-Za-z0-9._-]*)*$/.test(scripts)) {
    throw new Error("La lista de scripts NSE no es válida.");
  }

  const rawOptions = Array.isArray(value.options)
    ? value.options.filter((option): option is string => typeof option === "string")
    : [];
  const options = rawOptions.length
    ? resolveConflicts(rawOptions.filter(allowedToken))
    : [...(profile === "custom" ? [] : nmapProfiles[profile])];

  const command = typeof value.command === "string" && value.command.length <= 1000
    && !dangerous.test(value.command) ? value.command.trim() : "";
  if (typeof value.command === "string" && value.command.length > 1000) {
    throw new Error("El comando personalizado es demasiado largo.");
  }

  return {
    profile,
    ports,
    timing,
    timeoutMs,
    hostTimeoutMs,
    options,
    scripts,
    command,
  };
}

function tokenizeCommand(command: string): string[] {
  const tokens: string[] = [];
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(command)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  return tokens;
}

/** Acepta un comando personalizado, pero solo con la misma allowlist del formulario. */
function argsFromCommand(command: string, target: string): string[] {
  const tokens = tokenizeCommand(command);
  const start = tokens[0] === "sudo" ? (tokens[2] === "nmap" ? 3 : -1) : (tokens[0] === "nmap" ? 1 : -1);
  if (start < 0) throw new Error("El comando debe empezar por nmap.");

  const blocked = ["-o", "-oN", "-oG", "--script", "--exclude", "-iL", "--datadir", "--servicedb", "--versiondb", "--resume", "--stylesheet"];
  const flags: string[] = [];
  for (let index = start; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === target) continue;
    if (token === "-oX") {
      if (tokens[index + 1] === "-") index += 1;
      continue;
    }
    if (blocked.some((prefix) => token === prefix || token.startsWith(`${prefix}=`))) {
      throw new Error(`La opción ${token} no está permitida en el comando personalizado.`);
    }
    if (!allowedToken(token) && !timings.has(token)) {
      throw new Error(`La opción ${token} no está permitida.`);
    }
    flags.push(token);
  }
  return [...resolveConflicts(flags), "-oX", "-", target];
}

/** Devuelve los argumentos de nmap (sin el propio binario), siempre con -oX -. */
export function buildNmapArgs(options: NmapOptions, target: string): string[] {
  if (options.command) {
    const timeout = options.hostTimeoutMs
      ? ["--host-timeout", `${options.hostTimeoutMs}ms`] : [];
    return [...timeout, ...argsFromCommand(options.command, target)];
  }

  let flags = [...options.options];
  if (options.profile !== "custom" && flags.length === 0) {
    flags = [...nmapProfiles[options.profile]];
  }
  if (options.scripts) flags.push(`--script=${options.scripts}`);
  flags.push(options.timing);
  if (options.ports) flags = flags.filter((flag) => flag !== "-p-");
  flags = resolveConflicts(flags);

  const args: string[] = [];
  if (options.hostTimeoutMs) args.push("--host-timeout", `${options.hostTimeoutMs}ms`);
  if (options.ports) args.push("-p", options.ports);
  return [...args, ...flags, "-oX", "-", target];
}

/** Texto legible del comando para el informe y la vista previa. */
export function nmapCommandLine(options: NmapOptions, target: string): string {
  return `nmap ${buildNmapArgs(options, target).join(" ")}`;
}

function decodeXml(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function attr(tag: string, name: string): string {
  const match = tag.match(new RegExp(`${name}="([^"]*)"`));
  return match ? decodeXml(match[1]) : "";
}

/** Devuelve el bloque completo (con etiqueta de apertura) para leer sus atributos. */
function blocks(xml: string, name: string): string[] {
  const result: string[] = [];
  const pattern = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "g");
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null) result.push(match[0]);
  return result;
}

function selfClosing(xml: string, name: string): string[] {
  const result: string[] = [];
  const pattern = new RegExp(`<${name}\\b([^>]*)/>`, "g");
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null) result.push(`<${name}${match[1]}>`);
  return result;
}

/** Nmap mezcla etiquetas autocerradas y pareadas para las mismas entidades. */
function entries(xml: string, name: string): string[] {
  return [...selfClosing(xml, name), ...blocks(xml, name)];
}

function scriptOutput(raw: string): string {
  const rows: string[] = [];
  const pair = /<elem\b([^>]*)>([\s\S]*?)<\/elem>/g;
  let match: RegExpExecArray | null;
  while ((match = pair.exec(raw)) !== null) {
    rows.push(`${attr(match[1], "key")}: ${decodeXml(match[2]).trim()}`);
  }
  if (rows.length) return rows.join("\n");
  return decodeXml(raw.replace(/<[^>]+>/g, "\n")).split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
}

function scripts(xml: string): NmapScript[] {
  const result: NmapScript[] = [];
  for (const body of blocks(xml, "script")) {
    const open = body.match(/^[\s\S]*?<script\b([^>]*)>/);
    if (open) result.push({ id: attr(open[1], "id"), output: scriptOutput(body) });
  }
  const pattern = /<script\b([^>]*)\/>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null) {
    result.push({ id: attr(match[1], "id"), output: decodeXml(attr(match[1], "output")) });
  }
  return result;
}

function parsePort(block: string): NmapPort {
  const open = block.match(/^<port\b([^>]*)>/);
  const tag = open ? open[1] : "";
  const serviceTag = block.match(/<service\b([^>]*)\/?>/);
  const service = serviceTag ? serviceTag[1] : "";
  const stateTag = block.match(/<state\b([^>]*)\/?>/);
  const state = stateTag ? stateTag[1] : "";
  return {
    protocol: attr(tag, "protocol"),
    portId: attr(tag, "portid"),
    state: attr(state, "state"),
    reason: attr(state, "reason"),
    service: attr(service, "name"),
    product: attr(service, "product"),
    version: attr(service, "version"),
    scripts: scripts(block),
  };
}

function parseHost(block: string, index: number): NmapHost {
  const open = block.match(/^<host\b([^>]*)>/);
  const tag = open ? open[1] : "";
  const addresses = entries(block, "address")
    .map((item) => ({ addr: attr(item, "addr"), type: attr(item, "addrtype"), vendor: attr(item, "vendor") }));
  const hostnames = entries(block, "hostname")
    .map((item) => ({ name: attr(item, "name"), type: attr(item, "type") }));
  const osBlock = blocks(block, "os").join("\n");
  const os = [...entries(osBlock, "osmatch"), ...entries(osBlock, "osclass")]
    .map((item) => ({ name: attr(item, "name"), accuracy: attr(item, "accuracy") }))
    .filter((item) => item.name);
  const osClasses = entries(osBlock, "osclass")
    .map((item) => ({
      vendor: attr(item, "vendor"), family: attr(item, "family"), gen: attr(item, "gen"),
      type: attr(item, "type"), accuracy: attr(item, "accuracy"),
      cpe: entries(item, "cpe").map((cpe) => attr(cpe, "text")),
    }));
  const extraPorts = entries(block, "extraports")
    .map((item) => ({
      state: attr(item, "state"), count: attr(item, "count"),
      reasons: selfClosing(item, "extrareasons").map((reason) => ({
        reason: attr(reason, "reason"), count: attr(reason, "count"),
      })),
    }));
  const traces = blocks(block, "trace").map((body) => ({
    port: (body.match(/<trace\b[^>]*port="([^"]*)"/) ?? [])[1] ?? "",
    proto: (body.match(/<trace\b[^>]*proto="([^"]*)"/) ?? [])[1] ?? "",
    hops: selfClosing(body, "hop").map((hop) => ({
      ttl: attr(hop, "ttl"), rtt: attr(hop, "rtt"), host: attr(hop, "host"), ip: attr(hop, "ipaddr"),
    })),
  }));

  return {
    key: addresses[0]?.addr || hostnames[0]?.name || `host-${index + 1}`,
    state: (block.match(/<status\b[^>]*state="([^"]*)"/) ?? [])[1] ?? "",
    reason: (block.match(/<status\b[^>]*reason="([^"]*)"/) ?? [])[1] ?? "",
    addresses,
    hostnames,
    ports: blocks(block, "port").map(parsePort),
    extraPorts,
    os,
    osClasses,
    scripts: scripts(block.match(/<hostscript\b[^>]*>([\s\S]*?)<\/hostscript>/)?.[1] ?? ""),
    traces,
    uptime: (block.match(/<uptime\b[^>]*seconds="([^"]*)"/) ?? [])[1] ?? "",
    distance: (block.match(/<distance\b[^>]*value="([^"]*)"/) ?? [])[1] ?? "",
  };
}

export type NmapScanData = {
  command: string;
  args: string;
  start: string;
  elapsed: string;
  summary: string;
  hostsUp: string;
  hostsDown: string;
  hostsTotal: string;
  warnings: string[];
  hosts: NmapHost[];
};

/** Parsea el XML de Nmap. Tolera XML cortado por timeout/cancelación. */
export function parseNmapXml(xml: string, command: string): NmapScanData {
  const warnings: string[] = [];
  if (!xml.includes("<nmaprun")) throw new Error("Nmap no devolvió XML.");
  if (!xml.includes("</nmaprun>")) warnings.push("XML incompleto: se muestran solo los hosts terminados.");

  const nmaprun = xml.match(/<nmaprun\b([^>]*)>/);
  const runstats = blocks(xml, "runstats").join("\n");
  const hostsBlock = runstats.match(/<hosts\b([^>]*)\/?>/);
  const finished = runstats.match(/<finished\b([^>]*)\/?>/);

  return {
    command,
    args: attr(nmaprun?.[1] ?? "", "args"),
    start: attr(nmaprun?.[1] ?? "", "startstr"),
    elapsed: attr(finished?.[1] ?? "", "elapsed"),
    summary: decodeXml(attr(finished?.[1] ?? "", "summary")),
    hostsUp: attr(hostsBlock?.[1] ?? "", "up"),
    hostsDown: attr(hostsBlock?.[1] ?? "", "down"),
    hostsTotal: attr(hostsBlock?.[1] ?? "", "total"),
    warnings,
    hosts: blocks(xml, "host").map(parseHost),
  };
}
