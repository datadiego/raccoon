import type { ResultType } from "./classify";
import { getHostsByGroup, getResolvers, getResultsByGroupType, getSubdomains } from "./db";
import {
  buildNmapArgs,
  nmapCommandLine,
  parseNmapOptions,
  parseNmapXml,
} from "./nmap";

const home = Bun.env.HOME ?? "";
const wordlistPath = `${import.meta.dir}/../../wordlist.txt`;
const reconFtwDir = `${home}/reconftw`;
const screenshotsDir = `${import.meta.dir}/../../data/screenshots`;

/** Directorios donde nuestras recetas instalan herramientas, además del PATH del sistema. */
function toolBinDirs(): string[] {
  return [
    Bun.env.GOBIN,
    Bun.env.GOPATH ? `${Bun.env.GOPATH}/bin` : "",
    `${home}/go/bin`,
    `${home}/.local/bin`,
  ].filter((dir): dir is string => Boolean(dir));
}

function toolPath(): string {
  return [...toolBinDirs(), Bun.env.PATH ?? ""].filter(Boolean).join(":");
}

function isExecutable(path: string): boolean {
  return Bun.spawnSync({
    cmd: ["test", "-x", path],
    stdout: "ignore",
    stderr: "ignore",
  }).exitCode === 0;
}

/** Ruta del script de ReconFTW; se comprueba como archivo, no como binario del PATH. */
export function reconFtwScriptPath(): string {
  return `${reconFtwDir}/reconftw.sh`;
}

export class ScanError extends Error {}

export function parseTarget(input: unknown): string {
  if (typeof input !== "string" || input.trim() === "") {
    throw new ScanError("Introduce el dominio objetivo.");
  }

  const target = input.trim();
  if (/[\n\r\0]/.test(target) || target.startsWith("-")) {
    throw new ScanError("El objetivo no es válido.");
  }

  // URLs completas: algunos módulos (burningbase, gowitness, etc.) aceptan
  // https://host/path?query. Se normaliza el hostname y se conserva la ruta.
  if (/^https?:\/\//i.test(target)) {
    if (target.length > 2048) throw new ScanError("El objetivo no es válido.");
    let url: URL;
    try {
      url = new URL(target);
    } catch {
      throw new ScanError("El objetivo no es válido.");
    }
    if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname) {
      throw new ScanError("El objetivo no es válido.");
    }
    return url.toString();
  }

  const normalized = target.toLowerCase();
  // Igual que nmap-atlas: admite hosts, IP, CIDR y rangos.
  if (
    normalized.length > 500 ||
    !/^[a-z0-9._:/,\[\]\-\s]+$/.test(normalized) ||
    /[;|&$`><(){}!]/.test(normalized)
  ) {
    throw new ScanError("El objetivo no es válido.");
  }

  return normalized;
}

/**
 * Admite varios objetivos separados por comas. Cada uno se valida como un
 * objetivo individual y se devuelve sin repetir, conservando el orden.
 */
export function parseTargets(input: unknown): string[] {
  if (typeof input !== "string" || input.trim() === "") {
    throw new ScanError("Introduce al menos un dominio objetivo.");
  }

  const targets = input
    .split(",")
    .map((target) => target.trim())
    .filter(Boolean)
    .map(parseTarget);

  if (targets.length === 0) {
    throw new ScanError("Introduce al menos un dominio objetivo.");
  }

  return [...new Set(targets)];
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Un CIDR debe conservar la máscara; un host con path sí puede perderla. */
function isCidr(value: string): boolean {
  return /^(?:\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value)
    || /^[0-9a-f:]+\/\d{1,3}$/i.test(value);
}

/** Hostname del objetivo; si es una URL completa extrae el host. */
function targetHost(target: string): string {
  if (/^https?:\/\//i.test(target)) {
    try {
      return new URL(target).hostname.toLowerCase();
    } catch {
      return target;
    }
  }
  if (isCidr(target)) return target.toLowerCase();
  return target.replace(/\/.*$/, "").toLowerCase();
}

/** URL del objetivo; si solo es un host/dominio le antepone https://. */
function targetUrl(target: string): string {
  if (/^https?:\/\//i.test(target)) return target;
  return `https://${targetHost(target)}`;
}

/** Módulos que crawlean o consultan una URL completa, con su path y query. */
const urlTargetModules = new Set(["analyticsrelationships", "katana"]);

/** Módulos que conservan el target tal cual porque ya lo normalizan por dentro. */
const rawTargetModules = new Set(["burningbase", "gowitness", "alterx"]);

/**
 * Adapta el objetivo al formato que espera cada módulo. La mayoría de las
 * herramientas (DNS, WHOIS, nmap, ReconFTW…) solo aceptan un hostname, así que
 * se les quita el esquema y el path; los crawlers reciben la URL completa.
 */
export function moduleTarget(module: string, target: string): string {
  if (rawTargetModules.has(module)) return target;
  if (urlTargetModules.has(module)) return targetUrl(target);
  return targetHost(target);
}

/** Resume la salida de un comando fallido para mostrarla en el informe. */
function meaningful(text: string): string {
  const lines = text.replace(/\u001b\[[0-9;]*m/g, "")
    .split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const errors = lines.filter((line) => /^\[[X!]\]/.test(line));
  return (errors.length ? errors : lines).join(" · ");
}

type CommandResult = { stdout: string; stderr: string; exitCode: number };

async function capture(
  cmd: string[],
  label: string,
  input?: string,
  env?: Record<string, string>,
  cwd?: string
): Promise<CommandResult> {
  let process;
  try {
    process = Bun.spawn({
      cmd,
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ...Bun.env,
        PATH: toolPath(),
        ...(env ?? {}),
      },
      ...(cwd ? { cwd } : {}),
    });
  } catch {
    throw new Error(`No se encontró el binario ${cmd[0]} (${label}).`);
  }

  if (input !== undefined) process.stdin.write(input);
  process.stdin.end();

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);

  return { stdout, stderr, exitCode };
}

