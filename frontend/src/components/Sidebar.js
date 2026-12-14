import React from "react";
import { NavLink } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import { useMeta } from "../hooks/useMeta";

const Sidebar = ({ open, onClose }) => {
  const { departments } = useMeta();
  return (
    <>
      <div className={`backdrop ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`} aria-hidden={!open}>
        <div className="sidebar-head">
          <h3>Departments</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close menu">
            <FaTimes />
          </button>
        </div>
        <ul>
          {departments.map((d) => (
            <li key={d.slug}>
              <NavLink to={`/report/${d.slug}`} className="department-link" title={d.description}>
                {d.name}
              </NavLink>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
};

export default Sidebar;
