import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FaBars, FaSignOutAlt } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import Logo from "../assets/logo1.png";

const Navbar = ({ onMenu }) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <button className="icon-btn" onClick={onMenu} aria-label="Toggle departments menu">
        <FaBars />
      </button>
      <NavLink to="/" className="brand">
        <img src={Logo} alt="" />
        <span>IssueHub</span>
      </NavLink>
      <nav className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/report">Report</NavLink>
        <NavLink to="/my-reports">My reports</NavLink>
        <NavLink to="/faq">FAQ</NavLink>
        {isAdmin && <NavLink to="/admin">Dashboard</NavLink>}
      </nav>
      <div className="nav-user">
        <span className="nav-username" title={user.username}>
          {user.fullName || user.username}
          {isAdmin && <span className="badge badge-admin">Admin</span>}
        </span>
        <button className="btn btn-ghost" onClick={handleLogout}>
          <FaSignOutAlt /> <span className="hide-sm">Log out</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
