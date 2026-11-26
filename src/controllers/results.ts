import type { Context } from "hono";
import { getScans } from "../models/db";

export function list(c: Context) {
  return c.json({ scans: getScans() });
}
