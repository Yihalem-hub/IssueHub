import React from "react";
import { Link } from "react-router-dom";
import { FaUniversity, FaHandsHelping, FaQuestionCircle, FaMagic } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useMeta } from "../hooks/useMeta";

const HomePage = () => {
  const { user, isAdmin } = useAuth();
  const { meta } = useMeta();
  const name = user.fullName?.split(" ")[0] || user.username;

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-overlay">
          <h1>Welcome, {name}</h1>
          <p>Report campus issues in seconds, and follow them until they're resolved.</p>
          <div className="hero-actions">
            <Link to="/report" className="btn btn-primary btn-lg">Report an issue</Link>
            <Link to={isAdmin ? "/admin" : "/my-reports"} className="btn btn-light btn-lg">
              {isAdmin ? "Open dashboard" : "Track my reports"}
            </Link>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="feature-item">
          <FaMagic className="feature-icon" />
          <h3>AI-assisted reporting</h3>
          <p>
            {meta?.aiEnabled
              ? "Describe the problem in your own words. The assistant suggests the right department, a title and a priority."
              : "Pick a department and describe your problem; it goes straight to the right team."}
          </p>
        </div>
        <div className="feature-item">
          <FaUniversity className="feature-icon" />
          <h3>Direct to the department</h3>
          <p>Reports go straight to the responsible office, and you can stay anonymous.</p>
        </div>
        <div className="feature-item">
          <FaHandsHelping className="feature-icon" />
          <h3>Track progress</h3>
          <p>See status changes and staff replies under "My reports".</p>
        </div>
        <div className="feature-item">
          <FaQuestionCircle className="feature-icon" />
          <h3>Help when you need it</h3>
          <p>Browse the <Link to="/faq">FAQ</Link> or ask the assistant in the corner.</p>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
