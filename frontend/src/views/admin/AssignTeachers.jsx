// src/views/admin/AssignTeachers.jsx
import "./AssignTeachers.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function AssignTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [assessors, setAssessors] = useState([]);

  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [selectedAssessor, setSelectedAssessor] = useState("");
  const [position, setPosition] = useState("");
  const [type, setType] = useState("");

  const positions = [
    "TI",
    "TII",
    "TIII",
    "TIV",
    "TV",
    "TVI",
    "TVII",
    "MTI",
    "MTII",
    "MTIII",
    "MTIV",
    "MTV",
  ];

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const token = localStorage.getItem("token");

      const t = await axios.get("http://localhost:5000/api/admin/teachers", {
        headers: { Authorization: `Bearer ${token}` }
      });

      const a = await axios.get("http://localhost:5000/api/admin/assessors", {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTeachers(t.data);
      setAssessors(a.data);

    } catch (err) {
      console.error("Error loading teacher/assessor list:", err);
      toast.error("Failed to fetch users.");
    }
  }

  async function assign() {
    if (!selectedTeacher || !selectedAssessor || !position || !type) {
      return toast.error("Please complete all fields.");
    }

    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "http://localhost:5000/api/assessments/assign",
        {
          teacher_id: selectedTeacher,
          assessor_id: selectedAssessor,
          position_applied: position,
          type
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      toast.success("Assessor assignment successful!");
      setSelectedTeacher("");
      setSelectedAssessor("");
      setPosition("");
      setType("");

    } catch (err) {
      console.error("Assign error:", err);
      toast.error("Assignment failed.");
    }
  }

  return (
    <div className="assign-teachers-container">
      <h1>Assign Teachers</h1>
      <p className="subtitle">Select a teacher and assign an assessor.</p>

      <div className="assign-form">

        {/* TEACHER SELECT */}
        <label>Teacher</label>
        <select
          value={selectedTeacher}
          onChange={(e) => setSelectedTeacher(e.target.value)}
        >
          <option value="">Select Teacher</option>
          {teachers.map(t => (
            <option key={t.id} value={t.id}>
              {t.email}
            </option>
          ))}
        </select>

        {/* ASSESSOR SELECT */}
        <label>Assessor</label>
        <select
          value={selectedAssessor}
          onChange={(e) => setSelectedAssessor(e.target.value)}
        >
          <option value="">Select Assessor</option>
          {assessors.map(a => (
            <option key={a.id} value={a.id}>
              {a.email}
            </option>
          ))}
        </select>

        {/* POSITION SELECT */}
        <label>Position Applied</label>
        <select value={position} onChange={(e) => setPosition(e.target.value)}>
          <option value="">Select Position</option>
          {positions.map((p, idx) => (
            <option key={idx} value={p}>
              {p}
            </option>
          ))}
        </select>

        {/* TYPE SELECT */}
        <label>Assessment Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Select Type</option>
          <option value="coi">COI (Classroom Observable)</option>
          <option value="ncoi">NCOI (Non-Classroom Observable)</option>
        </select>

        <button className="assign-btn" onClick={assign}>
          Assign
        </button>
      </div>
    </div>
  );
}

