import type { Context } from "hono";
import { clearResolvers, getResolvers, saveResolvers } from "../models/db";
import { parseSourceUrl, validateResolvers, ValidationError } from "../models/resolver";

export function list(c: Context) {
  return c.json({ resolvers: getResolvers() });
}

export async function validate(c: Context) {
  let body: { url?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  try {
    const sourceUrl = parseSourceUrl(body?.url);
    const addresses = await validateResolvers(sourceUrl);
    const count = saveResolvers(addresses, sourceUrl);
    return c.json({ ok: true, count, resolvers: getResolvers() });
  } catch (error) {
    if (error instanceof ValidationError) {
      return c.json({ error: error.message }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}

export function clear(c: Context) {
  clearResolvers();
  return c.json({ ok: true });
}
