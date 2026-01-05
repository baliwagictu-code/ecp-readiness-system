import "./Documents.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  listDocumentTypes,
  listTeacherDocuments,
  submitTeacherDocument,
  deleteTeacherDocument
} from "../../services/teacherDocumentsApi";

export default function Documents() {
  const [docTypes, setDocTypes] = useState([]);
  const [existingDocs, setExistingDocs] = useState([]);
  const [driveLinks, setDriveLinks] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingDocType, setSavingDocType] = useState(null);
  const [deletingDocId, setDeletingDocId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [typeRes, docRes] = await Promise.all([
        listDocumentTypes({ includeInactive: true }),
        listTeacherDocuments()
      ]);

      const types = Array.isArray(typeRes.data) ? typeRes.data : [];
      const docs = Array.isArray(docRes.data) ? docRes.data : [];

      setDocTypes(types);
      setExistingDocs(docs);

      const initialLinks = {};
      docs.forEach((doc) => {
        initialLinks[doc.docType] = doc.driveLink || "";
      });
      setDriveLinks(initialLinks);
    } catch (error) {
      console.error(error);
      const message = error?.response?.data?.message || "Failed to load documents";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleChange(docType, value) {
    setDriveLinks(prev => ({ ...prev, [docType]: value }));
  }

  async function handleSubmit(docType) {
    if (savingDocType) return;

    const link = (driveLinks[docType] || "").trim();
    if (!link) {
      toast.error("Please enter a Google Drive link before submitting.");
      return;
    }

    try {
      setSavingDocType(docType);
      await submitTeacherDocument(docType, link);
      toast.success("Document submitted!");
      await loadData();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to submit document";
      toast.error(message);
    } finally {
      setSavingDocType(null);
    }
  }

  async function handleDelete(doc) {
    if (!doc) return;
    if (deletingDocId) return;

    const confirmed = window.confirm("Delete this document submission? This action cannot be undone.");
    if (!confirmed) return;

    try {
      setDeletingDocId(doc.id);
      await deleteTeacherDocument(doc.id);
      toast.success("Document deleted");
      await loadData();
    } catch (error) {
      console.error(error);
      const message = error?.response?.data?.message || "Failed to delete document";
      toast.error(message);
    } finally {
      setDeletingDocId(null);
    }
  }

  function getStatus(docType) {
    const match = existingDocs.find(d => d.docType === docType);
    return match ? (match.status || null) : null;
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
  const docTypeLabels = useMemo(() => {
    const map = {};
    docTypes.forEach((type) => {
      map[type.docType] = type.label || type.docType;
    });
    return map;
  }, [docTypes]);
  const missingTypes = useMemo(
    () => activeTypes.filter((type) => !existingDocs.some((doc) => doc.docType === type.docType)),
    [activeTypes, existingDocs]
  );
  const pendingDocs = useMemo(
    () =>
      existingDocs.filter((doc) => {
        const status = (doc.status || "").toString().trim().toLowerCase();
        if (!status) return false;
        if (["approved", "rejected", "returned"].includes(status)) {
          return false;
        }
        return true;
      }),
    [existingDocs]
  );
  const needsAttentionDocs = useMemo(
    () =>
      existingDocs.filter((doc) => {
        const status = (doc.status || "").toString().trim().toLowerCase();
        return ["rejected", "returned"].includes(status);
      }),
    [existingDocs]
  );
  const maxFeedbackLength = 120;

  return (
    <div className="documents-container">
      <h1>Required Documents</h1>
      <p className="subtitle">Submit Google Drive links for each document</p>

      {!loading && (
        <section className="documents-summary">
          <div className="documents-summary-card">
            <h2>Submission Overview</h2>

            <div className="summary-section">
              <h3>Missing submissions</h3>
              {missingTypes.length ? (
                <ul className="summary-list">
                  {missingTypes.map((type) => (
                    <li key={`missing-${type.docType}`}>{type.label || type.docType}</li>
                  ))}
                </ul>
              ) : (
                <p className="summary-ok">No missing submissions.</p>
              )}
            </div>

            <div className="summary-section">
              <h3>Awaiting approval</h3>
              {pendingDocs.length ? (
                <ul className="summary-list">
                  {pendingDocs.map((doc) => {
                    const statusKey = (doc.status || "pending").toString().trim().toLowerCase().replace(/\s+/g, "-") || "pending";
                    const statusLabel = doc.status ? doc.status.toUpperCase() : "PENDING";
                    return (
                      <li key={`pending-${doc.id || doc.docType}`}>
                        {docTypeLabels[doc.docType] || doc.docType}
                        <span className={`summary-badge summary-badge--${statusKey}`}>{statusLabel}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="summary-ok">No submissions are awaiting review.</p>
              )}
            </div>

            <div className="summary-section">
              <h3>Needs updates</h3>
              {needsAttentionDocs.length ? (
                <ul className="summary-list">
                  {needsAttentionDocs.map((doc) => {
                    const statusKey = (doc.status || "rejected").toString().trim().toLowerCase().replace(/\s+/g, "-") || "rejected";
                    const statusLabel = doc.status ? doc.status.toUpperCase() : "NEEDS UPDATE";
                    const feedback = (doc.adminFeedback || "").trim();
                    const displayFeedback =
                      feedback && feedback.length > maxFeedbackLength
                        ? `${feedback.slice(0, maxFeedbackLength).trim()}…`
                        : feedback;
                    return (
                      <li key={`needs-${doc.id || doc.docType}`}>
                        {docTypeLabels[doc.docType] || doc.docType}
                        <span className={`summary-badge summary-badge--${statusKey}`}>{statusLabel}</span>
                        {displayFeedback && <span className="summary-note">{displayFeedback}</span>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="summary-ok">Nothing needs attention right now.</p>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="documents-form">

        {loading ? (
          <p className="loading-text">Loading document requirements…</p>
        ) : activeTypes.length === 0 ? (
          <p className="empty-state">No active document requirements at the moment.</p>
        ) : (
          activeTypes.map(dt => {
            const status = getStatus(dt.docType);
            const feedback = getFeedback(dt.docType);
            const disabled = !dt.allowUpload;
            const currentDoc = existingDocs.find(d => d.docType === dt.docType);
            const normalizedStatus = status ? status.toLowerCase().replace(/\s+/g, "-") : "not-submitted";
            const hasSubmission = Boolean(currentDoc);
            const canEdit = !hasSubmission || normalizedStatus === "rejected";
            const canDelete = normalizedStatus === "rejected" && hasSubmission;
            const inputDisabled = disabled || (hasSubmission && !canEdit);
            const isSaving = savingDocType === dt.docType;
            const isDeleting = deletingDocId === currentDoc?.id;

            return (
              <div
                key={dt.id || dt.docType}
                className={`doc-section ${disabled ? "doc-section--disabled" : ""}`}
              >
                <label>
                  {dt.label}
                  {disabled && <span className="doc-badge">Uploads disabled</span>}
                </label>

                <input
                  type="text"
                  placeholder="https://drive.google.com/..."
                  value={driveLinks[dt.docType] || ""}
                  onChange={(e) => handleChange(dt.docType, e.target.value)}
                  disabled={inputDisabled}
                />

                <p className={`doc-status ${normalizedStatus}`}>
                  Status: {(status || "NOT SUBMITTED").toUpperCase()}
                </p>

                {feedback && (
                  <p className="feedback">Admin Feedback: {feedback}</p>
                )}

                <div className="doc-actions">
                  <button
                    className="submit-btn"
                    onClick={() => handleSubmit(dt.docType)}
                    disabled={inputDisabled || isSaving}
                    title={canEdit ? "Submit or update document" : "Only rejected documents can be edited"}
                  >
                    {isSaving ? "Saving..." : hasSubmission ? "Save Changes" : "Submit"}
                  </button>
                  {canDelete && (
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(currentDoc)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </div>
              </div>
            );
          })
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
