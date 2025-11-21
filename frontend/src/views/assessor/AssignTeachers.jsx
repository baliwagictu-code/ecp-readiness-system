import "./AssignTeachers.css";
import { Link } from "react-router-dom";

export default function AssignTeachers() {
  // Mock data — replace with backend later
  const assignedTeachers = [
    { id: 1, name: "Juan Dela Cruz", position: "Teacher II", readiness: 62 },
    { id: 2, name: "Maria Santos", position: "Teacher I", readiness: 48 },
    { id: 3, name: "Ana Reyes", position: "Master Teacher I", readiness: 91 },
  ];

  return (
    <div className="assessor-assign-container">

      <h1>Assigned Teachers</h1>
      <p className="subtitle">Teachers assigned to you for evaluation</p>

      {assignedTeachers.length === 0 ? (
        <div className="empty-box">
          <p>No assigned teachers yet.</p>
        </div>
      ) : (
        <table className="assign-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Position</th>
              <th>Readiness</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {assignedTeachers.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.position}</td>
                <td>{t.readiness}%</td>
                <td>
                  <Link to={`/assessor/assess/${t.id}`} className="assign-btn">
                    Assess
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
