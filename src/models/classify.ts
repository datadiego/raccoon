export type ResultType = "domain" | "subdomain";

/** Clasifica un hallazgo según su relación con el objetivo del escaneo. */
export function classifyResult(value: string, target: string): ResultType {
  const finding = value.trim().toLowerCase();
  const root = target.trim().toLowerCase();

  if (finding !== root && finding.endsWith(`.${root}`)) {
    return "subdomain";
  }
  return "domain";
}
