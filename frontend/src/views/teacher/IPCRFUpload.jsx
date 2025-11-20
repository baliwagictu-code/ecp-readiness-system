import "./IPCRFUpload.css";
import { useState } from "react";
import { toast } from "react-toastify";


export default function IPCRFUpload() {
  const [file, setFile] = useState(null);
  const [rating, setRating] = useState("");
  const [year, setYear] = useState("");
  const [notes, setNotes] = useState("");

  // Mock data — replace with backend later
  const ipcrfRecords = [
    { year: "2024", rating: "4.3", fileUrl: "#" },
    { year: "2023", rating: "4.2", fileUrl: "#" },
    { year: "2022", rating: "4.1", fileUrl: "#" },
  ];

  function handleSubmit(e) {
    e.preventDefault();

    if (!file) {
      toast.error("Please upload a file.");
      return;
    }
    if (!rating) {
      toast.error("Please enter a rating.");
      return;
    }
    if (!year) {
      toast.error("Please select a year.");
      return;
    }
    if (!notes) {
      toast.error("Please enter notes.");
      return;
    }
    // Later we send this to backend

    console.log({
      file,
      rating,
      year,
      notes
    });

    alert("IPCRF Uploaded Successfully!");
  }

  return (
    <div className="ipcrf-container">
      <h1>IPCRF Upload</h1>
      <p className="ipcrf-subtitle">Upload your IPCRF form and record your rating for tracking.</p>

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

        <label>IPCRF Rating (e.g. 4.5)</label>
        <input
          type="number"
          step="0.1"
          min="1"
          max="5"
          className="input-field"
          placeholder="Enter your rating"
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
          placeholder="Any remarks about this rating..."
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
            <th>School Year</th>
            <th>Rating</th>
            <th>File</th>
          </tr>
        </thead>

        <tbody>
          {ipcrfRecords.length === 0 ? (
            <tr>
              <td colSpan="3" className="empty-state">No IPCRF records yet.</td>
            </tr>
          ) : (
            ipcrfRecords.map((rec, index) => (
              <tr key={index}>
                <td>{rec.year}</td>
                <td>{rec.rating}</td>
                <td>
                  <a href={rec.fileUrl} target="_blank">View</a>
                </td>
              </tr>
            ))
          )}
        </tbody>

      </table>
    </div>
  );
}
