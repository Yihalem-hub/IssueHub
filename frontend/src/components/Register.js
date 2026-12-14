import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "../assets/logo1.png";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", fullName: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^s\d{10}$/i.test(form.username.trim())) return setError('Student ID must look like "s0000001234".');
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      const { confirm, ...fields } = form;
      await register({ ...fields, username: fields.username.trim() });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <img src={Logo} alt="University logo" className="auth-logo" />
        <h1>Create your account</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <label className="field">
          <span>Student ID</span>
          <input value={form.username} onChange={set("username")} placeholder="s0000001234" autoComplete="username" required />
        </label>
        <label className="field">
          <span>Full name</span>
          <input value={form.fullName} onChange={set("fullName")} autoComplete="name" />
        </label>
        <label className="field">
          <span>University email <em>(optional)</em></span>
          <input type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" minLength={8} required />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" required />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
        <p className="auth-footer">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
