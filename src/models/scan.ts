import type { ResultType } from "./classify";
import { getResolvers } from "./db";

const wordlistPath = `${import.meta.dir}/../../wordlist.txt`;

export class ScanError extends Error {}

export function parseTarget(input: unknown): string {
  if (typeof input !== "string" || input.trim() === "") {
    throw new ScanError("Introduce el dominio objetivo.");
  }

  const target = input.trim().toLowerCase();
  if (
    !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(target) ||
    target.includes("..")
  ) {
    throw new ScanError("El dominio objetivo no es válido.");
  }

  return target;
}

async function execute(cmd: string[], label: string): Promise<string> {
  let process;
  try {
    process = Bun.spawn({ cmd, stdout: "pipe", stderr: "pipe" });
  } catch {
    throw new Error(`No se encontró el binario ${cmd[0]} (${label}).`);
  }

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);

  if (exitCode !== 0) {
    const detail = stderr.trim() || stdout.trim() || "sin detalles";
    if (/could not find massdns binary/i.test(detail)) {
      throw new Error("Falta el binario massdns, requerido por shuffledns.");
    }
    throw new Error(`${label} falló (código ${exitCode}): ${detail}`);
  }

  return stdout;
}

async function saveOutput(module: string, results: string[]): Promise<void> {
  const outputPath = `${import.meta.dir}/../../data/${module}-output.txt`;
  await Bun.write(outputPath, results.length ? results.join("\n") + "\n" : "");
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

/** Busca dominios relacionados a partir del ID de Google Analytics del target. */
export async function runAnalyticsRelationships(target: string): Promise<string[]> {
  const stdout = await execute(
    ["analyticsrelationships", "--url", `https://${target}`, "--chain-mode"],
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

/** Módulos disponibles y tipo de resultado que produce cada uno. */
export const scanModules: Record<
  string,
  { resultType: ResultType; run: (target: string) => Promise<string[]> }
> = {
  shuffledns: { resultType: "subdomain", run: runShuffleDns },
  analyticsrelationships: { resultType: "domain", run: runAnalyticsRelationships },
  cero: { resultType: "domain", run: runCero },
};
