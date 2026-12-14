import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { StatusBadge, PriorityBadge, Responses, formatDate } from "./IssueBits";

const MyIssues = () => {
  const [issues, setIssues] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api("/issues/mine").then(setIssues, (e) => setError(e.message));
  }, []);

  return (
    <div className="page">
      <div className="page-head">
        <h1>My reports</h1>
        <Link to="/report" className="btn btn-primary">New report</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {!issues && !error && <p className="muted">Loading…</p>}
      {issues?.length === 0 && (
        <div className="card center">
          <p>You haven't reported any issues yet.</p>
          <Link to="/report" className="btn btn-primary">Report an issue</Link>
        </div>
      )}
      <div className="issue-list">
        {issues?.map((i) => (
          <article key={i._id} className="card issue-card">
            <button className="issue-summary" onClick={() => setOpenId(openId === i._id ? null : i._id)} aria-expanded={openId === i._id}>
              <div>
                <h3>{i.title}</h3>
                <p className="muted small">
                  {i.department} · {formatDate(i.createdAt)}
                  {i.anonymous && " · anonymous"}
                  {i.responses?.length > 0 && ` · ${i.responses.length} repl${i.responses.length === 1 ? "y" : "ies"}`}
                </p>
              </div>
              <div className="badges">
                <PriorityBadge priority={i.priority} />
                <StatusBadge status={i.status} />
              </div>
            </button>
            {openId === i._id && (
              <div className="issue-body">
                <p className="pre">{i.description}</p>
                <Responses responses={i.responses} />
                {!i.responses?.length && <p className="muted small">No replies from staff yet.</p>}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};

export default MyIssues;
