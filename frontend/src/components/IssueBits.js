import React from "react";

export const StatusBadge = ({ status = "Pending" }) => (
  <span className={`badge badge-status-${status.replace(/\s+/g, "-").toLowerCase()}`}>{status}</span>
);

export const PriorityBadge = ({ priority = "Medium" }) => (
  <span className={`badge badge-priority-${priority.toLowerCase()}`}>{priority}</span>
);

export const formatDate = (d) =>
  new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export const Responses = ({ responses }) =>
  responses?.length ? (
    <div className="responses">
      {responses.map((r) => (
        <div key={r._id} className="response">
          <div className="response-head">
            <strong>{r.authorName || "Staff"}</strong>
            <span className="muted small">{formatDate(r.createdAt)}</span>
          </div>
          <p>{r.message}</p>
        </div>
      ))}
    </div>
  ) : null;
