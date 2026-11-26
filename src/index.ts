import { Hono } from "hono";
import * as pages from "./controllers/pages";
import * as resolvers from "./controllers/resolvers";

const app = new Hono();

app.get("/", pages.redirectToResolvers);
app.get("/resolvers", pages.showResolvers);
app.get("/scan", pages.showScan);
app.get("/resultados", pages.showResultados);

app.get("/api/resolvers", resolvers.list);
app.post("/api/resolvers/validate", resolvers.validate);
app.delete("/api/resolvers", resolvers.clear);

export default {
  port: Number(Bun.env.PORT ?? 3000),
  fetch: app.fetch,
};
