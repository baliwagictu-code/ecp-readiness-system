import "./AssignedTeachers.css";
import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AssignedTeachers() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);

  useEffect(() => {
    loadAssignments();
  }, []);

  async function loadAssignments() {
    try {
      const assessorId = localStorage.getItem("userId");

      const res = await axios.get(
        `http://localhost:5000/api/assessments/assessor/${assessorId}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setAssignments(res.data);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="assigned-container">

      <h1>Assigned Teachers</h1>
      <p className="subtitle">Teachers assigned to you for assessment</p>

      <div className="assign-list">
        {assignments.length === 0 ? (
          <div className="empty-box">No assigned teachers yet.</div>
        ) : (
          assignments.map((a) => (
            <div key={a.id} className="assign-card">

              <div>
                <h3>{a.teacher_email}</h3>
                <p>{a.position_applied}</p>
                <p className="meta">Type: {a.type.toUpperCase()}</p>
                <p className="meta">
                  Assigned on: {new Date(a.created_at).toLocaleString()}
                </p>
              </div>

              <div>
                <button
                  className="go-btn"
                  onClick={() =>
                    navigate(`/assessor/assess/${a.id}?type=${a.type}`)
                  }
                >
                  {a.status === "completed" ? "Review" : "Assess"}
                </button>
              </div>

            </div>
          ))
        )}
      </div>
    </div>
  );
}
