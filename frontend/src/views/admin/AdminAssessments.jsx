import "./AdminAssessments.css";
import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function AdminAssessments() {
  const [observations, setObservations] = useState([]);

  useEffect(() => {
    loadObservations();
  }, []);

  async function loadObservations() {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/assessments/admin/observations",
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        }
      );
      setObservations(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load observations.");
    }
  }

  async function handleApprove(id) {
    try {
      await axios.put(
        `http://localhost:5000/api/assessments/observation/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      toast.success("Observation approved.");
      loadObservations();

    } catch (err) {
      console.error(err);
      toast.error("Approve failed.");
    }
  }

  async function handleReject(id) {
    const admin_notes = prompt("Reason for rejection:");

    if (!admin_notes) return toast.error("Rejection note required.");

    try {
      await axios.put(
        `http://localhost:5000/api/assessments/observation/${id}/reject`,
        { admin_notes },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      toast.success("Observation rejected.");
      loadObservations();

    } catch (err) {
      console.error(err);
      toast.error("Reject failed.");
    }
  }

  return (
    <div className="admin-review-container">

      <h1>Assessment Review</h1>
      <p className="subtitle">Review submitted COI / NCOI observations</p>

      <table className="review-table">
        <thead>
          <tr>
            <th>Teacher</th>
            <th>Assessor</th>
            <th>Type</th>
            <th>Position Applied</th>
            <th>Final Score</th>
            <th>Status</th>
            <th>Evidence</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {observations.length === 0 ? (
            <tr>
              <td colSpan="8" className="empty">
                No submitted assessments yet.
              </td>
            </tr>
          ) : (
            observations.map((o) => (
              <tr key={o.id}>
                <td>{o.teacher_email}</td>
                <td>{o.assessor_email}</td>
                <td>{o.type.toUpperCase()}</td>
                <td>{o.position_applied}</td>
                <td>{o.final_score ?? "-"}</td>
                <td className={`status ${o.status}`}>{o.status.toUpperCase()}</td>

                <td>
                  {o.evidence_link ? (
                    <a href={o.evidence_link} target="_blank">View</a>
                  ) : (
                    "-"
                  )}
                </td>

                <td>
                  {o.status === "submitted" ? (
                    <>
                      <button
                        className="approve-btn"
                        onClick={() => handleApprove(o.id)}
                      >
                        Approve
                      </button>

                      <button
                        className="reject-btn"
                        onClick={() => handleReject(o.id)}
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <span className="done">{o.status.toUpperCase()}</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>

      </table>
    </div>
  );
}
