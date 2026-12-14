import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "../assets/logo1.png";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(username.trim(), password);
      const from = location.state?.from;
      navigate(from && from !== "/login" ? from : user.role === "admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <img src={Logo} alt="University logo" className="auth-logo" />
        <h1>Sign in to IssueHub</h1>
        <p className="muted">Report campus issues and track their progress.</p>
        {error && <div className="alert alert-error">{error}</div>}
        <label className="field">
          <span>Student ID or username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="s0000001234" autoComplete="username" required autoFocus />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="auth-footer">
          New here? <Link to="/register">Create a student account</Link>
        </p>
        <p className="auth-footer muted small">Forgot your password? Contact the IT Support help desk to reset it.</p>
      </form>
    </div>
  );
}

export default Login;
