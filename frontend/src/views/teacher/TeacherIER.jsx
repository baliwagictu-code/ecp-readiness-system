import "./TeacherIER.css";
import { useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import MainLayout from "../layouts/MainLayout";

const ierData = {
  name: "Juan Dela Cruz",
  position: "Teacher II",
  targetPosition: "Master Teacher I",
  readinessScore: 62,
  ipcrfRating: "4.3",
  achievementsCompleted: "12 / 20",
  ppstIndicators: "18 / 24",
  overallDecision: "Needs Improvement",
  recommendations: [
    "Add more PPST-aligned achievements.",
    "Upload missing certificates for Domain 4.",
    "Participate in at least 1 more LAC session."
  ],
  documents: [
    { name: "Certificate of Employment", status: "✔ Submitted" },
    { name: "Performance Ratings (3 yrs)", status: "✔ Submitted" },
    { name: "Reclassification Form (RFTP)", status: "✖ Missing" },
    { name: "TOR & Diploma", status: "✔ Submitted" },
    { name: "Service Record & Latest Appointment", status: "✖ Incomplete" },
    { name: "PDS (CS Form 212)", status: "✔ Submitted" }
  ]
};

export default function TeacherIER() {
  const pdfRef = useRef(null);

  const exportToPDF = async () => {
    const canvas = await html2canvas(pdfRef.current, { scale: 2 });
    const img = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;

    pdf.addImage(img, "PNG", 0, 0, width, height);
    pdf.save(`IER_${ierData.name.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <MainLayout>
      <div className="teacher-ier-container">

        <div className="debug-visible">IER PAGE LOADED</div>

        <div ref={pdfRef} className="teacher-ier-export">

          <h1 className="tier-title">Initial Evaluation Result (IER)</h1>
          <p className="tier-subtitle">
            Reviewed by the School/Human Resource Committee
          </p>

          {/* Teacher Info */}
          <div className="tier-card">
            <h2>Teacher Information</h2>
            <p><strong>Name:</strong> {ierData.name}</p>
            <p><strong>Current Position:</strong> {ierData.position}</p>
            <p><strong>Target Position:</strong> {ierData.targetPosition}</p>
          </div>

          {/* Summary */}
          <div className="tier-grid">
            <div className="tier-card">
              <h3>Readiness Score</h3>
              <p className="tier-value">{ierData.readinessScore}%</p>
            </div>
            <div className="tier-card">
              <h3>IPCRF Rating</h3>
              <p className="tier-value">{ierData.ipcrfRating}</p>
            </div>
            <div className="tier-card">
              <h3>Achievements</h3>
              <p className="tier-value">{ierData.achievementsCompleted}</p>
            </div>
            <div className="tier-card">
              <h3>PPST Indicators</h3>
              <p className="tier-value">{ierData.ppstIndicators}</p>
            </div>
          </div>

          {/* Documents */}
          <h2 className="section-title">Document Status</h2>
          <div className="tier-doc-list">
            {ierData.documents.map((doc, i) => (
              <div className="tier-doc-item" key={i}>
                <span>{doc.name}</span>
                <span className={doc.status.includes("✔") ? "status-good" : "status-bad"}>
                  {doc.status}
                </span>
              </div>
            ))}
          </div>

          {/* Final Decision */}
          <div className="tier-final-box">
            <h2>Evaluation Result</h2>
            <p className="tier-decision">{ierData.overallDecision}</p>
          </div>

          {/* Recommendations */}
          <h2 className="section-title">Recommendations</h2>
          <ul className="tier-list">
            {ierData.recommendations.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>

        </div>

        <button className="tier-btn" onClick={exportToPDF}>
          Download PDF
        </button>

      </div>
    </MainLayout>
  );
}
