import MainLayout from "../layouts/MainLayout";

export default function ReadinessResult() {
  return (
    <MainLayout>
      <h1 style={{ color: "#1E4C8A" }}>Readiness Result</h1>

      <div className="card">
        <h2>Status: <span style={{ color: "#16A34A" }}>Qualified</span></h2>

        <p><strong>Total Score:</strong> 72 / 100</p>

        <hr />

        <p><strong>Education:</strong> 10 / 10</p>
        <p><strong>Training:</strong> 10 / 10</p>
        <p><strong>Experience:</strong> 10 / 10</p>
        <p><strong>Performance:</strong> 26 / 30</p>

        <hr />

        <h3>Recommendations</h3>
        <ul>
          <li>Attend 6 hours of assessment training</li>
          <li>Upload missing IPCRF indicators</li>
        </ul>
      </div>
    </MainLayout>
  );
}
