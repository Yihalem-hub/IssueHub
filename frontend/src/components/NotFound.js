import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="page narrow center">
    <h1>Page not found</h1>
    <p className="muted">The page you're looking for doesn't exist.</p>
    <Link to="/" className="btn btn-primary">Go home</Link>
  </div>
);

export default NotFound;
