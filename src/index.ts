import { Hono } from "hono";
import { compress } from "hono/compress";
import * as assets from "./controllers/assets";
import * as auth from "./controllers/auth";
import * as audio from "./controllers/audio";
import * as install from "./controllers/install";
import * as pages from "./controllers/pages";
import * as resolvers from "./controllers/resolvers";
import * as results from "./controllers/results";
import * as run from "./controllers/run";
import * as scan from "./controllers/scan";
import { readSessionToken, sessionUser } from "./models/auth";

const app = new Hono();

// Comprime HTML/JSON (no las capturas) para que la LAN no mueva respuestas grandes en claro.
app.use(compress());

app.use("*", async (c, next) => {
  const path = c.req.path;
  const user = sessionUser(readSessionToken(c.req.header("cookie")));

  if (
    path === "/login" ||
    path === "/api/login" ||
    path === "/logo.png" ||
    path === "/logo-minimal.png"
  ) {
    if (path === "/login" && user) return c.redirect("/resolvers");
    await next();
    return;
  }

  if (!user) {
    if (path.startsWith("/api/")) {
      return c.json({ error: "Inicia sesión para continuar." }, 401);
    }
    return c.redirect("/login");
  }

  await next();
});

app.get("/login", auth.showLogin);
app.get("/logo.png", assets.logo);
app.get("/logo-minimal.png", assets.logoMinimal);
app.post("/api/login", auth.login);
app.get("/logout", auth.logout);
app.post("/api/password", auth.changePassword);
app.post("/api/install/:module", install.install);

app.get("/", pages.redirectToResolvers);
app.get("/resolvers", pages.showResolvers);
app.get("/scan", pages.showScan);
app.get("/resultados", pages.showResultados);
app.get("/resultados/:id", pages.showResultado);
app.get("/configuracion", pages.showConfiguracion);
app.get("/success.mp3", audio.success);
app.get("/screenshots/:name", assets.screenshot);
app.get("/s/:id", assets.screenshotById);
app.get("/f/:id", assets.firebaseResource);

app.get("/api/resolvers", resolvers.list);
app.post("/api/resolvers/validate", resolvers.validate);
app.delete("/api/resolvers", resolvers.clear);

app.post("/api/scan", scan.scan);
app.get("/api/scan-runs/:id", run.show);
app.get("/api/scans", results.list);
app.get("/api/scans/:id", results.show);
app.delete("/api/scans", results.clear);
app.delete("/api/scans/:id", results.remove);

export default {
  port: Number(Bun.env.PORT ?? 3000),
  fetch: app.fetch,
};
