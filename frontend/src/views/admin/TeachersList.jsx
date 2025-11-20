import "./TeachersList.css";
import { Link } from "react-router-dom";

// Mock teacher data
const teachers = [
  { id: 1, name: "Juan Dela Cruz", position: "Teacher II", readiness: 62 },
  { id: 2, name: "Maria Santos", position: "Teacher I", readiness: 48 },
  { id: 3, name: "Ana Reyes", position: "Master Teacher I", readiness: 91 },
];

export default function TeachersList() {
  return (
    <div className="admin-teacherlist-container">

      <h1>Teachers</h1>
      <p className="subtitle">Manage teachers and view their promotion readiness</p>

      <table className="teacherlist-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Position</th>
            <th>Readiness</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {teachers.length === 0 ? (
            <tr>
              <td colSpan="4" className="empty-state">No teachers found.</td>
            </tr>
          ) : (
            teachers.map(t => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.position}</td>
                <td>{t.readiness}%</td>
                <td>
                  <Link to={`/admin/teacher/${t.id}`} className="view-btn">
                    View Details
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>

      </table>

    </div>
  );
}
