import "./DocumentSettings.css";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const API_BASE = "http://localhost:5000/api";
const DEFAULT_FORM = {
  label: "",
  docType: "",
  required: true,
  allowUpload: true,
};

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "");
}

export default function DocumentSettings() {
  const token = localStorage.getItem("token");
  const [docTypes, setDocTypes] = useState([]);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editValues, setEditValues] = useState(DEFAULT_FORM);

  const authHeaders = useMemo(() => ({
    Authorization: `Bearer ${token}`,
  }), [token]);

  useEffect(() => {
    loadDocTypes();
  }, []);

  async function loadDocTypes() {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/document-types?includeInactive=true`);
      setDocTypes(res.data || []);
    } catch (err) {
      toast.error("Failed to load document types");
    } finally {
      setLoading(false);
    }
  }

  function handleFormChange(field, value) {
    if (field === "label") {
      setForm(prev => ({
        ...prev,
        label: value,
        docType: prev.docType ? prev.docType : slugify(value),
      }));
      return;
    }

    if (field === "docType") {
      setForm(prev => ({ ...prev, docType: slugify(value) }));
      return;
    }

    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleCreate(e) {
    e.preventDefault();

    if (!form.label.trim()) {
      toast.error("Label is required");
      return;
    }

    if (!form.docType.trim()) {
      toast.error("Document key is required");
      return;
    }

    try {
      setSaving(true);
      await axios.post(
        `${API_BASE}/document-types`,
        {
          label: form.label.trim(),
          docType: form.docType.trim(),
          required: form.required,
          allowUpload: form.allowUpload,
          isActive: true,
        },
        { headers: authHeaders }
      );

      toast.success("Document type created");
      setForm(DEFAULT_FORM);
      loadDocTypes();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to create document type";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(doc) {
    setEditing(doc.docType);
    setEditValues({
      label: doc.label,
      docType: doc.docType,
      required: doc.required,
      allowUpload: doc.allowUpload,
    });
  }

  function cancelEdit() {
    setEditing(null);
    setEditValues(DEFAULT_FORM);
  }

  function handleEditChange(field, value) {
    setEditValues(prev => ({ ...prev, [field]: value }));
  }

  async function saveEdit(docType) {
    try {
      setSaving(true);
      await axios.put(
        `${API_BASE}/document-types/${docType}`,
        {
          label: editValues.label,
          required: editValues.required,
          allowUpload: editValues.allowUpload,
        },
        { headers: authHeaders }
      );
      toast.success("Document type updated");
      cancelEdit();
      loadDocTypes();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update document type";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(doc) {
    try {
      setSaving(true);
      await axios.put(
        `${API_BASE}/document-types/${doc.docType}`,
        doc.isActive
          ? { isActive: false }
          : { isActive: true, allowUpload: true },
        { headers: authHeaders }
      );
      toast.success(doc.isActive ? "Document type archived" : "Document type reactivated");
      loadDocTypes();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update status";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="doc-settings">
      <h1>Document Type Settings</h1>
      <p className="doc-settings__subtitle">
        Manage teacher document requirements. Deactivating a document type keeps past submissions but hides it from future uploads.
      </p>

      <form className="doc-settings__form" onSubmit={handleCreate}>
        <h2>Add Document Type</h2>

        <div className="form-grid">
          <label>
            Label
            <input
              type="text"
              value={form.label}
              onChange={e => handleFormChange("label", e.target.value)}
              placeholder="e.g. Certificate of Employment"
            />
          </label>

          <label>
            Key
            <input
              type="text"
              value={form.docType}
              onChange={e => handleFormChange("docType", e.target.value)}
              placeholder="auto-generated"
            />
          </label>
        </div>

        <div className="form-flags">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.required}
              onChange={e => handleFormChange("required", e.target.checked)}
            />
            <span>Required document</span>
          </label>

          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.allowUpload}
              onChange={e => handleFormChange("allowUpload", e.target.checked)}
            />
            <span>Allow uploads</span>
          </label>
        </div>

        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? "Saving..." : "Create Document Type"}
        </button>
      </form>

      <div className="doc-settings__list">
        <div className="list-header">
          <h2>Existing Document Types</h2>
          {loading && <span className="loading-tag">Loading...</span>}
        </div>

        <div className="doc-table">
          <div className="doc-table__row doc-table__row--head">
            <span>Label</span>
            <span>Key</span>
            <span>Required</span>
            <span>Uploads</span>
            <span>Status</span>
            <span>Actions</span>
          </div>

          {docTypes.map(doc => {
            const isEditing = editing === doc.docType;
            return (
              <div key={doc.docType} className={`doc-table__row ${doc.isActive ? "" : "doc-table__row--inactive"}`}>
                <span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editValues.label}
                      onChange={e => handleEditChange("label", e.target.value)}
                    />
                  ) : (
                    doc.label
                  )}
                </span>
                <span className="doc-key">{doc.docType}</span>
                <span>
                  {isEditing ? (
                    <select
                      value={editValues.required ? "yes" : "no"}
                      onChange={e => handleEditChange("required", e.target.value === "yes")}
                    >
                      <option value="yes">Required</option>
                      <option value="no">Optional</option>
                    </select>
                  ) : doc.required ? "Required" : "Optional"}
                </span>
                <span>
                  {isEditing ? (
                    <select
                      value={editValues.allowUpload ? "enabled" : "disabled"}
                      onChange={e => handleEditChange("allowUpload", e.target.value === "enabled")}
                    >
                      <option value="enabled">Enabled</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  ) : doc.allowUpload ? "Enabled" : "Disabled"}
                </span>
                <span>
                  <span className={`status-pill ${doc.isActive ? "active" : "inactive"}`}>
                    {doc.isActive ? "Active" : "Archived"}
                  </span>
                </span>
                <span className="actions">
                  {isEditing ? (
                    <>
                      <button className="secondary-btn" onClick={() => saveEdit(doc.docType)} disabled={saving}>
                        Save
                      </button>
                      <button className="ghost-btn" onClick={cancelEdit} disabled={saving}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="secondary-btn" onClick={() => startEdit(doc)} disabled={saving}>
                        Edit
                      </button>
                      <button className="ghost-btn" onClick={() => toggleActive(doc)} disabled={saving}>
                        {doc.isActive ? "Archive" : "Activate"}
                      </button>
                    </>
                  )}
                </span>
              </div>
            );
          })}

          {docTypes.length === 0 && !loading && (
            <div className="doc-table__empty">No document types configured.</div>
          )}
        </div>
      </div>
    </div>
  );
}
