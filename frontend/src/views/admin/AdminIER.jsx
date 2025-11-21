import "./AdminIER.css";
import { useParams } from "react-router-dom";
import { useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// ------------------------------
// MOCK DATA (Replace later)
// ------------------------------
const ierData = {
  name: "Juan Dela Cruz",
  position: "Teacher II",
  targetPosition: "Master Teacher I",
  readinessScore: 62,
  ipcrfRating: "4.3 (Meets Requirement)",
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

// ------------------------------

export default function AdminIER() {
  const { id } = useParams();

  const pdfRef = useRef(null);

  // ------------------------------
  // PDF EXPORT FUNCTION
  // ------------------------------
  const exportToPDF = async () => {
    const element = pdfRef.current;

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);

    pdf.save(`IER_${ierData.name.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="ier-container">

      {/* CONTENT TO EXPORT */}
      <div ref={pdfRef} className="ier-export-area">

        <h1 className="ier-title">Initial Evaluation Result (IER)</h1>
        <p className="ier-subtitle">Teacher: {ierData.name}</p>

        {/* Teacher Info */}
        <div className="ier-card">
          <h2>Teacher Information</h2>
          <p><strong>Name:</strong> {ierData.name}</p>
          <p><strong>Current Position:</strong> {ierData.position}</p>
          <p><strong>Target Position:</strong> {ierData.targetPosition}</p>
        </div>

        {/* IER Summary */}
        <div className="ier-grid">
          <div className="ier-card">
            <h3>Readiness Score</h3>
            <p className="ier-value">{ierData.readinessScore}%</p>
          </div>

          <div className="ier-card">
            <h3>IPCRF Rating</h3>
            <p className="ier-value">{ierData.ipcrfRating}</p>
          </div>

          <div className="ier-card">
            <h3>Achievements</h3>
            <p className="ier-value">{ierData.achievementsCompleted}</p>
          </div>

          <div className="ier-card">
            <h3>PPST Indicators</h3>
            <p className="ier-value">{ierData.ppstIndicators}</p>
          </div>
        </div>

        {/* Documents */}
        <h2 className="section-title">Document Validation</h2>
        <div className="ier-doc-list">
          {ierData.documents.map((doc, index) => (
            <div key={index} className="ier-doc-item">
              <span>{doc.name}</span>
              <span className={doc.status.includes("✔") ? "status-good" : "status-bad"}>
                {doc.status}
              </span>
            </div>
          ))}
        </div>

        {/* Final Decision */}
        <div className="ier-final">
          <h2>Final Evaluation Decision</h2>
          <p className="decision-text">{ierData.overallDecision}</p>
        </div>

        {/* Recommendations */}
        <h2 className="section-title">Recommendations</h2>
        <ul className="ier-list">
          {ierData.recommendations.map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
        </ul>

      </div>

      {/* EXPORT BUTTON */}
      <button className="ier-btn" onClick={exportToPDF}>
        Export as PDF
      </button>

    </div>
  );
}
