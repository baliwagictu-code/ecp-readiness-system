// src/views/assessor/ScoreCOI.jsx
import "./ScoreCOI.css";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

export default function ScoreCOI() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);

  useEffect(() => {
    loadAssignments();
  }, []);

  async function loadAssignments() {
    try {
      const assessorId = localStorage.getItem("userId");
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:5000/api/assessments/assessor/${assessorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setAssignments(res.data);

    } catch (err) {
      console.error("Error loading assignments:", err);
    }
  }

  return (
    <div className="scorecoi-container">
      <h1>Assigned Teachers</h1>
      <p className="scorecoi-subtitle">Select a teacher to begin assessment</p>

      <div className="scorecoi-list">
        {assignments.map(a => (
          <div className="scorecoi-card" key={a.id}>
            <div className="scorecoi-info">
              <h3>{a.teacher_email}</h3>
              <p>{a.position_applied}</p>
            </div>a

            <button
              className="score-btn"
              onClick={() => navigate(`/assessor/assess/${a.id}?type=${a.type}`)}
            >
              Assess ({a.type.toUpperCase()})
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
