import { createSession, deleteSession, getSessionUser, getUserByUsername } from "./db";

export const SESSION_COOKIE = "raccoon_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // siete días, en segundos

/** Verifica la contraseña hasheada del usuario indicado. */
export async function authenticate(username: string, password: string): Promise<boolean> {
  const user = getUserByUsername(username.trim());
  if (!user) return false;
  try {
    return await Bun.password.verify(password, user.password_hash);
  } catch {
    return false;
  }
}

/** Crea una sesión nueva para el usuario y devuelve su token. */
export function startSession(username: string): string {
  const user = getUserByUsername(username.trim());
  if (!user) throw new Error("No se encontró ese usuario.");

  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  createSession(user.id, token);
  return token;
}

export function sessionUser(token: string | null | undefined) {
  return token ? getSessionUser(token) : null;
}

export function endSession(token: string | null | undefined): void {
  if (token) deleteSession(token);
}

/** Lee la cookie de sesión de la cabecera Cookie sin depender de helpers externos. */
export function readSessionToken(header: string | null | undefined): string | null {
  for (const part of (header ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=") || null;
  }
  return null;
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
