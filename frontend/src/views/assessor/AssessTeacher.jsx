// src/views/assessor/AssessTeacher.jsx
import { useState } from "react";
import RatingRow from "../../components/RatingRow";
import "./AssessTeacher.css";
import { toast } from "react-toastify";
import { useParams, useNavigate } from "react-router-dom";

// minimal indicator lists (you can expand)
const COI_INDICATORS = [
  { key: "coi1", label: "Lesson delivery & clarity" },
  { key: "coi2", label: "Classroom management" },
  { key: "coi3", label: "Use of assessment & feedback" }
];

const NCOI_INDICATORS = [
  { key: "ncoi1", label: "Lesson planning & preparation" },
  { key: "ncoi2", label: "Professional growth & reflection" },
  { key: "ncoi3", label: "Community engagement" }
];

export default function AssessTeacher() {
  const { id } = useParams();
  const navigate = useNavigate();

  // initial state
  const [coi, setCoi] = useState({});
  const [ncoi, setNcoi] = useState({});
  const [comments, setComments] = useState("");
  const [evidence, setEvidence] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function updateCoi(key, value) {
    setCoi(prev => ({ ...prev, [key]: value }));
  }
  function updateNcoi(key, value) {
    setNcoi(prev => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);

    // Basic validation: ensure at least one score present
    const hasCoi = Object.keys(coi).length === COI_INDICATORS.length;
    const hasNcoi = Object.keys(ncoi).length === NCOI_INDICATORS.length;

    if (!hasCoi || !hasNcoi) {
      toast.error("Please score all indicators before submitting.");
      setSubmitting(false);
      return;
    }

    // Mock API payload
    const payload = {
      teacherId: id,
      coi,
      ncoi,
      comments,
      // evidence file handling should be via form-data in real API
    };

    console.log("ASSESSMENT SUBMIT", payload);
    toast.success("Assessment submitted (mock).");

    // Simulate redirect
    setTimeout(() => {
      setSubmitting(false);
      navigate("/assessor/dashboard");
    }, 800);
  }

  return (
    <div className="assess-page">
      <h1>Assess Teacher</h1>
      <p className="subtitle">Teacher ID: {id}</p>

      <form className="assess-form" onSubmit={handleSubmit}>
        <section>
          <h3>Classroom Observable Indicators (COI)</h3>
          {COI_INDICATORS.map(ind => (
            <RatingRow
              key={ind.key}
              label={ind.label}
              value={coi[ind.key] || 0}
              onChange={(v) => updateCoi(ind.key, v)}
            />
          ))}
        </section>

        <section>
          <h3>Non-Classroom Observable Indicators (NCOI)</h3>
          {NCOI_INDICATORS.map(ind => (
            <RatingRow
              key={ind.key}
              label={ind.label}
              value={ncoi[ind.key] || 0}
              onChange={(v) => updateNcoi(ind.key, v)}
            />
          ))}
        </section>

        <label>Evidence (optional)</label>
        <input type="file" accept=".pdf,.jpg,.png" onChange={(e) => setEvidence(e.target.files[0])} />

        <label>Comments (optional)</label>
        <textarea value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Notes about the lesson, evidence, or recommendation" />

        <div style={{ marginTop: 12 }}>
          <button className="save-btn" type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Assessment"}
          </button>
        </div>
      </form>
    </div>
  );
}
