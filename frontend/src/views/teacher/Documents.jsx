import "./Documents.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  listDocumentTypes,
  listTeacherDocuments,
  submitTeacherDocument,
  deleteTeacherDocument
} from "../../services/teacherDocumentsApi";

const SCROLL_STORAGE_KEY = "teacherDocumentsScrollY";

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

  useEffect(() => {
    // Restore last scroll position for this page, even after reload.
    const saved = Number(sessionStorage.getItem(SCROLL_STORAGE_KEY));
    if (Number.isFinite(saved) && saved > 0) {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: saved, behavior: "auto" });
      });
    }

    const handleScroll = () => {
      sessionStorage.setItem(SCROLL_STORAGE_KEY, String(window.scrollY));
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      sessionStorage.setItem(SCROLL_STORAGE_KEY, String(window.scrollY));
    };
  }, []);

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

  return (
    <div className="documents-container">
      <h1>Required Documents</h1>
      <p className="subtitle">Submit Google Drive links for each document</p>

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
                    type="button"
                    className="submit-btn"
                    onClick={() => handleSubmit(dt.docType)}
                    disabled={inputDisabled || isSaving}
                    title={canEdit ? "Submit or update document" : "Only rejected documents can be edited"}
                  >
                    {isSaving ? "Saving..." : hasSubmission ? "Save Changes" : "Submit"}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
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
              const displayStatus = (status || "NOT SUBMITTED").toUpperCase();

              return (
                <div key={`archived-${item.docType}`} className="archived-row">
                  <div className="archived-info">
                    <h4>{label}</h4>
                    <p>Status: {displayStatus}</p>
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