async function execute(
  cmd: string[],
  label: string,
  input?: string,
  env?: Record<string, string>,
  cwd?: string
): Promise<string> {
  const { stdout, stderr, exitCode } = await capture(cmd, label, input, env, cwd);
  if (exitCode !== 0) {
    // Muchas herramientas escriben la causa real en stdout y solo ruido en stderr.
    const detail = [meaningful(stdout), meaningful(stderr)].filter(Boolean).join(" · ") || "sin detalles";
    if (/could not find massdns binary/i.test(detail)) {
      throw new Error("Falta el binario massdns, requerido por shuffledns.");
    }
    throw new Error(`${label} falló (código ${exitCode}): ${detail}`);
  }

  return stdout;
}

/**
 * whois puede terminar con código distinto de 0 tras cerrar la conexión
 * (`fgets: Conexión reinicializada por la máquina remota`) aunque stdout
 * ya contenga el registro. En ese caso se usa la salida válida.
 */
async function whoisOutput(cmd: string[]): Promise<string> {
  const { stdout, stderr, exitCode } = await capture(cmd, "whois");
  if (exitCode !== 0 && !stdout.trim()) {
    const detail = [meaningful(stdout), meaningful(stderr)].filter(Boolean).join(" · ") || "sin detalles";
    throw new Error(`whois falló (código ${exitCode}): ${detail}`);
  }
  return stdout;
}

/**
 * Nmap necesita conservar el XML aunque el proceso termine con error o por timeout:
 * el parser muestra los hosts terminados y avisa de que el XML está incompleto.
 */
async function runNmapProcess(
  args: string[],
  timeoutMs: number | ""
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  let process;
  try {
    process = Bun.spawn({
      cmd: ["nmap", ...args],
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...Bun.env, PATH: toolPath() },
    });
  } catch {
    throw new Error("No se encontró el binario nmap.");
  }

  const timer = timeoutMs
    ? setTimeout(() => {
        try { process.kill(); } catch { /* ya terminó */ }
      }, timeoutMs)
    : null;

  try {
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(process.stdout).text(),
      new Response(process.stderr).text(),
      process.exited,
    ]);
    return { stdout, stderr, exitCode };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Ejecuta Nmap y guarda el informe como líneas JSON (summary, host y raw). */
export async function runNmap(
  target: string,
  _groupId?: string,
  rawOptions?: unknown
): Promise<string[]> {
  const options = parseNmapOptions(rawOptions);
  const tempDir = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-nmap-${crypto.randomUUID()}`;
  const normalPath = `${tempDir}/nmap.nmap`;
  Bun.spawnSync({ cmd: ["mkdir", "-p", tempDir], stdout: "ignore", stderr: "ignore" });

  try {
    const args = buildNmapArgs(options, target);
    // -oN se escribe en un temporal; la vista previa del formulario no lo muestra.
    args.splice(args.lastIndexOf(target), 0, "-oN", normalPath);

    const command = nmapCommandLine(options, target);
    const { stdout, stderr, exitCode } = await runNmapProcess(args, options.timeoutMs);
    if (!stdout.includes("<nmaprun")) {
      const detail = (stderr.trim() || stdout.trim() || "sin detalles")
        .split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" · ");
      throw new Error(`nmap falló (código ${exitCode}): ${detail}`);
    }

    const data = parseNmapXml(stdout, command);
    if (exitCode !== 0) {
      const detail = stderr.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" · ");
      data.warnings.push(
        `nmap terminó con el código ${exitCode}${detail ? ": " + detail : ""}.`
      );
    }

    const normal = await Bun.file(normalPath).exists() ? await Bun.file(normalPath).text() : "";
    const lines = [
      JSON.stringify({ kind: "summary", ...data }),
      ...data.hosts.map((host) => JSON.stringify({ kind: "host", host })),
      JSON.stringify({ kind: "raw", text: normal }),
    ];
    await saveOutput("nmap", lines);
    return lines;
  } finally {
    Bun.spawnSync({ cmd: ["rm", "-rf", tempDir], stdout: "ignore", stderr: "ignore" });
  }
}

async function saveOutput(module: string, results: string[]): Promise<void> {
  const outputPath = `${import.meta.dir}/../../data/${module}-output.txt`;
  await Bun.write(outputPath, results.length ? results.join("\n") + "\n" : "");
}

async function readLines(path: string): Promise<string[]> {
  const file = Bun.file(path);
  if (!(await file.exists())) return [];
  return (await file.text())
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
    .filter(Boolean);
}

/** Ejecuta shuffledns en modo bruteforce con los resolvers validados. */
export async function runShuffleDns(target: string): Promise<string[]> {
  const resolvers = getResolvers();
  if (resolvers.length === 0) {
    throw new ScanError(
      "No hay resolvers validados. Ve a la pestaña Resolvers y valida una lista."
    );
  }

  const resolversPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-scan-${crypto.randomUUID()}.txt`;

  try {
    await Bun.write(
      resolversPath,
      resolvers.map((resolver) => resolver.address).join("\n") + "\n"
    );

    const stdout = await execute(
      [
        "shuffledns",
        "-mode",
        "bruteforce",
        "-d",
        target,
        "-w",
        wordlistPath,
        "-r",
        resolversPath,
        "-silent",
      ],
      "shuffledns"
    );

    // Equivalente a redirigir la salida a output.txt.
    const results = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    await saveOutput("shuffledns", results);

    return results;
  } finally {
    Bun.spawnSync({ cmd: ["rm", "-f", resolversPath], stdout: "ignore", stderr: "ignore" });
  }
}

/** Descubre subdominios de forma pasiva con subfinder. */
export async function runSubfinder(target: string): Promise<string[]> {
  const stdout = await execute(
    ["subfinder", "-d", target, "-silent"],
    "subfinder"
  );
  const results = [...new Set(
    stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  )];
  await saveOutput("subfinder", results);
  return results;
}

/** Descubre subdominios pasivos con assetfinder. */
export async function runAssetfinder(target: string): Promise<string[]> {
  const stdout = await execute(
    ["assetfinder", "--subs-only", target],
    "assetfinder"
  );
  const results = [...new Set(
    stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  )];
  await saveOutput("assetfinder", results);
  return results;
}

