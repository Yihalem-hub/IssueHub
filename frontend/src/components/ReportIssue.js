import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaMagic } from "react-icons/fa";
import { api } from "../api";
import { useMeta } from "../hooks/useMeta";

const EMPTY = { title: "", problemType: "", description: "", department: "", priority: "Medium", anonymous: false };

const ReportIssue = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { meta, departments, error: metaError } = useMeta();
  const [form, setForm] = useState(EMPTY);
  const [suggestion, setSuggestion] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const fixedDept = departments.find((d) => d.slug === slug);

  useEffect(() => {
    if (fixedDept) setForm((f) => ({ ...f, department: fixedDept.name }));
  }, [fixedDept]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const suggest = async () => {
    setError("");
    setAiBusy(true);
    try {
      const s = await api("/ai/triage", { method: "POST", body: { description: form.description } });
      setSuggestion(s);
      setForm((f) => ({
        ...f,
        title: f.title || s.title,
        problemType: f.problemType || s.problemType,
        priority: s.priority,
        department: fixedDept ? f.department : s.department,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setAiBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.department) return setError("Please choose a department.");
    setBusy(true);
    try {
      const { issue } = await api("/issues", { method: "POST", body: form });
      setSubmitted(issue);
      setForm({ ...EMPTY, department: fixedDept?.name || "" });
      setSuggestion(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (metaError) return <div className="page narrow"><div className="alert alert-error">{metaError}</div></div>;
  if (slug && meta && !fixedDept) return <div className="page narrow"><h1>Unknown department</h1><Link to="/report">Report to any department</Link></div>;

  if (submitted) {
    return (
      <div className="page narrow center">
        <div className="card">
          <h1>Report submitted</h1>
          <p>
            "{submitted.title}" was sent to <strong>{submitted.department}</strong>
            {submitted.anonymous && " anonymously"}.
          </p>
          <div className="row gap center">
            <button className="btn btn-primary" onClick={() => navigate("/my-reports")}>Track my reports</button>
            <button className="btn btn-ghost" onClick={() => setSubmitted(null)}>Report another issue</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page narrow">
      <h1>Report an issue{fixedDept ? `: ${fixedDept.name}` : ""}</h1>
      {fixedDept && <p className="muted">{fixedDept.description}</p>}

      <form className="card form" onSubmit={submit}>
        {error && <div className="alert alert-error">{error}</div>}

        <label className="field">
          <span>What happened?</span>
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={6}
            maxLength={5000}
            required
            placeholder="Describe the problem: what, where, when, and how it affects you."
          />
        </label>

        {meta?.aiEnabled && (
          <div className="ai-row">
            <button type="button" className="btn btn-ai" onClick={suggest} disabled={aiBusy || form.description.trim().length < 15}>
              <FaMagic /> {aiBusy ? "Analysing…" : "Suggest with AI"}
            </button>
            <span className="muted small">Fills in the department, title and priority. Review before submitting.</span>
          </div>
        )}

        {suggestion && (
          <div className="ai-suggestion">
            <p>
              <strong>Suggested department:</strong> {suggestion.department}
              {fixedDept && suggestion.department !== fixedDept.name && (
                <> (you're reporting to {fixedDept.name}; <Link to="/report">switch to the general form</Link> to change it)</>
              )}
            </p>
            <p className="muted">{suggestion.reasoning}</p>
            {suggestion.missingDetails?.length > 0 && (
              <>
                <p><strong>Consider adding:</strong></p>
                <ul>{suggestion.missingDetails.map((d) => <li key={d}>{d}</li>)}</ul>
              </>
            )}
          </div>
        )}

        <label className="field">
          <span>Title</span>
          <input value={form.title} onChange={set("title")} maxLength={150} required placeholder="Short summary, e.g. Wi-Fi down in Library 2nd floor" />
        </label>

        <div className="grid-2">
          {!fixedDept && (
            <label className="field">
              <span>Department</span>
              <select value={form.department} onChange={set("department")} required>
                <option value="">Choose a department…</option>
                {departments.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            <span>Category <em>(optional)</em></span>
            <input value={form.problemType} onChange={set("problemType")} maxLength={100} placeholder="e.g. Network, Grading, Maintenance" />
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={form.priority} onChange={set("priority")}>
              {(meta?.priorities || ["Low", "Medium", "High", "Urgent"]).map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
        </div>

        <label className="checkbox">
          <input type="checkbox" checked={form.anonymous} onChange={set("anonymous")} />
          <span>Submit anonymously (staff won't see your name or student ID)</span>
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Submitting…" : "Submit report"}
        </button>
      </form>
    </div>
  );
};

export default ReportIssue;
