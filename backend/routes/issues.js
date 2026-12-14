import express from "express";
import mongoose from "mongoose";
import Issue from "../models/Issue.js";
import User from "../models/User.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { DEPARTMENT_NAMES, STATUSES, PRIORITIES } from "../config/departments.js";

const router = express.Router();
router.use(requireAuth);

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const validId = (id) => mongoose.isValidObjectId(id);

// ----- student: submit a report
router.post("/", async (req, res) => {
  const title = clean(req.body.title, 150);
  const description = clean(req.body.description, 5000);
  const department = clean(req.body.department, 100);
  const problemType = clean(req.body.problemType, 100);
  const priority = PRIORITIES.includes(req.body.priority) ? req.body.priority : "Medium";
  const anonymous = Boolean(req.body.anonymous);

  if (!title || !description) return res.status(400).json({ message: "Title and description are required." });
  if (!DEPARTMENT_NAMES.includes(department)) return res.status(400).json({ message: "Please choose a valid department." });

  const user = await User.findById(req.user.id);
  const issue = await Issue.create({
    title,
    description,
    department,
    problemType,
    priority,
    anonymous,
    submittedBy: req.user.id,
    studentName: user?.fullName || "",
    studentId: user?.username || "",
  });
  res.status(201).json({ message: "Your report was submitted.", issue });
});

// ----- student: my reports
router.get("/mine", async (req, res) => {
  const issues = await Issue.find({ submittedBy: req.user.id }).sort({ createdAt: -1 });
  res.json(issues);
});

// ----- admin: list with filters
router.get("/", requireAdmin, async (req, res) => {
  const filter = {};
  if (DEPARTMENT_NAMES.includes(req.query.department)) filter.department = req.query.department;
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (PRIORITIES.includes(req.query.priority)) filter.priority = req.query.priority;
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { description: rx }, { problemType: rx }];
  }
  const issues = await Issue.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json(issues.map((i) => i.toAdminView()));
});

// ----- admin: counts for the dashboard
router.get("/stats", requireAdmin, async (req, res) => {
  const [byStatus, byDepartment, byPriority] = await Promise.all(
    ["status", "department", "priority"].map((field) =>
      Issue.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }])
    )
  );
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
  res.json({ byStatus: toMap(byStatus), byDepartment: toMap(byDepartment), byPriority: toMap(byPriority) });
});

// ----- owner or admin: single report
router.get("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Report not found." });
  const issue = await Issue.findById(req.params.id);
  if (!issue) return res.status(404).json({ message: "Report not found." });
  const isOwner = issue.submittedBy?.toString() === req.user.id;
  const viewer = await User.findById(req.user.id).select("role").lean();
  if (viewer?.role === "admin") return res.json(issue.toAdminView());
  if (isOwner) return res.json(issue);
  res.status(404).json({ message: "Report not found." });
});

// ----- admin: update status / priority / department
router.patch("/:id", requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Report not found." });
  const update = {};
  if (STATUSES.includes(req.body.status)) update.status = req.body.status;
  if (PRIORITIES.includes(req.body.priority)) update.priority = req.body.priority;
  if (DEPARTMENT_NAMES.includes(req.body.department)) update.department = req.body.department;
  if (!Object.keys(update).length) return res.status(400).json({ message: "Nothing to update." });
  const issue = await Issue.findByIdAndUpdate(req.params.id, update, { returnDocument: "after", runValidators: true });
  if (!issue) return res.status(404).json({ message: "Report not found." });
  res.json(issue.toAdminView());
});

// ----- admin: reply to the student
router.post("/:id/responses", requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Report not found." });
  const message = clean(req.body.message, 4000);
  if (!message) return res.status(400).json({ message: "Reply cannot be empty." });
  const issue = await Issue.findById(req.params.id);
  if (!issue) return res.status(404).json({ message: "Report not found." });
  issue.responses.push({ message, author: req.user.id, authorName: `${issue.department} staff` });
  if (issue.status === "Pending") issue.status = "In Progress";
  await issue.save();
  res.status(201).json(issue.toAdminView());
});

// ----- admin: delete
router.delete("/:id", requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Report not found." });
  const deleted = await Issue.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Report not found." });
  res.status(204).end();
});

export default router;