/** Enumera subdominios OSINT con Sublist3r, sin activar su fuerza bruta. */
export async function runSublist3r(target: string): Promise<string[]> {
  const stdout = await execute(
    ["sublist3r", "-d", target, "-n"],
    "sublist3r"
  );
  const results = [...new Set(hostnamesFromOutput(stdout))].filter(
    (hostname) => hostname !== target
  );
  await saveOutput("sublist3r", results);
  return results;
}

const multiLabelSuffixes = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk",
  "com.au", "net.au", "org.au",
  "co.jp", "com.br", "com.mx", "com.ar", "com.es", "com.cn", "com.tr",
]);

/** Extrae el nombre principal del objetivo, sin `www`, subdominios ni TLD. */
function queryName(target: string): string {
  let host = target.trim().toLowerCase();
  if (/^https?:\/\//i.test(host)) {
    try { host = new URL(host).hostname; } catch { /* usa el valor original */ }
  }
  host = host.split(/[/:?#]/)[0] ?? host;
  const labels = host.replace(/\.$/, "").split(".").filter(Boolean);
  while (labels.length > 1 && labels[0] === "www") labels.shift();

  const suffix = labels.slice(-2).join(".");
  const core = labels.length > 2 && multiLabelSuffixes.has(suffix)
    ? labels.slice(0, -2)
    : labels.slice(0, -1);
  const name = core.at(-1) ?? labels[0] ?? host;
  return /^[0-9]+$/.test(name) ? (labels[0] ?? name) : name;
}

/**
 * Genera solo el enlace de Reverse WHOIS de ViewDNS con el nombre principal
 * del objetivo; la consulta se abre manualmente desde los resultados.
 */
export async function runReverseWhois(target: string): Promise<string[]> {
  const url = `https://viewdns.info/reversewhois/?q=${encodeURIComponent(queryName(target))}`;
  await saveOutput("reversewhois", [url]);
  return [url];
}

/**
 * Genera solo la consulta de RIPE con el nombre principal del objetivo;
 * los resultados se abren manualmente desde el informe.
 */
export async function runRipe(target: string): Promise<string[]> {
  const url = "https://apps.db.ripe.net/db-web-ui/query?bflag=false&dflag=false"
    + `&rflag=true&searchtext=${encodeURIComponent(queryName(target))}&source=RIPE`;
  await saveOutput("ripe", [url]);
  return [url];
}

/**
 * Captura pantallazo completo de todos los hosts hallados en el lanzamiento.
 * Equivale a: gowitness scan file -f hosts.txt --screenshot-fullpage
 */
export async function runGowitness(target: string, groupId?: string): Promise<string[]> {
  const rawTargets = [target, ...(groupId ? getHostsByGroup(groupId) : [])];
  const urls = new Set<string>();
  for (const value of rawTargets) {
    const candidate = value.trim();
    if (!candidate) continue;
    if (/^https?:\/\//i.test(candidate)) {
      try {
        const url = new URL(candidate);
        if (url.protocol === "http:" || url.protocol === "https:") urls.add(url.toString());
      } catch { /* ignora */ }
      continue;
    }
    const host = candidate.toLowerCase().replace(/^\*\./, "");
    if (/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host) && !host.includes("..")) {
      urls.add(`https://${host}`);
    }
  }

  if (urls.size === 0) return [];

  Bun.spawnSync({
    cmd: ["mkdir", "-p", screenshotsDir],
    stdout: "ignore",
    stderr: "ignore",
  });

  const targetsPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-gowitness-${crypto.randomUUID()}.txt`;
  const jsonlPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-gowitness-${crypto.randomUUID()}.jsonl`;

  try {
    await Bun.write(targetsPath, [...urls].join("\n") + "\n");

    await execute(
      [
        "gowitness", "scan", "file", "-f", targetsPath,
        "--no-http", "--port", "0",
        "--screenshot-fullpage",
        "--screenshot-format", "png",
        "--screenshot-path", screenshotsDir,
        "--write-jsonl", "--write-jsonl-file", jsonlPath,
        "--threads", "6", "--timeout", "20", "--delay", "1",
        "--log-scan-errors",
      ],
      "gowitness"
    );

    // Guardamos la URL de origen junto a la ruta (separadas por tabulador) para
    // que el informe pueda mostrarla como título de cada miniatura.
    const entries = new Map<string, string>();
    for (const line of await readLines(jsonlPath)) {
      try {
        const row = JSON.parse(line) as {
          file_name?: string; final_url?: string; url?: string; failed?: boolean;
        };
        const name = row.file_name ?? "";
        if (row.failed || !/^[A-Za-z0-9._-]+$/.test(name) || name.includes("..")) continue;
        const path = `/screenshots/${name}`;
        if (entries.has(path)) continue;

        let source = "";
        try {
          const parsed = new URL(row.final_url || row.url || "");
          if (parsed.protocol === "http:" || parsed.protocol === "https:") source = parsed.href;
        } catch {
          // Sin URL válida: la miniatura se muestra sin título.
        }
        entries.set(path, source);
      } catch {
        // Una línea inválida de JSONL no descarta el resto de capturas.
      }
    }

    const paths = [...entries.keys()];
    await saveOutput("gowitness", paths);
    return paths.map((path) => {
      const source = entries.get(path);
      return source ? `${path}\t${source}` : path;
    });
  } finally {
    Bun.spawnSync({
      cmd: ["rm", "-f", targetsPath, jsonlPath],
      stdout: "ignore",
      stderr: "ignore",
    });
  }
}

/** Busca dominios relacionados a partir del ID de Google Analytics del target. */
export async function runAnalyticsRelationships(target: string): Promise<string[]> {
  const stdout = await execute(
    ["analyticsrelationships", "--url", targetUrl(target), "--chain-mode"],
    "analyticsrelationships"
  );

  const results = stdout
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
    .filter(
      (line) =>
        !line.startsWith("[") &&
        !line.startsWith("[-]") &&
        /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(line)
    );

  await saveOutput("analyticsrelationships", results);
  return results;
}

/** Normaliza tokens de salida de herramientas DNS/WHOIS a nombres de host. */
function hostnamesFromOutput(stdout: string): string[] {
  return stdout
    .replace(/\u001b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .flatMap((line) => line.trim().split(/\s+/))
    .map((token) => token.replace(/^\*+\./, "").replace(/\.$/, "").toLowerCase())
    .filter((token) => token.includes("."))
    .filter((token) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(token))
    .filter((token) => !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(token));
}

/** Consulta los registros CNAME, MX, NS y SOA del target con dig. */
export async function runDig(target: string): Promise<string[]> {
  const outputs = await Promise.all(
    ["CNAME", "MX", "NS", "SOA"].map((record) =>
      execute(["dig", "+short", target, record], "dig")
    )
  );

  const results = [...new Set(hostnamesFromOutput(outputs.join("\n")))];
  await saveOutput("dig", results);
  return results;
}

/** Comprueba que una línea de `dig +short` sea una dirección IPv4 o IPv6 válida. */
function isIpAddress(value: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((part) => Number(part) >= 0 && Number(part) <= 255);
  }
  return /^[0-9a-f:]+$/i.test(value) && value.includes(":");
}

/** Direcciones IP del target según `dig +short`, validadas y deduplicadas. */
async function resolveIps(target: string): Promise<string[]> {
  const stdout = await execute(["dig", "+short", target], "dig");
  return [...new Set(
    stdout
      .split(/\r?\n/)
      .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
      .filter(isIpAddress)
  )];
}

/** Obtiene las direcciones IP del target con `dig +short`. */
export async function runDigIp(target: string): Promise<string[]> {
  const results = await resolveIps(target);
  await saveOutput("digip", results);
  return results;
}

/** Espera varias consultas y conserva las que terminan bien; guarda el primer fallo. */
async function waitAll(
  promises: Promise<string>[]
): Promise<{ outputs: string[]; failure?: unknown }> {
  const settled = await Promise.allSettled(promises);
  const outputs = settled
    .filter((result): result is PromiseFulfilledResult<string> => result.status === "fulfilled")
    .map((result) => result.value);
  const failure = settled.find(
    (result): result is PromiseRejectedResult => result.status === "rejected"
  )?.reason;
  return { outputs, failure };
}

/** Líneas limpias de varias salidas de whois. */
function whoisLines(outputs: string[]): string[] {
  return outputs
    .flatMap((output) => output.split(/\r?\n/))
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
    .filter(Boolean);
}

/** Extrae los ASN únicos que aparecen en la salida de whois. */
function asnValues(outputs: string[]): string[] {
  return [...new Set(
    whoisLines(outputs)
      .flatMap((line) => line.match(/\bAS\d+\b/gi) ?? [])
      .map((value) => value.toUpperCase())
  )];
}

/** Extrae y valida los rangos IPv4 en formato CIDR de la salida de whois. */
function ipv4Ranges(outputs: string[]): string[] {
  const matches = outputs.join("\n").match(/\b(?:\d{1,3}\.){3}\d{1,3}\/\d{1,2}\b/g) ?? [];
  return matches.filter((cidr) => {
    const [ip, prefix] = cidr.split("/");
    return isIpAddress(ip) && Number(prefix) >= 0 && Number(prefix) <= 32;
  });
}

/** Extrae el ASN de las IPs del target consultando `whois <ip>` para cada una. */
export async function runAsn(target: string): Promise<string[]> {
  const ips = await resolveIps(target);
  if (!ips.length) {
    await saveOutput("asn", []);
    return [];
  }

  const whois = await waitAll(ips.map((ip) => whoisOutput(["whois", ip])));
  if (!whois.outputs.length && whois.failure) throw whois.failure;

  const results = asnValues(whois.outputs);

  await saveOutput("asn", results);
  return results;
}

/** IPs del target y sus ASN; reutiliza los ASN del grupo si ya se ejecutaron. */
async function targetAsns(
  target: string,
  groupId?: string
): Promise<{ ips: string[]; asns: string[] }> {
  const ips = await resolveIps(target);
  if (!ips.length) return { ips, asns: [] };

  let asns = groupId ? asnValues(getResultsByGroupType(groupId, "asn")) : [];
  if (!asns.length) {
    const whois = await waitAll(ips.map((ip) => whoisOutput(["whois", ip])));
    if (!whois.outputs.length && whois.failure) throw whois.failure;
    asns = asnValues(whois.outputs);
  }
  return { ips, asns };
}

/** Rangos IPv4 que RADB registra para el origen de cada ASN del target. */
export async function runRadbRanges(target: string, groupId?: string): Promise<string[]> {
  const { ips, asns } = await targetAsns(target, groupId);
  if (!ips.length || !asns.length) {
    await saveOutput("radb", []);
    return [];
  }

  const radb = await waitAll(asns.map((asn) =>
    whoisOutput(["whois", "-h", "whois.radb.net", "--", `-i origin ${asn}`])
  ));

  const results = [...new Set(ipv4Ranges(radb.outputs))];
  if (!results.length && radb.failure) throw radb.failure;

  await saveOutput("radb", results);
  return results;
}

/** Rangos IPv4 que devuelve `whois -b` para cada IP del target. */
export async function runIpRanges(target: string): Promise<string[]> {
  const ips = await resolveIps(target);
  if (!ips.length) {
    await saveOutput("ipranges", []);
    return [];
  }

  const whois = await waitAll(ips.map((ip) => whoisOutput(["whois", "-b", ip])));
  const results = [...new Set(ipv4Ranges(whois.outputs))];
  if (!results.length && whois.failure) throw whois.failure;

  await saveOutput("ipranges", results);
  return results;
}

/** Campos del registro whois que merece la pena mostrar en el informe. */
const whoisFieldNames = new Set([
  "domain",
  "domain name",
  "domain status",
  "nombre de dominio",
  "estado del dominio",
  "registry domain id",
  "registrar",
  "agent",
  "agente registrador",
  "registrar iana id",
  "id iana del registrador",
  "registrar url",
  "url del registrador",
  "registrar whois server",
  "servidor whois del registrador",
  "registrar registration expiration date",
  "registrar abuse contact email",
  "registrar abuse contact phone",
  "correo de contacto de abuso del registrador",
  "teléfono de contacto de abuso del registrador",
  "whois server",
  "referral server",
  "reseller",
  "updated date",
  "updated",
  "updated on",
  "fecha de actualización",
  "creation date",
  "created date",
  "created",
  "created on",
  "fecha de creación",
  "registry expiry date",
  "registry expiration date",
  "expiry date",
  "expiration date",
  "expires on",
  "fecha de expiración",
  "fecha de caducidad",
  "paid-till",
  "free-date",
  "last-update",
  "last-modified",
  "last update of whois database",
  "dnssec",
  "ds-rdata",
  "name server",
  "nameserver",
  "name servers",
  "nameservers",
  "nserver",
  "servidor dns",
  "servidores dns",
  "registrant organization",
  "registrant organisation",
  "registrant country",
  "registrant state/province",
  "registrant email",
  "titular",
  "contacto administrativo",
  "contacto técnico",
  "admin email",
  "tech email",
  "abuse contact email",
  "abuse contact phone",
  "url of the icann whois inaccuracy complaint form",
  "inetnum",
  "inet6num",
  "netrange",
  "cidr",
  "netname",
  "nettype",
  "orgname",
  "org-name",
  "org-type",
  "organisation",
  "organization",
  "descr",
  "country",
  "address",
  "city",
  "stateprov",
  "postal-code",
  "admin-c",
  "tech-c",
  "abuse-c",
  "abuse-mailbox",
  "mnt-by",
  "mnt-routes",
  "mnt-domains",
  "mnt-lower",
  "notify",
  "changed",
  "status",
  "route",
  "origin",
  "aut-num",
  "as-name",
  "source",
  "nic-hdl",
  "person",
  "role",
  "e-mail",
  "phone",
  "fax-no",
  "refer",
]);

/** Extrae del registro whois los campos legibles (etiqueta: valor). */
function whoisRecordValues(stdout: string): string[] {
  const values: string[] = [];
  const seen = new Set<string>();
  for (const rawLine of stdout.replace(/\u001b\[[0-9;]*m/g, "").split(/\r?\n/)) {
    // Las fechas de actualización de la base llegan como «>>> ... <<<».
    const line = rawLine.trim().replace(/^>+\s*/, "").replace(/\s*<+$/, "");
    // En whois de RIR/IRR los comentarios empiezan por % o #.
    if (!line || line.startsWith("%") || line.startsWith("#")) continue;
    const match = line.match(/^([A-Za-z][A-Za-z0-9 ._/()-]{0,60}?)\s*:\s*(.+)$/);
    if (!match) continue;
    const label = match[1].trim().replace(/\s+/g, " ");
    if (!whoisFieldNames.has(label.toLowerCase())) continue;
    const value = match[2].trim().replace(/\s+/g, " ");
    const entry = `${label}: ${value}`;
    if (seen.has(entry)) continue;
    seen.add(entry);
    values.push(entry);
  }
  return values;
}

/** Lee los servidores de nombres, el WHOIS de referencia y el registro del target. */
export async function runWhois(target: string): Promise<ModuleOutput> {
  const stdout = await whoisOutput(["whois", target]);
  const values = stdout
    .split(/\r?\n/)
    .filter((line) =>
      /^\s*(Name Server|Nameserver|Nserver|Registrar WHOIS Server|Whois Server|ReferralServer)\s*:/i.test(line)
    )
    .map((line) => line.replace(/^[^:]+:\s*/, "").trim())
    .flatMap((value) => value.split(/\s+/))
    .map((value) =>
      value.replace(/^(?:r?whois):\/\//i, "").replace(/:\d+$/, "").replace(/:$/, "")
    );

  const results = [...new Set(hostnamesFromOutput(values.join("\n")))];
  const record = whoisRecordValues(stdout);
  await saveOutput("whois", [...results, ...(record.length ? ["", ...record] : [])]);
  return { results, extra: { whois: record } };
}

/** Extrae dominios de los certificados TLS del target con cero. */
export async function runCero(target: string): Promise<string[]> {
  const stdout = await execute(["cero", "-d", target], "cero");

  const results = stdout
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim().toLowerCase())
    .filter((line) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(line));

  await saveOutput("cero", results);
  return results;
}

/** Crawlea el target con katana y devuelve dominios relacionados y URLs del crawl. */
export async function runKatana(target: string): Promise<string[]> {
  const rawPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-katana-${crypto.randomUUID()}.txt`;

  try {
    // Equivale a: echo <target> | katana -silent -jc -o katanaoutput.txt -kf robotstxt,sitemapxml
    // Katana no acepta la lista separada por comas: repite -kf por cada archivo conocido.
    await execute(
      ["katana", "-silent", "-jc", "-o", rawPath, "-kf", "robotstxt", "-kf", "sitemapxml"],
      "katana",
      `${target}\n`
    );

    // Equivale a: cat katanaoutput.txt | unfurl --unique domains
    const rawFile = Bun.file(rawPath);
    const crawlOutput = (await rawFile.exists()) ? await rawFile.text() : "";
    const stdout = await execute(["unfurl", "--unique", "domains"], "unfurl", crawlOutput);

    const domains = stdout
      .split(/\r?\n/)
      .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim().toLowerCase())
      .filter((line) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(line));

    // Conserva la URL tal cual la imprime katana (query y fragmentos incluidos).
    const urls = crawlOutput
      .split(/\r?\n/)
      .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
      .filter((line) => /^https?:\/\//i.test(line))
      .filter((line) => {
        try {
          const url = new URL(line);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      });

    const uniqueDomains = [...new Set(domains)];
    const uniqueUrls = [...new Set(urls)];
    await saveOutput("katana", uniqueDomains);
    await saveOutput("katana-urls", uniqueUrls);
    return [...uniqueDomains, ...uniqueUrls];
  } finally {
    Bun.spawnSync({ cmd: ["rm", "-f", rawPath], stdout: "ignore", stderr: "ignore" });
  }
}

/** Consulta las URLs históricas del target en gau y las devuelve deduplicadas. */
export async function runGau(target: string): Promise<string[]> {
  const outputPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-gau-${crypto.randomUUID()}.txt`;

  try {
    // Equivale a: gau --threads 5 target.com --o gauoutput.txt
    await execute(["gau", "--threads", "5", target, "--o", outputPath], "gau");

    const outputFile = Bun.file(outputPath);
    const rawOutput = (await outputFile.exists()) ? await outputFile.text() : "";
    const urls = rawOutput
      .split(/\r?\n/)
      .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
      .filter((line) => /^https?:\/\//i.test(line))
      .filter((line) => {
        try {
          const url = new URL(line);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      });

    const unique = [...new Set(urls)];
    await saveOutput("gau", unique);
    return unique;
  } finally {
    Bun.spawnSync({ cmd: ["rm", "-f", outputPath], stdout: "ignore", stderr: "ignore" });
  }
}

export type ReconFtwMode = "subdomains" | "passive" | "web" | "full";

const reconFtwModeArgs: Record<ReconFtwMode, string> = {
  subdomains: "-s",
  passive: "-p",
  web: "-w",
  full: "-r",
};

/**
 * Ejecuta un modo de ReconFTW y recoge sus subdominios y URLs.
 * Equivale a: cd ~/reconftw && ./reconftw.sh -d target.com -<modo>
 *
 * El modo completo (`-r`) tarda horas en OSINT/nuclei/fuzzing antes de
 * escribir `subdomains.txt`, así que desde la app casi siempre se interrumpe
 * sin resultados. Además se leen los ficheros intermedios y la salida para
 * conservar los hallazgos aunque el proceso se corte antes de terminar.
 */
export async function runReconFtw(
  target: string,
  mode: ReconFtwMode = "subdomains"
): Promise<string[]> {
  const script = reconFtwScriptPath();
  if (!(await Bun.file(script).exists())) {
    throw new Error(
      "No se encontró ReconFTW. Clona el repositorio en ~/reconftw y ejecuta ./install.sh."
    );
  }

  const { stdout, stderr, exitCode } = await capture(
    [script, "-d", target, reconFtwModeArgs[mode]],
    `reconftw-${mode}`,
    undefined,
    undefined,
    reconFtwDir
  );

  const root = `${reconFtwDir}/Recon/${target}`;
  const subdomainFiles = [
    `${root}/subdomains/subdomains.txt`,
    `${root}/.tmp/subdomains_tmp.txt`,
    `${root}/.tmp/passive_subs.txt`,
    `${root}/.tmp/subfinder_psub.txt`,
    `${root}/.tmp/crtsh_subs.txt`,
  ];
  let rawSubdomains: string[] = [];
  for (const path of subdomainFiles) {
    rawSubdomains.push(...await readLines(path));
  }

  const stdoutLines = stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of stdoutLines) {
    if (/^https?:\/\//i.test(line)) continue;
    const candidate = line.toLowerCase().replace(/^\*\./, "");
    if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(candidate)) continue;
    if (candidate === target || candidate.endsWith("." + target)) rawSubdomains.push(candidate);
  }

  const subdomains = [...new Set(rawSubdomains)]
    .map((line) => line.toLowerCase().replace(/^\*\./, ""))
    .filter((line) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(line));

  const rawUrls = [
    ...(await readLines(`${root}/webs/webs_all.txt`)),
    ...(await readLines(`${root}/webs/url_extract.txt`)),
    ...stdoutLines.filter((line) => /^https?:\/\//i.test(line)),
  ];
  const urls = [...new Set(rawUrls)].filter((line) => {
    try {
      const url = new URL(line);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  });

  const results = [...new Set([...subdomains, ...urls])];
  await saveOutput("reconftw", results);

  if (exitCode !== 0) {
    if (results.length === 0) {
      const detail = [meaningful(stdout), meaningful(stderr)].filter(Boolean).join(" · ") || "sin detalles";
      throw new Error(`reconftw (${mode}) se interrumpió (código ${exitCode}) sin resultados: ${detail}`);
    }
    // Hubo hallazgos antes de la interrupción: se entregan igual y no se pierde el trabajo.
    return results;
  }

  return results;
}

const MAX_ALTERX_PASSES = 5;
const ALTERX_LIMIT = 1000;

/** Una pasada de la tubería cat subdominios.txt | alterx | dnsx. */
async function alterxPass(
  seeds: string[],
  inputPath: string,
  resolversPath?: string
): Promise<string[]> {
  await Bun.write(inputPath, seeds.join("\n") + "\n");

  const permutations = await execute(
    ["alterx", "-limit", String(ALTERX_LIMIT)],
    "alterx",
    await Bun.file(inputPath).text()
  );
  const stdout = await execute(
    resolversPath ? ["dnsx", "-r", resolversPath] : ["dnsx"],
    "dnsx",
    permutations
  );

  return stdout
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim().toLowerCase())
    .filter((line) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(line));
}

/**
 * Genera permutaciones de los subdominios guardados y repite el proceso usando cada
 * hallazgo nuevo como semilla, hasta que una pasada no aporta subdominios inéditos.
 */
export async function runAlterx(target: string): Promise<string[]> {
  const seeds = new Set(getSubdomains(target));
  const host = targetHost(target);
  if (host !== target) {
    for (const value of getSubdomains(host)) seeds.add(value);
  }
  const subdomains = [...seeds];
  if (subdomains.length === 0) {
    throw new ScanError(
      "No hay subdominios guardados para este objetivo. Ejecuta primero shuffledns."
    );
  }

  const known = new Set(subdomains);
  const discovered = new Set<string>();
  const tempDir = Bun.env.TMPDIR ?? "/tmp";
  const id = crypto.randomUUID();
  const inputPath = `${tempDir}/raccoon-subdominios-${id}.txt`;
  const resolverAddresses = getResolvers().map((resolver) => resolver.address);
  const resolversPath = resolverAddresses.length
    ? `${tempDir}/raccoon-resolvers-${id}.txt`
    : undefined;

  try {
    if (resolversPath) {
      await Bun.write(resolversPath, resolverAddresses.join("\n") + "\n");
    }

    for (let pass = 0; pass < MAX_ALTERX_PASSES; pass++) {
      const results = await alterxPass([...known], inputPath, resolversPath);
      let foundNew = false;

      for (const value of results) {
        discovered.add(value);
        if (!known.has(value)) {
          known.add(value);
          foundNew = true;
        }
      }

      if (!foundNew) break;
    }

    const results = [...discovered];
    await saveOutput("alterx", results);
    return results;
  } finally {
    Bun.spawnSync({
      cmd: ["rm", "-f", inputPath, ...(resolversPath ? [resolversPath] : [])],
      stdout: "ignore",
      stderr: "ignore",
    });
  }
}

/**
 * Enumera subdominios en cuatro fuentes de Certificate Transparency con crt.sh y
 * filtra los que responden con httpx (equivalente a: crt.sh -d <target> -q | httpx -silent).
 */
export async function runCrtSh(target: string): Promise<string[]> {
  const subdomains = await execute(["crt.sh", "-d", target, "-q"], "crt.sh");
  if (!subdomains.trim()) {
    await saveOutput("crtsh", []);
    return [];
  }

  const stdout = await execute(["httpx", "-silent"], "httpx", subdomains);
  const results = stdout
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
    .map((line) => {
      try {
        return new URL(line.includes("://") ? line : "http://" + line).hostname;
      } catch {
        return "";
      }
    })
    .map((host) => host.toLowerCase())
    .filter((host) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host));

  const unique = [...new Set(results)];
  await saveOutput("crtsh", unique);
  return unique;
}

/** Obtiene subdominios HTTPS de los logs de Certificate Transparency con ctfr. */
export async function runCtfr(target: string): Promise<string[]> {
  let stdout = "";
  const waits = [0, 2000, 4000];

  for (const [attempt, wait] of waits.entries()) {
    if (wait) await delay(wait);
    try {
      // PYTHONWARNINGS oculta los SyntaxWarning/DeprecationWarning del script antiguo.
      stdout = await execute(["ctfr", "-d", target], "ctfr", undefined, {
        PYTHONWARNINGS: "ignore",
      });
      break;
    } catch (error) {
      const transient = /Information not available/i.test(error.message);
      if (!transient || attempt === waits.length - 1) throw error;
    }
  }

  const results = stdout
    .split(/\r?\n/)
    .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim())
    .flatMap((line) => line.replace(/^\[-\]\s*/, "").split(/\r?\n/))
    .map((host) => host.trim().toLowerCase().replace(/^\*\./, ""))
    .filter((host) => /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host));

  const unique = [...new Set(results)];
  await saveOutput("ctfr", unique);
  return unique;
}

/** Convierte el objetivo en la lista de URLs que acepta burningbase (-U). */
function firebaseUrls(target: string): string[] {
  const urls: string[] = [];
  for (const value of target.split(",")) {
    const candidate = value.trim();
    if (!candidate) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(candidate) ? candidate : "https://" + candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") continue;
      if (!/^[A-Za-z0-9._-]+$/.test(url.hostname)) continue;
      urls.push(url.toString());
      if (urls.length >= 20) break;
    } catch {
      // Un objetivo inválido se descarta; el módulo avisará si no queda ninguno.
    }
  }
  return urls;
}

