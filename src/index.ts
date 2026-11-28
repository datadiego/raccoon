import { Hono } from "hono";
import * as audio from "./controllers/audio";
import * as pages from "./controllers/pages";
import * as resolvers from "./controllers/resolvers";
import * as results from "./controllers/results";
import * as run from "./controllers/run";
import * as scan from "./controllers/scan";

const app = new Hono();

app.get("/", pages.redirectToResolvers);
app.get("/resolvers", pages.showResolvers);
app.get("/scan", pages.showScan);
app.get("/resultados", pages.showResultados);
app.get("/resultados/:id", pages.showResultado);
app.get("/success.mp3", audio.success);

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
