// AI features powered by Claude. Everything here is optional: when no
// ANTHROPIC_API_KEY is configured, aiEnabled() is false and the routes
// answer 503 so the rest of the app keeps working.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { DEPARTMENTS, DEPARTMENT_NAMES, PRIORITIES } from "../config/departments.js";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
// Server-side refusal fallback: if the model declines, the API retries on a
// fallback model within the same call.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };

let client = null;
export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}
function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

export class AIUnavailableError extends Error {}

const departmentGuide = DEPARTMENTS.map((d) => `- ${d.name}: ${d.description}`).join("\n");

// ---------------------------------------------------------------- triage
const TriageSchema = z.object({
  department: z.enum(DEPARTMENT_NAMES),
  title: z.string(),
  problemType: z.string(),
  priority: z.enum(PRIORITIES),
  reasoning: z.string(),
  missingDetails: z.array(z.string()),
});

const TRIAGE_SYSTEM = `You help university students route problem reports to the right department.

Departments:
${departmentGuide}

Given a student's description, choose the single best department, write a short clear title (max 12 words), a short problem type label (2-4 words), and a priority:
- Urgent: immediate safety or health risk, harassment, or a blocking deadline within 48 hours
- High: prevents studying or attending (no access to exams, portal, housing, finances blocked)
- Medium: significant inconvenience
- Low: suggestions and minor annoyances
Give one sentence of reasoning addressed to the student, and list up to 3 details that would help staff resolve it faster if they are missing (empty list if nothing important is missing).`;

export async function triageIssue(description) {
  if (!aiEnabled()) throw new AIUnavailableError();
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: betaZodOutputFormat(TriageSchema) },
    system: TRIAGE_SYSTEM,
    messages: [{ role: "user", content: `<report>\n${description}\n</report>` }],
    ...FALLBACK,
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) return null;
  return response.parsed_output;
}

// ------------------------------------------------- admin summary + reply
const AdminAssistSchema = z.object({
  summary: z.string(),
  suggestedReply: z.string(),
});

export async function assistAdmin(issue) {
  if (!aiEnabled()) throw new AIUnavailableError();
  const thread = (issue.responses || []).map((r) => `${r.authorName || "Staff"}: ${r.message}`).join("\n");
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: betaZodOutputFormat(AdminAssistSchema) },
    system:
      "You assist university staff handling student issue reports. Write a 1-2 sentence neutral summary of the issue for staff, " +
      "and draft a polite, specific reply to the student (under 120 words) that acknowledges the issue, says what happens next, " +
      "and asks for any missing information. Do not promise outcomes or deadlines that staff have not stated. Sign off as the department, not a person.",
    messages: [
      {
        role: "user",
        content:
          `Department: ${issue.department}\nStatus: ${issue.status}\nPriority: ${issue.priority}\n` +
          `Title: ${issue.title}\n<report>\n${issue.description}\n</report>` +
          (thread ? `\n<previous_replies>\n${thread}\n</previous_replies>` : ""),
      },
    ],
    ...FALLBACK,
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) return null;
  return response.parsed_output;
}

// ------------------------------------------------------- insights
export async function summarizeTrends(issues) {
  if (!aiEnabled()) throw new AIUnavailableError();
  const lines = issues
    .map((i) => `[${i.department} | ${i.priority} | ${i.status} | ${i.createdAt.toISOString().slice(0, 10)}] ${i.title}: ${i.description.slice(0, 300)}`)
    .join("\n");
  const response = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "medium" },
    system:
      "You analyse student issue reports for university leadership. Using only the reports given, write a short briefing in Markdown: " +
      "a one-line overview, the top recurring themes (with counts), anything urgent that needs attention now, and 2-3 concrete recommendations. " +
      "Keep it under 250 words. Do not invent data.",
    messages: [{ role: "user", content: `<reports count="${issues.length}">\n${lines}\n</reports>` }],
    ...FALLBACK,
  });
  if (response.stop_reason === "refusal") return null;
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
}

// ------------------------------------------------------- help chat
const CHAT_SYSTEM = `You are the IssueHub assistant, a friendly helper inside a university issue-reporting platform.

You can help students:
- understand which department handles their problem
- describe their problem clearly before submitting a report
- understand report statuses (Pending, In Progress, Resolved, Rejected) and that anonymous reports hide their identity from staff
- find their way around: "Report an issue" (AI can suggest the department), "My reports" (track status and replies), and the FAQ

Departments:
${departmentGuide}

Keep answers short (2-5 sentences or a brief list). You cannot submit reports, see anyone's reports, or contact staff yourself; tell the student where in the app to do it. For emergencies, tell them to contact campus security or emergency services immediately.`;

// Streams text deltas to onText; returns when done.
export async function streamChat(history, onText, signal) {
  if (!aiEnabled()) throw new AIUnavailableError();
  const stream = getClient().beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: CHAT_SYSTEM,
      messages: history,
      ...FALLBACK,
    },
    { signal }
  );
  stream.on("text", onText);
  const final = await stream.finalMessage();
  return final.stop_reason;
}
