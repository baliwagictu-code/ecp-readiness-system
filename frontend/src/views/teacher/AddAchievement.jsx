import "./AddAchievement.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AddAchievement() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    ppst: "",
    file: null,
    notes: "",
  });

  function handleChange(e) {
    const { name, value, type, files } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: type === "file" ? files[0] : value,
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    toast.success("Achievement saved!");
    // Later we send this to backend
    console.log(formData);

    navigate("/achievements");
  }

  return (
    <div className="add-ach-container">
      <h1>Add Achievement</h1>
      <p className="add-ach-subtitle">Upload certificates, trainings, or other accomplishments.</p>

      <form className="add-ach-form" onSubmit={handleSubmit}>
        <label>Achievement Title</label>
        <input
          type="text"
          name="title"
          className="input-field"
          placeholder="e.g., National Webinar on Literacy"
          required
          value={formData.title}
          onChange={handleChange}
        />

        <label>Category</label>
        <select name="category" className="input-field" required value={formData.category} onChange={handleChange}>
          <option value="">Select Category</option>
          <option value="Training">Training</option>
          <option value="LAC">LAC Session</option>
          <option value="Award">Award/Recognition</option>
          <option value="Research">Research</option>
        </select>

        <label>PPST Domain</label>
        <select name="ppst" className="input-field" required value={formData.ppst} onChange={handleChange}>
          <option value="">Select Domain</option>
          <option value="Domain 1">Domain 1: Content Knowledge</option>
          <option value="Domain 2">Domain 2: Learning Environment</option>
          <option value="Domain 3">Domain 3: Diversity of Learners</option>
          <option value="Domain 4">Domain 4: Curriculum</option>
          <option value="Domain 5">Domain 5: Assessment</option>
          <option value="Domain 6">Domain 6: Community Linkages</option>
          <option value="Domain 7">Domain 7: Personal Growth</option>
        </select>

        <label>Upload Certificate (PDF/JPG/PNG)</label>
        <input
          type="file"
          name="file"
          className="input-field"
          accept=".pdf,.jpg,.jpeg,.png"
          required
          onChange={handleChange}
        />

        <label>Notes (Optional)</label>
        <textarea
          name="notes"
          className="input-field textarea"
          placeholder="Additional details about this achievement..."
          value={formData.notes}
          onChange={handleChange}
        ></textarea>

        <button className="save-btn" type="submit">
          Save Achievement
        </button>
      </form>
    </div>
  );
}
