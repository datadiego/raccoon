export type ResultType =
  | "domain"
  | "subdomain"
  | "url"
  | "reversewhois"
  | "ripe"
  | "screenshot"
  | "nmap"
  | "firebase"
  | "ip"
  | "asn"
  | "iprange"
  | "whois";

function isHttpUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Hostname del objetivo, sin esquema, puerto ni path. */
function targetHostname(target: string): string {
  let host = target.trim().toLowerCase();
  if (/^https?:\/\//i.test(host)) {
    try {
      return new URL(host).hostname.toLowerCase();
    } catch {
      // Si la URL no se puede parsear se intenta limpiar el texto igualmente.
    }
  }
  host = host.split(/[/?#]/)[0] ?? host;
  // Un único «:» suele ser un puerto; varias «:» indican una IPv6.
  return (host.match(/:/g) ?? []).length === 1 ? host.replace(/:\d+$/, "") : host;
}

/** Clasifica un hallazgo según su relación con el objetivo del escaneo. */
export function classifyResult(value: string, target: string): ResultType {
  const raw = value.trim();
  if (isHttpUrl(raw)) return "url";

  const finding = raw.toLowerCase();
  const root = targetHostname(target);

  if (finding !== root && finding.endsWith(`.${root}`)) {
    return "subdomain";
  }
  return "domain";
}
