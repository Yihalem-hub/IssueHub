import mongoose from "mongoose";
import { DEPARTMENT_NAMES, STATUSES, PRIORITIES } from "../config/departments.js";

const responseSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: String,
  },
  { timestamps: true }
);

const issueSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    problemType: { type: String, trim: true, maxlength: 100, default: "" },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    department: { type: String, required: true, enum: DEPARTMENT_NAMES },
    status: { type: String, enum: STATUSES, default: "Pending" },
    priority: { type: String, enum: PRIORITIES, default: "Medium" },
    anonymous: { type: Boolean, default: false },
    // Stored so the student can track their own reports; hidden from admins when anonymous.
    // (Not required: reports from v1 of the app have no owner.)
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    studentName: { type: String, default: "" },
    studentId: { type: String, default: "" },
    responses: [responseSchema],
    ai: {
      summary: String,
      suggestedReply: String,
      generatedAt: Date,
    },
  },
  { timestamps: true }
);

issueSchema.index({ department: 1, status: 1, createdAt: -1 });

// Shape an issue for admins: strip identity on anonymous reports.
issueSchema.methods.toAdminView = function toAdminView() {
  const obj = this.toObject();
  if (obj.anonymous) {
    obj.studentName = "Anonymous";
    obj.studentId = "";
    delete obj.submittedBy;
  }
  return obj;
};

export default mongoose.model("Issue", issueSchema);
