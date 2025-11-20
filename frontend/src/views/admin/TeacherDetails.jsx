import "./TeacherDetails.css";
import { useParams } from "react-router-dom";

// Mock data — will connect to backend later
const teacherData = {
  1: {
    name: "Juan Dela Cruz",
    position: "Teacher II",
    readiness: 62,
    achievements: [
      { id: 1, title: "National Webinar", status: "Pending" },
      { id: 2, title: "LAC Session 4", status: "Approved" }
    ],
    ipcrf: [
      { year: "2024", rating: 4.3, status: "Pending" },
      { year: "2023", rating: 4.2, status: "Approved" }
    ]
  }
};

export default function TeacherDetails() {
  const { id } = useParams();
  const teacher = teacherData[id];

  if (!teacher) {
    return (
      <div className="admin-teacherdetails-container">
        <p>Teacher not found.</p>
      </div>
    );
  }

  return (
    <div className="admin-teacherdetails-container">

      <h1>{teacher.name}</h1>
      <p className="subtitle">{teacher.position}</p>

      {/* Readiness Card */}
      <div className="readiness-card">
        <h3>Readiness Score</h3>
        <p className="readiness-value">{teacher.readiness}%</p>
      </div>

      {/* Achievements */}
      <h2 className="section-title">Achievements</h2>
      <div className="detail-table">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {teacher.achievements.length === 0 ? (
              <tr><td colSpan="3" className="empty-state">No achievements submitted.</td></tr>
            ) : (
              teacher.achievements.map(a => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.status}</td>
                  <td>
                    {a.status === "Pending" && (
                      <button className="approve-btn">Approve</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>

        </table>
      </div>

      {/* IPCRF */}
      <h2 className="section-title">IPCRF Ratings</h2>
      <div className="detail-table">
        <table>
          <thead>
            <tr>
              <th>Year</th>
              <th>Rating</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {teacher.ipcrf.length === 0 ? (
              <tr><td colSpan="4" className="empty-state">No IPCRF submitted.</td></tr>
            ) : (
              teacher.ipcrf.map((i, index) => (
                <tr key={index}>
                  <td>{i.year}</td>
                  <td>{i.rating}</td>
                  <td>{i.status}</td>
                  <td>
                    {i.status === "Pending" && (
                      <button className="approve-btn">Approve</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>

        </table>
      </div>

    </div>
  );
}
