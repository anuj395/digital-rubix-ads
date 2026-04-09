import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import router from "./routes/index.js";
import oauthServerRouter from "./routes/oauth-server.js";
import { logger } from "./lib/logger.js";
import { handleMcpSse, handleMcpMessage, handleMcpPost } from "./mcp/server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PgSession = connectPgSimple(session);

const app: Express = express();

app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: "dr.sid",
  secret: process.env.SESSION_SECRET ?? "changeme-please-set-SESSION_SECRET",
  resave: false,
  saveUninitialized: false,
  store: new PgSession({
    conString: process.env.DATABASE_URL,
    tableName: "session",
    createTableIfMissing: true,
    pruneSessionInterval: 60 * 60,
  }),
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  },
}));

app.use("/api", router);
app.use("/", oauthServerRouter);

app.get("/mcp/sse", (req, res) => { handleMcpSse(req, res); });
app.post("/mcp/sse", (req, res) => { handleMcpPost(req, res); });
app.post("/mcp/message", (req, res) => { handleMcpMessage(req, res); });

if (process.env.NODE_ENV === "production") {
  const staticDir = path.join(__dirname, "public");
  if (fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticDir, "index.html"));
    });
  }
}

export default app;
