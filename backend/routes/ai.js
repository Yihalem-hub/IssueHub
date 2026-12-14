import express from "express";
import { rateLimit } from "express-rate-limit";
import Anthropic from "@anthropic-ai/sdk";
import mongoose from "mongoose";
import Issue from "../models/Issue.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { aiEnabled, triageIssue, assistAdmin, summarizeTrends, streamChat, AIUnavailableError } from "../services/ai.js";

const router = express.Router();

router.get("/status", (req, res) => res.json({ enabled: aiEnabled() }));

router.use(requireAuth);
router.use(rateLimit({ windowMs: 60 * 1000, limit: 20, keyGenerator: (req) => req.user.id, standardHeaders: true, legacyHeaders: false }));

function handleAIError(err, res) {
  if (err instanceof AIUnavailableError) {
    return res.status(503).json({ message: "AI features are not configured on this server." });
  }
  if (err instanceof Anthropic.RateLimitError) {
    return res.status(429).json({ message: "The AI assistant is busy. Please try again in a moment." });
  }
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("Anthropic authentication failed: check ANTHROPIC_API_KEY");
    return res.status(503).json({ message: "AI features are misconfigured on this server." });
  }
  if (err instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${err.status}:`, err.message);
    return res.status(502).json({ message: "The AI assistant is unavailable right now." });
  }
  throw err;
}

// Suggest department, title, type and priority from a free-text description.
router.post("/triage", async (req, res) => {
  const description = String(req.body.description || "").trim().slice(0, 5000);
  if (description.length < 15) return res.status(400).json({ message: "Describe the problem in a bit more detail first." });
  try {
    const result = await triageIssue(description);
    if (!result) return res.status(422).json({ message: "The assistant couldn't analyse this report. Please fill in the form manually." });
    res.json(result);
  } catch (err) {
    handleAIError(err, res);
  }
});

// Admin: summary + draft reply for one issue (cached on the issue).
router.post("/issues/:id/assist", requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Report not found." });
  const issue = await Issue.findById(req.params.id);
  if (!issue) return res.status(404).json({ message: "Report not found." });
  try {
    const result = await assistAdmin(issue);
    if (!result) return res.status(422).json({ message: "The assistant couldn't draft a reply for this report." });
    issue.ai = { ...result, generatedAt: new Date() };
    await issue.save();
    res.json(issue.ai);
  } catch (err) {
    handleAIError(err, res);
  }
});

// Admin: briefing across recent open issues.
router.post("/insights", requireAdmin, async (req, res) => {
  const issues = await Issue.find({ status: { $in: ["Pending", "In Progress"] } }).sort({ createdAt: -1 }).limit(150);
  if (!issues.length) return res.json({ briefing: "There are no open reports right now." });
  try {
    const briefing = await summarizeTrends(issues);
    if (!briefing) return res.status(422).json({ message: "The assistant couldn't produce a briefing." });
    res.json({ briefing });
  } catch (err) {
    handleAIError(err, res);
  }
});

// Help chat, streamed to the browser as server-sent events.
router.post("/chat", async (req, res) => {
  const raw = Array.isArray(req.body.messages) ? req.body.messages.slice(-20) : [];
  const history = raw
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length || history.at(-1).role !== "user") {
    return res.status(400).json({ message: "Send a message to start." });
  }
  if (!aiEnabled()) return handleAIError(new AIUnavailableError(), res);

  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" });
  res.flushHeaders();
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const controller = new AbortController();
  res.on("close", () => controller.abort());

  try {
    const stopReason = await streamChat(history, (text) => send("text", text), controller.signal);
    if (stopReason === "refusal") send("text", "\n\nSorry, I can't help with that. Please contact the relevant department directly.");
    send("done", {});
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error("Chat stream failed:", err.message);
      send("error", { message: "The assistant is unavailable right now. Please try again." });
    }
  }
  res.end();
});

export default router;
