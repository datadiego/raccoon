import type { Context } from "hono";
import { resolversPage, resultadosPage, scanPage } from "../views/pages";

const html = (body: string) =>
  new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" } });

export function redirectToResolvers(c: Context) {
  return c.redirect("/resolvers");
}

export function showResolvers() {
  return html(resolversPage());
}

export function showScan() {
  return html(scanPage());
}

export function showResultados() {
  return html(resultadosPage());
}
