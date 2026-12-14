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

for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Copy backend/.env.example to backend/.env and fill it in.`);
    process.exit(1);
  }
}

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:3000").split(",").map((s) => s.trim());

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1, ai: aiEnabled() }));
app.get("/api/departments", (req, res) => res.json({ departments: DEPARTMENTS, statuses: STATUSES, priorities: PRIORITIES }));
app.use("/api/auth", authRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", (req, res) => res.status(404).json({ message: "Not found." }));

// In production, serve the built React app from the same server.
const buildDir = path.join(here, "..", "frontend", "build");
if (fs.existsSync(buildDir)) {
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

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB connected");
    await migrateLegacyData();
    app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT} (AI ${aiEnabled() ? "enabled" : "disabled"})`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
