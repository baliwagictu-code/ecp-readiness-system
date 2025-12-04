import "./Documents.css";
import { useEffect, useMemo, useState } from "react";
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
        const typeRes = await axios.get("http://localhost:5000/api/document-types?includeInactive=true");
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
      const message = err.response?.data?.message || "Failed to submit document";
      toast.error(message);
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

  const activeTypes = useMemo(() => docTypes.filter(dt => dt.isActive), [docTypes]);
  const inactiveTypes = useMemo(() => docTypes.filter(dt => !dt.isActive), [docTypes]);
  const orphanDocs = useMemo(
    () => existingDocs.filter(doc => !docTypes.some(dt => dt.docType === doc.docType)),
    [existingDocs, docTypes]
  );

  return (
    <div className="documents-container">
      <h1>Required Documents</h1>
      <p className="subtitle">Submit Google Drive links for each document</p>

      <div className="documents-form">

        {activeTypes.map(dt => {
          const status = getStatus(dt.docType);
          const feedback = getFeedback(dt.docType);
          const disabled = !dt.allowUpload;

          return (
            <div key={dt.id || dt.docType} className={`doc-section ${disabled ? "doc-section--disabled" : ""}`}>
              <label>
                {dt.label}
                {disabled && <span className="doc-badge">Uploads disabled</span>}
              </label>

              <input
                type="text"
                placeholder="https://drive.google.com/..."
                value={driveLinks[dt.docType] || ""}
                onChange={(e) => handleChange(dt.docType, e.target.value)}
                disabled={disabled}
              />

              <p className={`doc-status ${status}`}>
                Status: {status.toUpperCase()}
              </p>

              {feedback && (
                <p className="feedback">Admin Feedback: {feedback}</p>
              )}

              <button
                className="submit-btn"
                onClick={() => handleSubmit(dt.docType)}
                disabled={disabled}
              >
                {existingDocs.find(d => d.docType === dt.docType) ? "Update Link" : "Submit"}
              </button>
            </div>
          );
        })}

        {activeTypes.length === 0 && (
          <p className="empty-state">No active document requirements at the moment.</p>
        )}

      </div>

      {(inactiveTypes.length > 0 || orphanDocs.length > 0) && (
        <div className="documents-archived">
          <h2>Archived Document Types</h2>
          <p className="archived-note">These document types remain for recordkeeping and no longer accept uploads.</p>

          {[...inactiveTypes, ...orphanDocs.map(doc => ({
            docType: doc.docType,
            label: doc.docType,
            isActive: false,
            allowUpload: false,
          }))]
            .reduce((acc, item) => {
              if (!acc.find(entry => entry.docType === item.docType)) {
                acc.push(item);
              }
              return acc;
            }, [])
            .map(item => {
              const status = getStatus(item.docType);
              const feedback = getFeedback(item.docType);
              const label = item.label || item.docType;

              return (
                <div key={`archived-${item.docType}`} className="archived-row">
                  <div className="archived-info">
                    <h4>{label}</h4>
                    <p>Status: {status.toUpperCase()}</p>
                    {feedback && <p className="feedback">Admin Feedback: {feedback}</p>}
                  </div>
                  <div className="archived-link">
                    {driveLinks[item.docType] ? (
                      <a href={driveLinks[item.docType]} target="_blank" rel="noreferrer">
                        View Submitted Link
                      </a>
                    ) : (
                      <span>No submission</span>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
