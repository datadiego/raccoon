import type { Context } from "hono";
import { updateUserPassword } from "../models/db";
import {
  authenticate,
  clearSessionCookie,
  endSession,
  readSessionToken,
  sessionCookie,
  sessionUser,
  startSession,
} from "../models/auth";
import { loginPage } from "../views/pages";

export function showLogin() {
  return new Response(loginPage(), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function login(c: Context) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) {
    return c.json({ error: "Introduce usuario y contraseña." }, 400);
  }

  if (!(await authenticate(username, password))) {
    return c.json({ error: "Usuario o contraseña incorrectos." }, 401);
  }

  const token = startSession(username);
  c.header("Set-Cookie", sessionCookie(token));
  return c.json({ ok: true });
}

export function logout(c: Context) {
  endSession(readSessionToken(c.req.header("cookie")));
  c.header("Set-Cookie", clearSessionCookie());
  return c.redirect("/login");
}

export async function changePassword(c: Context) {
  const user = sessionUser(readSessionToken(c.req.header("cookie")));
  if (!user) {
    return c.json({ error: "Inicia sesión para continuar." }, 401);
  }

  let body: { currentPassword?: unknown; newPassword?: unknown; confirmPassword?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return c.json({ error: "Rellena todos los campos." }, 400);
  }
  if (newPassword !== confirmPassword) {
    return c.json({ error: "Las contraseñas nuevas no coinciden." }, 400);
  }
  if (newPassword === currentPassword) {
    return c.json({ error: "La nueva contraseña debe ser distinta." }, 400);
  }
  if (!(await authenticate(user.username, currentPassword))) {
    return c.json({ error: "La contraseña actual es incorrecta." }, 400);
  }

  const passwordHash = await Bun.password.hash(newPassword);
  updateUserPassword(user.user_id, passwordHash);
  return c.json({ ok: true });
}
