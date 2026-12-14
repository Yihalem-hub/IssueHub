import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Please log in to continue." });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}

// Checks the role in the database, not just the token, so revoking admin
// rights takes effect immediately rather than when the token expires.
export async function requireAdmin(req, res, next) {
  const user = await User.findById(req.user?.id).select("role").lean();
  if (user?.role !== "admin") {
    return res.status(403).json({ message: "Administrator access required." });
  }
  req.user.role = "admin";
  next();
}

export default requireAuth;
