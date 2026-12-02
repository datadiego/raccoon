export class ValidationError extends Error {}

export function parseSourceUrl(input: unknown): string {
  if (typeof input !== "string" || input.trim() === "") {
    throw new ValidationError("Introduce la URL de la lista de resolvers.");
  }

  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ValidationError("La URL introducida no es válida.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ValidationError("La URL debe usar http o https.");
  }

  // GitHub sirve HTML en /blob/...; resolvalid necesita el archivo crudo.
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.hostname === "github.com" && parts[2] === "blob" && parts.length >= 5) {
    url.hostname = "raw.githubusercontent.com";
    url.pathname = `/${parts[0]}/${parts[1]}/${parts.slice(3).join("/")}`;
    url.search = "";
    url.hash = "";
  }

  return url.toString();
}

function extractAddresses(output: string): string[] {
  const ipv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
  const ipv6 = /^[0-9a-fA-F:]+$/;
  const addresses = new Set<string>();

  for (const line of output.split(/\r?\n/)) {
    const value = line.trim();
    if (ipv4.test(value) || (value.includes(":") && ipv6.test(value))) {
      addresses.add(value);
    }
  }
  return [...addresses];
}

/** Cuenta las direcciones IP de la lista de origen (denominador de válidos). */
export async function countSourceAddresses(sourceUrl: string): Promise<number> {
  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) return 0;
    return extractAddresses(await response.text()).length;
  } catch {
    // Si no se puede descargar, la validación sigue y el total queda desconocido.
    return 0;
  }
}

/** Ejecuta resolvalid y devuelve los servidores DNS que ha validado. */
export async function validateResolvers(sourceUrl: string): Promise<string[]> {
  const outputPath = `${Bun.env.TMPDIR ?? "/tmp"}/raccoon-resolvers-${crypto.randomUUID()}.txt`;

  try {
    const process = Bun.spawn({
      cmd: ["resolvalid", "-u", sourceUrl, "-o", outputPath, "-to", "5s"],
      stdout: "pipe",
      stderr: "pipe",
    });

    const [exitCode, stdout, stderr] = await Promise.all([
      process.exited,
      new Response(process.stdout).text(),
      new Response(process.stderr).text(),
    ]);

    // resolvalid imprime el motivo del fallo pero a veces termina con código 0.
    const toolOutput = `${stdout}\n${stderr}`;
    const failure = toolOutput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) =>
        /^(failed to get dns servers|error:|no valid ip addresses)/i.test(line)
      );

    if (exitCode !== 0) {
      throw new Error(
        `resolvalid falló (código ${exitCode}): ${failure ?? (toolOutput.trim() || "sin detalles")}`
      );
    }
    if (failure) {
      const message = failure.replace(/^error:\s*/i, "");
      if (/^no valid ip addresses/i.test(message)) {
        throw new ValidationError(
          "No se encontraron direcciones IP válidas en la lista. Usa una lista de IPs, no de dominios."
        );
      }
      if (/^failed to get dns servers/i.test(message)) {
        throw new ValidationError("No se pudo descargar la lista de servidores DNS.");
      }
      throw new Error(message);
    }

    const outputFile = Bun.file(outputPath);
    if (!(await outputFile.exists())) {
      throw new Error(
        "No se pudo validar la lista. Revisa la URL o que contenga direcciones IP (una por línea)."
      );
    }

    return extractAddresses(await outputFile.text());
  } finally {
    Bun.spawnSync({ cmd: ["rm", "-f", outputPath], stdout: "ignore", stderr: "ignore" });
  }
}
