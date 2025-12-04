// src/views/assessor/AssessTeacher.jsx
import { useState, useEffect } from "react";
import RatingRow from "../../components/RatingRow";
import "./AssessTeacher.css";
import { toast } from "react-toastify";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

export default function AssessTeacher() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const type = searchParams.get("type");
  const [position, setPosition] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [indicators, setIndicators] = useState([]);

  const [scores, setScores] = useState({});
  const [comments, setComments] = useState("");

  useEffect(() => {
    loadAssignment();
  }, []);

  async function loadAssignment() {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:5000/api/assessments/assignment/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const pos = res.data.position_applied;
      const teacher = res.data.teacher_email;

      setPosition(pos);
      setTeacherName(teacher);

      loadIndicators(pos);

    } catch (err) {
      toast.error("Failed to load assignment.");
    }
  }

  async function loadIndicators(pos) {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/api/assessments/indicators?position=${encodeURIComponent(
          pos
        )}&type=${type}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setIndicators(res.data);

    } catch (err) {
      toast.error("Failed to load indicators.");
    }
  }

  function updateScore(code, value) {
    setScores(prev => ({ ...prev, [code]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = {
      scores: indicators.map(ind => ({
        indicator_key: ind.indicator_code,
        indicator_label: ind.indicator_label,
        score: scores[ind.indicator_code] || 0
      })),
      comments
    };

    try {
      await axios.post(
        `http://localhost:5000/api/assessments/assignment/${id}/observation/submit`,
        payload,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      toast.success("Assessment submitted!");
      navigate("/assessor/dashboard");

    } catch (err) {
      toast.error("Submission failed.");
    }
  }

  return (
    <div className="assess-page">
      <h1>Assessment — {type.toUpperCase()}</h1>
      <p className="subtitle">Teacher: {teacherName}</p>
      <p className="subtitle">Position Applied: {position}</p>

      <form className="assess-form" onSubmit={handleSubmit}>
        {indicators.map(ind => (
          <RatingRow
            key={ind.indicator_code}
            label={`${ind.indicator_code} — ${ind.indicator_label}`}
            value={scores[ind.indicator_code] || 0}
            onChange={(v) => updateScore(ind.indicator_code, v)}
          />
        ))}

        <textarea
          placeholder="Additional comments..."
          value={comments}
          onChange={(e) => setComments(e.target.value)}
        />

        <button className="save-btn" type="submit">Submit Assessment</button>
      </form>
    </div>
  );
}
