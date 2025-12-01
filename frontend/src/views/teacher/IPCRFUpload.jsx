import "./IPCRFUpload.css";
import { useState, useEffect } from "react";
import { toast } from "react-toastify";

export default function IPCRFUpload() {
  const [file, setFile] = useState(null);
  const [rating, setRating] = useState("");
  const [year, setYear] = useState("");
  const [notes, setNotes] = useState("");
  const [records, setRecords] = useState([]);

  const teacherId = localStorage.getItem("userId");

  useEffect(() => {
    if (!teacherId) {
      console.warn("No teacher ID found. Cannot fetch IPCRF.");
      return;
    }

    fetch(`http://localhost:5000/api/ipcrf/${teacherId}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setRecords(data);
        else setRecords([]);
      })
      .catch(() => setRecords([]));
  }, [teacherId]);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!file) return toast.error("Please upload a file.");
    if (!rating) return toast.error("Please enter a rating.");
    if (!year) return toast.error("Please select a year.");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("rating", rating);
    formData.append("year", year);
    formData.append("notes", notes);
    formData.append("teacher_id", teacherId);

    try {
      const res = await fetch("http://localhost:5000/api/ipcrf/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("IPCRF uploaded successfully!");
        setRecords((prev) => [data.record, ...prev]);
        setFile(null);
        setRating("");
        setYear("");
        setNotes("");
      } else {
        toast.error(data.message || "Upload failed.");
      }
    } catch (err) {
      toast.error("Server error. Try again later.");
    }
  }

  return (
    <div className="ipcrf-container">
      <h1>IPCRF Upload</h1>
      <p className="ipcrf-subtitle">
        Upload your IPCRF form and record your rating for tracking.
      </p>

      <form className="ipcrf-form" onSubmit={handleSubmit}>
        <label>School Year</label>
        <select
          className="input-field"
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">Select Year</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
          <option value="2023">2023</option>
          <option value="2022">2022</option>
        </select>

        <label>IPCRF Rating (e.g., 4.5)</label>
        <input
          type="number"
          step="0.1"
          min="1"
          max="5"
          className="input-field"
          placeholder="Enter rating"
          required
          value={rating}
          onChange={(e) => setRating(e.target.value)}
        />

        <label>Upload IPCRF File (PDF)</label>
        <input
          type="file"
          accept=".pdf"
          className="input-field"
          required
          onChange={(e) => setFile(e.target.files[0])}
        />

        <label>Notes (Optional)</label>
        <textarea
          className="input-field textarea"
          placeholder="Additional notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        ></textarea>

        <button className="save-btn" type="submit">
          Upload IPCRF
        </button>
      </form>

      <h2 className="records-title">Your IPCRF Records</h2>

      <table className="ipcrf-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Rating</th>
            <th>File</th>
          </tr>
        </thead>

        <tbody>
          {(records || []).length === 0 ? (
            <tr>
              <td colSpan="3" className="empty-state">
                No IPCRF records yet.
              </td>
            </tr>
          ) : (
            records.map((rec) => (
              <tr key={rec.id}>
                <td>{rec.year}</td>
                <td>{rec.rating}</td>
                <td>
                  <a href={`http://localhost:5000/${rec.file_path}`} target="_blank">
                    View
                  </a>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