/** Extrae los hallazgos legibles de la salida de `burningbase -m full-scan`. */
function parseBurningbaseOutput(stdout: string): string[] {
  const clean = stdout.replace(/\u001b\[[0-9;]*m/g, "");
  const findings: string[] = [];
  for (const line of clean.split(/\r?\n/)) {
    const value = line.trim();
    if (/^\[OK\]/.test(value)) {
      findings.push(value.replace(/^\[OK\]\s*/, ""));
      continue;
    }
    if (/^(Anonymous auth|Email auth|Realtime paths|Firestore collections):/.test(value)) {
      findings.push(value);
    }
  }
  for (const key of ["projectId", "authDomain", "storageBucket", "databaseURL"]) {
    const match = clean.match(new RegExp('"' + key + '"\\s*:\\s*"([^"]+)"'));
    if (match) findings.push(key + ": " + match[1]);
  }
  return [...new Set(findings)];
}

/** Lee los JSON que burningbase exporta con `-o`, sin salir de su carpeta. */
async function readFirebaseResources(dir: string): Promise<{ path: string; content: string }[]> {
  const resources: { path: string; content: string }[] = [];
  const glob = new Bun.Glob("**/*.json");
  for await (const path of glob.scan({ cwd: dir, onlyFiles: true })) {
    const parts = path.split("/");
    if (!parts.length || parts.some((part) => !/^[A-Za-z0-9._-]+$/.test(part) || part === "..")) {
      continue;
    }
    try {
      const content = await Bun.file(`${dir}/${path}`).text();
      resources.push({ path, content: content.slice(0, 200_000) });
    } catch {
      // Un JSON ilegible no descarta el resto de recursos.
    }
  }
  return resources.sort((a, b) => a.path.localeCompare(b.path));
}

/** Escanea Firebase con burningbase en modo full-scan y expone los JSON encontrados. */
export async function runBurningbase(target: string): Promise<string[]> {
  const urls = firebaseUrls(target);
  if (!urls.length) throw new Error("burningbase necesita un dominio o URL válida.");

  const runId = crypto.randomUUID();
  const outputDir = `${import.meta.dir}/../../data/burningbase/${runId}`;
  Bun.spawnSync({
    cmd: ["mkdir", "-p", outputDir, `${outputDir}/credentials`, `${outputDir}/realtime`, `${outputDir}/firestore`],
    stdout: "ignore",
    stderr: "ignore",
  });

  const stdout = await execute(
    ["burningbase", "-m", "full-scan", "-U", urls.join(","), "-o", outputDir],
    "burningbase"
  );
  const findings = parseBurningbaseOutput(stdout);
  const resources = await readFirebaseResources(outputDir);

  const rows: string[] = [];
  for (const finding of findings) {
    rows.push(JSON.stringify({ kind: "finding", text: finding }));
  }
  for (const resource of resources) {
    rows.push(JSON.stringify({
      kind: "resource",
      id: Buffer.from(`${runId}/${resource.path}`).toString("base64url"),
      path: resource.path,
      content: resource.content,
    }));
  }

  await saveOutput("burningbase", findings);
  return rows;
}

/** Opciones que el formulario envía a cada módulo; cada módulo las valida. */
export type ModuleOptions = unknown;

/** Un módulo puede devolver un tipo principal y otros tipos adicionales. */
export type ModuleOutput = string[] | {
  results: string[];
  extra?: Partial<Record<ResultType, string[]>>;
};

export type ScanModule = {
  resultType: ResultType;
  run: (target: string, groupId?: string, options?: ModuleOptions) => Promise<ModuleOutput>;
};

/** Módulos disponibles y tipo de resultado que produce cada uno. */
export const scanModules: Record<string, ScanModule> = {
  shuffledns: { resultType: "subdomain", run: runShuffleDns },
  subfinder: { resultType: "subdomain", run: runSubfinder },
  assetfinder: { resultType: "subdomain", run: runAssetfinder },
  sublist3r: { resultType: "subdomain", run: runSublist3r },
  reversewhois: { resultType: "reversewhois", run: runReverseWhois },
  ripe: { resultType: "ripe", run: runRipe },
  analyticsrelationships: { resultType: "domain", run: runAnalyticsRelationships },
  dig: { resultType: "domain", run: runDig },
  digip: { resultType: "ip", run: runDigIp },
  asn: { resultType: "asn", run: runAsn },
  radb: { resultType: "iprange", run: runRadbRanges },
  ipranges: { resultType: "iprange", run: runIpRanges },
  whois: { resultType: "domain", run: runWhois },
  cero: { resultType: "domain", run: runCero },
  katana: { resultType: "domain", run: runKatana },
  gau: { resultType: "url", run: runGau },
  // ReconFTW produce sobre todo subdominios, pero también URLs; saveScan clasifica cada hallazgo.
  // Se expone un módulo por modo para poder elegir el coste de cada fase.
  reconftw: { resultType: "subdomain", run: (target) => runReconFtw(target, "subdomains") },
  reconftw_passive: { resultType: "subdomain", run: (target) => runReconFtw(target, "passive") },
  reconftw_web: { resultType: "subdomain", run: (target) => runReconFtw(target, "web") },
  reconftw_full: { resultType: "subdomain", run: (target) => runReconFtw(target, "full") },
  nmap: { resultType: "nmap", run: runNmap },
  burningbase: { resultType: "firebase", run: runBurningbase },
  gowitness: { resultType: "screenshot", run: runGowitness },
  alterx: { resultType: "subdomain", run: runAlterx },
  crtsh: { resultType: "subdomain", run: runCrtSh },
  ctfr: { resultType: "subdomain", run: runCtfr },
};

/** Módulos de reconocimiento vertical; se ejecutan después del horizontal. */
export const verticalModules = new Set<string>([]); // Nmap se ordena aparte con nmapModules.

/** Nmap se ejecuta después del reconocimiento vertical y antes de las capturas. */
export const nmapModules = new Set(["nmap"]);

/** burningbase se ejecuta en Extras, antes de las capturas finales. */
export const extraModules = new Set(["burningbase"]);

/** Módulos que necesitan todos los hallazgos previos; van al final de la cola. */
export const lastModules = new Set(["gowitness"]);

/** Módulos de DNS + IP; se ejecutan antes que el resto del reconocimiento horizontal. */
export const dnsIpModules = [
  "dig", "whois", "digip", "reversewhois", "ripe", "asn", "radb", "ipranges",
] as const;
const dnsIpSet = new Set<string>(dnsIpModules);

/** Ordena la cola: DNS + IP, resto horizontal, alterx, vertical, nmap y gowitness. */
export function orderModules(modules: string[]): string[] {
  const horizontal = modules.filter(
    (module) => !verticalModules.has(module)
      && !nmapModules.has(module)
      && !extraModules.has(module)
      && !lastModules.has(module)
  );
  const rest = horizontal.filter((module) => !dnsIpSet.has(module));
  return [
    ...dnsIpModules.filter((module) => horizontal.includes(module)),
    ...rest.filter((module) => module !== "alterx"),
    ...rest.filter((module) => module === "alterx"),
    ...modules.filter((module) => verticalModules.has(module)),
    ...modules.filter((module) => nmapModules.has(module)),
    ...modules.filter((module) => extraModules.has(module)),
    ...modules.filter((module) => lastModules.has(module)),
  ];
}

/** Binarios que necesita cada módulo; se usa para deshabilitar los no instalados en /scan. */
export const moduleBinaries: Record<string, string[]> = {
  shuffledns: ["shuffledns", "massdns"],
  subfinder: ["subfinder"],
  assetfinder: ["assetfinder"],
  sublist3r: ["sublist3r"],
  analyticsrelationships: ["analyticsrelationships"],
  dig: ["dig"],
  digip: ["dig"],
  asn: ["dig", "whois"],
  radb: ["dig", "whois"],
  ipranges: ["dig", "whois"],
  whois: ["whois"],
  cero: ["cero"],
  katana: ["katana", "unfurl"],
  gau: ["gau"],
  reconftw: ["~/reconftw/reconftw.sh"],
  reconftw_passive: ["~/reconftw/reconftw.sh"],
  reconftw_web: ["~/reconftw/reconftw.sh"],
  reconftw_full: ["~/reconftw/reconftw.sh"],
  nmap: ["nmap"],
  burningbase: ["burningbase"],
  gowitness: ["gowitness"],
  alterx: ["alterx", "dnsx"],
  crtsh: ["crt.sh", "httpx"],
  ctfr: ["ctfr"],
};

/** Comprueba un binario del PATH o una ruta `~/...` escrita en el módulo. */
async function binaryAvailable(binary: string): Promise<boolean> {
  if (binary.startsWith("~/")) {
    // Bun.file().exists() devuelve una Promise en esta versión de Bun.
    return await Bun.file(`${home}/${binary.slice(2)}`).exists();
  }
  if (Bun.which(binary) !== null) return true;
  // La app puede arrancar con un PATH que no incluye ~/go/bin (o GOBIN/GOPATH).
  return toolBinDirs().some((dir) => isExecutable(`${dir}/${binary}`));
}

/** Devuelve los binarios o rutas del módulo que faltan. */
export async function missingBinaries(module: string): Promise<string[]> {
  const missing: string[] = [];
  for (const binary of moduleBinaries[module] ?? []) {
    if (!(await binaryAvailable(binary))) missing.push(binary);
  }
  return missing;
}
