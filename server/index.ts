import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import { registerRoutes } from "./routes.js";
import { setupAuth } from "./auth.js";
import { setupRealtime } from "./realtime.js";
import { setupVite, serveStatic, log } from "./vite.js";
import { pool } from "./db.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Log API requests (without response bodies, which may contain personal data)
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (req.path.startsWith("/api")) {
      log(`${req.method} ${req.path} ${res.statusCode} in ${Date.now() - start}ms`);
    }
  });
  next();
});

(async () => {
  // Fail fast with a clear message if the database is unreachable
  try {
    await pool.query("select 1");
    log("Connected to PostgreSQL");
  } catch (err) {
    console.error("❌ Could not connect to the database. Check DATABASE_URL in .env.");
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  setupAuth(app);
  const server = registerRoutes(app);
  setupRealtime(server);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ message: status >= 500 ? "Internal Server Error" : err.message });
  });

  // Vite serves the React app in development; the built files are served in production.
  // This comes after the API routes so its catch-all doesn't swallow them.
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  server.listen(port, () => {
    log(`CivicFix running on http://localhost:${port}`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(`❌ Port ${port} is already in use. Set a different PORT in .env.`);
    } else {
      console.error("❌ Server error:", err);
    }
    process.exit(1);
  });
})();
