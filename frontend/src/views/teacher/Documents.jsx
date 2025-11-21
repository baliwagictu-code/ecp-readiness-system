import "./Documents.css";
import { useState } from "react";
import { toast } from "react-toastify";

export default function Documents() {
  const [files, setFiles] = useState({
    employment: null,
    ratings: [],
    rftp: null,
    torDiploma: null,
    serviceRecord: null,
    pds: null,
  });

  function handleSingleUpload(e, key) {
    setFiles(prev => ({ ...prev, [key]: e.target.files[0] }));
    toast.success("File selected.");
  }

  function handleMultipleUpload(e) {
    setFiles(prev => ({ ...prev, ratings: [...e.target.files] }));
    toast.success("Performance ratings selected.");
  }

  function handleSubmit(e) {
    e.preventDefault();
    toast.success("Documents submitted for review!");
  }

  return (
    <div className="documents-container">
      <h1>Required Documents</h1>
      <p className="subtitle">Upload all required files for ECP Evaluation</p>

      <form className="documents-form" onSubmit={handleSubmit}>

        {/* Certificate of Employment */}
        <label>Certificate of Employment</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleSingleUpload(e, "employment")}
        />

        {/* Performance Ratings (up to 3) */}
        <label>Performance Ratings (upload up to 3)</label>
        <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleMultipleUpload}
        />

        {/* RFTP */}
        <label>Reclassification Form for Teaching Position (RFTP)</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleSingleUpload(e, "rftp")}
        />

        {/* TOR + Diploma */}
        <label>TOR + Diploma</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleSingleUpload(e, "torDiploma")}
        />

        {/* Service Record and Appointment */}
        <label>Service Record + Latest Appointment</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleSingleUpload(e, "serviceRecord")}
        />

        {/* PDS */}
        <label>PDS (CS Form 212, Revised 2025)</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleSingleUpload(e, "pds")}
        />

        <button className="submit-btn" type="submit">
          Submit Documents
        </button>
      </form>
    </div>
  );
}
