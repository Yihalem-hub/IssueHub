// The Express app, shared by the local server (server.js) and the
// Vercel serverless function (api/index.js).
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/auth.js";
import issueRoutes from "./routes/issues.js";
import aiRoutes from "./routes/ai.js";
import { DEPARTMENTS, STATUSES, PRIORITIES } from "./config/departments.js";
import { aiEnabled } from "./services/ai.js";
import { migrateLegacyData } from "./scripts/migrate.js";

export function missingConfig() {
  return ["MONGO_URI", "JWT_SECRET"].filter((k) => !process.env[k]);
}

// One connection per process, reused across serverless invocations.
let connecting = null;
export function connectDb() {
  if (!connecting) {
    connecting = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
      .then(migrateLegacyData)
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  return connecting;
}

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:3000").split(",").map((s) => s.trim());

if (process.env.VERCEL) app.set("trust proxy", 1); // correct client IPs for rate limiting
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/departments", (req, res) => res.json({ departments: DEPARTMENTS, statuses: STATUSES, priorities: PRIORITIES }));
app.get("/api/ai/status", (req, res) => res.json({ enabled: aiEnabled() }));

// Everything below needs configuration and a database connection.
app.use("/api", async (req, res, next) => {
  const missing = missingConfig();
  if (missing.length) {
    console.error(`Missing environment variables: ${missing.join(", ")}`);
    return res.status(500).json({ message: "Server is not configured." });
  }
  try {
    await connectDb();
    next();
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    res.status(503).json({ message: "Database unavailable. Please try again shortly." });
  }
});

app.get("/api/health", (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1, ai: aiEnabled() }));
app.use("/api/auth", authRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", (req, res) => res.status(404).json({ message: "Not found." }));

// Outside Vercel, serve the built React app from the same server.
const buildDir = path.join(here, "..", "frontend", "build");
if (!process.env.VERCEL && fs.existsSync(buildDir)) {
  app.use(express.static(buildDir));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(buildDir, "index.html")));
}

// Express 5 forwards async errors here.
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

export default app;
