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

/** Clasifica un hallazgo según su relación con el objetivo del escaneo. */
export function classifyResult(value: string, target: string): ResultType {
  const raw = value.trim();
  if (isHttpUrl(raw)) return "url";

  const finding = raw.toLowerCase();
  const root = target.trim().toLowerCase();

  if (finding !== root && finding.endsWith(`.${root}`)) {
    return "subdomain";
  }
  return "domain";
}
