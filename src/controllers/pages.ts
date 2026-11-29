import type { Context } from "hono";
import {
  configuracionPage,
  resultadoPage,
  resolversPage,
  resultadosPage,
  scanPage,
} from "../views/pages";

const html = (body: string) =>
  new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" } });

export function redirectToResolvers(c: Context) {
  return c.redirect("/resolvers");
}

export function showResolvers() {
  return html(resolversPage());
}

export async function showScan() {
  return html(await scanPage());
}

export function showResultados() {
  return html(resultadosPage());
}

export function showResultado(c: Context) {
  return html(resultadoPage(c.req.param("id")?.trim() ?? ""));
}

export async function showConfiguracion() {
  return html(await configuracionPage());
}
