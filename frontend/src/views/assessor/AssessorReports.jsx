import "./AssessorReports.css";

export default function AssessorReports() {

  // Mock data — will be replaced by backend
  const reports = [
    {
      id: 1,
      name: "Juan Dela Cruz",
      score: "85%",
      date: "Feb 22, 2025",
      pdf: "#",
    },
    {
      id: 2,
      name: "Maria Santos",
      score: "77%",
      date: "Feb 20, 2025",
      pdf: "#",
    },
  ];

  return (
    <div className="assessor-reports-container">

      <h1>Evaluation Reports</h1>
      <p className="subtitle">Summary of all accomplished evaluations</p>

      {reports.length === 0 ? (
        <div className="empty-box">
          <p>No reports generated yet.</p>
        </div>
      ) : (
        <table className="reports-table">
          <thead>
            <tr>
              <th>Teacher</th>
              <th>Final Score</th>
              <th>Date Evaluated</th>
              <th>IER File</th>
            </tr>
          </thead>

          <tbody>
            {reports.map((rep) => (
              <tr key={rep.id}>
                <td>{rep.name}</td>
                <td>{rep.score}</td>
                <td>{rep.date}</td>
                <td>
                  <a href={rep.pdf} className="view-pdf" target="_blank">
                    View PDF
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

    </div>
  );
}
