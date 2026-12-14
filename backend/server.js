import app, { connectDb, missingConfig } from "./app.js";
import { aiEnabled } from "./services/ai.js";

const missing = missingConfig();
if (missing.length) {
  console.error(`Missing ${missing.join(", ")}. Copy backend/.env.example to backend/.env and fill it in.`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
connectDb()
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT} (AI ${aiEnabled() ? "enabled" : "disabled"})`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
