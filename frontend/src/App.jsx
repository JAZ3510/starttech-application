import { useCallback, useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";

// Relative path: served through the same CloudFront domain, so no mixed-content issues.
const API_BASE = "/api/v1";

function StatusCard({ icon, title, description, state }) {
  const label = { ok: "OK", down: "Down", checking: "Checking" }[state];
  return (
    <div className="card">
      <div className="card-head">
        <span className="card-icon">{icon}</span>
        <h3>{title}</h3>
      </div>
      <div className="status-row">
        <span className={`dot ${state}`} />
        <span className={`badge ${state}`}>{label}</span>
      </div>
      <p className="muted">{description}</p>
    </div>
  );
}

function SystemHealth() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [auto, setAuto] = useState(true);
  const [checkedAt, setCheckedAt] = useState("");

  const check = useCallback(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setError(false);
      })
      .catch(() => {
        setData(null);
        setError(true);
      })
      .finally(() => setCheckedAt(new Date().toLocaleTimeString("en-GB")));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (!auto) return undefined;
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [auto, check]);

  const stateOf = (ok) => (data === null && !error ? "checking" : ok ? "ok" : "down");
  const api = stateOf(!error && data?.status === "ok");
  const mongo = stateOf(!error && data?.mongo_configured === true);
  const redis = stateOf(!error && data?.redis_reachable === true);

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>System Health</h2>
          <p className="muted">Monitor the status of backend services</p>
        </div>
        <button className="btn" onClick={check}>
          &#8635; Refresh
        </button>
      </div>

      <div className="panel toggle-row">
        <div>
          <strong>Auto-refresh</strong>
          <p className="muted">Automatically check status every 30 seconds</p>
        </div>
        <label className="switch">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          <span className="slider" />
        </label>
      </div>

      <p className="muted small">Last checked: {checkedAt || "..."}</p>

      <div className="grid">
        <StatusCard
          icon="&#9881;"
          title="Backend API"
          description="Go service running on Amazon EKS behind the load balancer"
          state={api}
        />
        <StatusCard
          icon="&#128451;"
          title="MongoDB"
          description="Primary database for storing users and todos"
          state={mongo}
        />
        <StatusCard
          icon="&#9889;"
          title="Redis Cache"
          description="Cache for username availability checks"
          state={redis}
        />
      </div>
    </section>
  );
}

function About() {
  return (
    <section>
      <div className="page-head">
        <div>
          <h2>About</h2>
          <p className="muted">How this application is deployed</p>
        </div>
      </div>
      <div className="panel">
        <ul className="plain">
          <li>Frontend: React, hosted on S3 and served by CloudFront</li>
          <li>Backend: Go API on Amazon EKS, exposed through an Application Load Balancer</li>
          <li>Data: MongoDB Atlas and Amazon ElastiCache for Redis</li>
          <li>Delivery: GitHub Actions pipelines with security scanning</li>
        </ul>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <div className="shell">
      <header className="topbar">
        <h1>StartTech</h1>
        <nav>
          <NavLink to="/" end>
            System Health
          </NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<SystemHealth />} />
          <Route path="/dashboard" element={<SystemHealth />} />
          <Route path="/profile" element={<About />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </main>
    </div>
  );
}
