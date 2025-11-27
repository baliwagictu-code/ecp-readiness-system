import "./Documents.css";
import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function Documents() {
  const token = localStorage.getItem("token");

  const [docTypes, setDocTypes] = useState([]);
  const [existingDocs, setExistingDocs] = useState([]);
  const [driveLinks, setDriveLinks] = useState({});

  // Load document types + teacher submissions
  useEffect(() => {
    async function loadData() {
      try {
        const typeRes = await axios.get("http://localhost:5000/api/document-types");
        setDocTypes(typeRes.data);

        const docRes = await axios.get("http://localhost:5000/api/teacher/documents", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setExistingDocs(docRes.data);

        // Pre-fill existing links
        const initialLinks = {};
        docRes.data.forEach(doc => {
          initialLinks[doc.docType] = doc.driveLink;
        });
        setDriveLinks(initialLinks);

      } catch (err) {
        toast.error("Failed to load documents");
      }
    }

    loadData();
  }, []);

  function handleChange(docType, value) {
    setDriveLinks(prev => ({ ...prev, [docType]: value }));
  }

  async function handleSubmit(docType) {
    const link = driveLinks[docType];
    if (!link) {
      toast.error("Please enter a Google Drive link before submitting.");
      return;
    }

    try {
      await axios.post(
        `http://localhost:5000/api/teacher/document/${docType}`,
        { driveLink: link },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Document submitted!");

      // Refresh status immediately
      const res = await axios.get("http://localhost:5000/api/teacher/documents", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExistingDocs(res.data);

    } catch (err) {
      toast.error("Failed to submit document");
    }
  }

  function getStatus(docType) {
    const match = existingDocs.find(d => d.docType === docType);
    return match ? match.status : "not submitted";
  }

  function getFeedback(docType) {
    const match = existingDocs.find(d => d.docType === docType);
    return match?.adminFeedback || "";
  }

  return (
    <div className="documents-container">
      <h1>Required Documents</h1>
      <p className="subtitle">Submit Google Drive links for each document</p>

      <div className="documents-form">

        {docTypes.map(dt => (
          <div key={dt.id} className="doc-section">
            <label>{dt.label}</label>

            <input
              type="text"
              placeholder="https://drive.google.com/..."
              value={driveLinks[dt.docType] || ""}
              onChange={(e) => handleChange(dt.docType, e.target.value)}
            />

            <p className={`doc-status ${getStatus(dt.docType)}`}>
              Status: {getStatus(dt.docType).toUpperCase()}
            </p>

            {getFeedback(dt.docType) && (
              <p className="feedback">Admin Feedback: {getFeedback(dt.docType)}</p>
            )}

            <button
              className="submit-btn"
              onClick={() => handleSubmit(dt.docType)}
            >
              {existingDocs.find(d => d.docType === dt.docType) ? "Update Link" : "Submit"}
            </button>
          </div>
        ))}

      </div>
    </div>
  );
}
