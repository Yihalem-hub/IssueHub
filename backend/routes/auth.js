import express from "express";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import User from "../models/User.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();
const STUDENT_ID = /^s\d{10}$/i; // e.g. s0000001234

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), username: user.username, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });
}

// Self-registration is for students only. Admins are created with `npm run create-admin`.
router.post("/register", authLimiter, async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const fullName = String(req.body.fullName || "").trim().slice(0, 100);
  const email = String(req.body.email || "").trim().toLowerCase().slice(0, 200);

  if (!STUDENT_ID.test(username)) {
    return res.status(400).json({ message: 'Student ID must look like "s0000001234" (s followed by 10 digits).' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }
  if (await User.exists({ username })) {
    return res.status(409).json({ message: "An account with this student ID already exists." });
  }
  const user = await User.create({ username, password, fullName, email, role: "student" });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

router.post("/login", authLimiter, async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = username && (await User.findOne({ username }));
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Incorrect username or password." });
  }
  res.json({ token: signToken(user), user: user.toPublic() });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: "Account no longer exists." });
  res.json({ user: user.toPublic() });
});

export default router;
