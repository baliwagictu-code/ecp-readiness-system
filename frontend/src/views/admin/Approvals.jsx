import "./Approvals.css";

export default function Approvals() {
  
  // Mock data (replace later with backend)
  const pendingAchievements = [
    { id: 1, teacher: "Juan Dela Cruz", title: "National Literacy Webinar" },
    { id: 2, teacher: "Maria Santos", title: "ICT Training Level 3" }
  ];

  const pendingIPCRF = [
    { id: 1, teacher: "Ana Reyes", year: "2024", rating: 4.3 },
    { id: 2, teacher: "Mark Lopez", year: "2023", rating: 4.1 }
  ];

  return (
    <div className="admin-approvals-container">

      <h1>Approvals</h1>
      <p className="subtitle">Review and validate pending submissions.</p>

      {/* Pending Achievements Section */}
      <h2 className="section-title">Pending Achievements</h2>
      <div className="approval-list">
        {pendingAchievements.map((item) => (
          <div key={item.id} className="approval-card">
            <p>
              <strong>{item.teacher}</strong> submitted an achievement:
            </p>
            <p className="approval-title">{item.title}</p>

            <button className="approve-btn">Approve</button>
          </div>
        ))}
      </div>

      {/* Pending IPCRF Section */}
      <h2 className="section-title">Pending IPCRF Ratings</h2>
      <div className="approval-list">
        {pendingIPCRF.map((item) => (
          <div key={item.id} className="approval-card">
            <p>
              <strong>{item.teacher}</strong> submitted IPCRF:
            </p>
            <p className="approval-title">
              SY {item.year} — Rating: <strong>{item.rating}</strong>
            </p>

            <button className="approve-btn">Approve</button>
          </div>
        ))}
      </div>

    </div>
  );
}
