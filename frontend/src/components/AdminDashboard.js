import React, { useCallback, useEffect, useState } from "react";
import { FaMagic, FaTrash, FaSync } from "react-icons/fa";
import { api } from "../api";
import { useMeta } from "../hooks/useMeta";
import { StatusBadge, PriorityBadge, Responses, formatDate } from "./IssueBits";
import Markdown from "./Markdown";

const TABS = ["Open", "Pending", "In Progress", "Resolved", "Rejected", "All"];

function IssueDetail({ issue, meta, onChange, onDelete }) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn) => {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const update = (field) => (e) =>
    run(async () => onChange(await api(`/issues/${issue._id}`, { method: "PATCH", body: { [field]: e.target.value } })));

  const sendReply = (e) => {
    e.preventDefault();
    run(async () => {
      onChange(await api(`/issues/${issue._id}/responses`, { method: "POST", body: { message: reply } }));
      setReply("");
    });
  };

  const assist = async () => {
    setError("");
    setAiBusy(true);
    try {
      const ai = await api(`/ai/issues/${issue._id}/assist`, { method: "POST" });
      onChange({ ...issue, ai });
      setReply((r) => r || ai.suggestedReply);
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  const remove = () => {
    if (window.confirm(`Delete "${issue.title}"? This cannot be undone.`)) {
      run(async () => {
        await api(`/issues/${issue._id}`, { method: "DELETE" });
        onDelete(issue._id);
      });
    }
  };

  return (
    <div className="issue-body">
      {error && <div className="alert alert-error">{error}</div>}
      <p className="muted small">
        From <strong>{issue.studentName || issue.studentId || "Unknown"}</strong>
        {issue.studentId && issue.studentName && ` (${issue.studentId})`}
        {issue.problemType && ` · ${issue.problemType}`} · {formatDate(issue.createdAt)}
      </p>
      <p className="pre">{issue.description}</p>

      <div className="grid-3">
        <label className="field">
          <span>Status</span>
          <select value={issue.status} onChange={update("status")} disabled={busy}>
            {meta.statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select value={issue.priority} onChange={update("priority")} disabled={busy}>
            {meta.priorities.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Department</span>
          <select value={issue.department} onChange={update("department")} disabled={busy}>
            {meta.departments.map((d) => <option key={d.slug}>{d.name}</option>)}
          </select>
        </label>
      </div>

      {issue.ai?.summary && (
        <div className="ai-suggestion">
          <p><strong>AI summary:</strong> {issue.ai.summary}</p>
        </div>
      )}

      <Responses responses={issue.responses} />

      <form onSubmit={sendReply} className="reply-form">
        <label className="field">
          <span>Reply to the student</span>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={4} maxLength={4000} required />
        </label>
        <div className="row gap wrap">
          <button className="btn btn-primary" disabled={busy || !reply.trim()}>Send reply</button>
          {meta.aiEnabled && (
            <button type="button" className="btn btn-ai" onClick={assist} disabled={aiBusy}>
              <FaMagic /> {aiBusy ? "Drafting…" : "Summarise & draft reply"}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
            <FaTrash /> Delete
          </button>
        </div>
      </form>
    </div>
  );
}

const AdminDashboard = () => {
  const { meta, error: metaError } = useMeta();
  const [issues, setIssues] = useState(null);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("Open");
  const [department, setDepartment] = useState("");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");
  const [briefing, setBriefing] = useState("");
  const [briefingBusy, setBriefingBusy] = useState(false);

  const load = useCallback(() => {
    setError("");
    Promise.all([api("/issues"), api("/issues/stats")]).then(
      ([list, s]) => {
        setIssues(list);
        setStats(s);
      },
      (e) => setError(e.message)
    );
  }, []);

  useEffect(load, [load]);

  const replaceIssue = (updated) => setIssues((list) => list.map((i) => (i._id === updated._id ? { ...i, ...updated } : i)));
  const removeIssue = (id) => {
    setIssues((list) => list.filter((i) => i._id !== id));
    setOpenId(null);
  };

  const getBriefing = async () => {
    setBriefingBusy(true);
    try {
      setBriefing((await api("/ai/insights", { method: "POST" })).briefing);
    } catch (e) {
      setBriefing(`_${e.message}_`);
    } finally {
      setBriefingBusy(false);
    }
  };

  if (metaError) return <div className="page"><div className="alert alert-error">{metaError}</div></div>;

  const needle = q.trim().toLowerCase();
  const visible = (issues || []).filter(
    (i) =>
      (tab === "All" || (tab === "Open" ? ["Pending", "In Progress"].includes(i.status) : i.status === tab)) &&
      (!department || i.department === department) &&
      (!needle || `${i.title} ${i.description} ${i.problemType}`.toLowerCase().includes(needle))
  );
  const count = (s) => stats?.byStatus?.[s] || 0;
  const countFor = (t) =>
    !issues ? "" : t === "All" ? issues.length : t === "Open" ? count("Pending") + count("In Progress") : count(t);

  return (
    <div className="page wide">
      <div className="page-head">
        <h1>Admin dashboard</h1>
        <button className="btn btn-ghost" onClick={load}><FaSync /> Refresh</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}

      {stats && (
        <div className="stat-row">
          <div className="stat"><span>Pending</span><strong>{count("Pending")}</strong></div>
          <div className="stat"><span>In progress</span><strong>{count("In Progress")}</strong></div>
          <div className="stat"><span>Resolved</span><strong>{count("Resolved")}</strong></div>
          <div className="stat stat-alert"><span>Urgent (all time)</span><strong>{stats.byPriority?.Urgent || 0}</strong></div>
        </div>
      )}

      {meta?.aiEnabled && (
        <div className="card">
          <div className="row gap wrap">
            <h3 className="grow">AI briefing on open reports</h3>
            <button className="btn btn-ai" onClick={getBriefing} disabled={briefingBusy}>
              <FaMagic /> {briefingBusy ? "Analysing…" : briefing ? "Regenerate" : "Generate briefing"}
            </button>
          </div>
          {briefing && <Markdown text={briefing} />}
        </div>
      )}

      <div className="toolbar">
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
              {t} <span className="tab-count">{countFor(t)}</span>
            </button>
          ))}
        </div>
        <div className="filters">
          <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department">
            <option value="">All departments</option>
            {meta?.departments.map((d) => (
              <option key={d.slug} value={d.name}>{d.name} ({stats?.byDepartment?.[d.name] || 0})</option>
            ))}
          </select>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports…" aria-label="Search reports" />
        </div>
      </div>

      {!issues && !error && <p className="muted">Loading…</p>}
      {issues && visible.length === 0 && <div className="card center muted">No reports match these filters.</div>}

      <div className="issue-list">
        {visible.map((i) => (
          <article key={i._id} className={`card issue-card ${i.priority === "Urgent" ? "urgent" : ""}`}>
            <button className="issue-summary" onClick={() => setOpenId(openId === i._id ? null : i._id)} aria-expanded={openId === i._id}>
              <div>
                <h3>{i.title}</h3>
                <p className="muted small">
                  {i.department} · {formatDate(i.createdAt)} · {i.anonymous ? "Anonymous" : i.studentName || i.studentId}
                </p>
              </div>
              <div className="badges">
                <PriorityBadge priority={i.priority} />
                <StatusBadge status={i.status} />
              </div>
            </button>
            {openId === i._id && meta && (
              <IssueDetail issue={i} meta={meta} onChange={replaceIssue} onDelete={removeIssue} />
            )}
          </article>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
