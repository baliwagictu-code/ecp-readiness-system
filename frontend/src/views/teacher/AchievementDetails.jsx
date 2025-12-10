import "./AchievementDetails.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import AchievementForm from "../../components/achievements/AchievementForm";
import AchievementStatusBadge from "../../components/achievements/AchievementStatusBadge";
import {
  API_ROOT,
  getAchievement,
  updateAchievement,
  uploadAchievementFiles,
  deleteAchievement
} from "../../services/achievementsApi";

function formatDate(value) {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

export default function AchievementDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [achievement, setAchievement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAchievement = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getAchievement(id);
      setAchievement(data);
    } catch (error) {
      const message = error?.response?.data?.message || "Unable to load achievement";
      toast.error(message);
      navigate("/achievements", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadAchievement();
  }, [loadAchievement]);

  const isEditable = useMemo(() => {
    if (!achievement) return false;
    return achievement.status === "Rejected";
  }, [achievement]);

  const handleSubmit = async (values, files) => {
    if (!achievement || !isEditable) return;
    setSaving(true);
    try {
      if (files && files.length) {
        await uploadAchievementFiles(id, files);
      }
      await updateAchievement(id, values);
      toast.success("Achievement updated");
      await loadAchievement();
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to update achievement";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="details-container">
        <p>Loading achievement…</p>
      </div>
    );
  }

  if (!achievement) {
    return (
      <div className="details-container">
        <p className="empty-state">Achievement not found.</p>
        <Link to="/achievements">Back to Achievements</Link>
      </div>
    );
  }

  const handleDelete = async () => {
    if (!isEditable || deleting) return;
    const confirmed = window.confirm("Delete this achievement? This action cannot be undone.");
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteAchievement(id);
      toast.success("Achievement deleted");
      navigate("/achievements", { replace: true });
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to delete achievement";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const achievementDate = formatDate(achievement.dateOfAchievement);
  const evidence = Array.isArray(achievement.files) ? achievement.files : [];
  const verifiedDate = achievement.dateVerified
    ? formatDate(String(achievement.dateVerified).slice(0, 10))
    : null;

  return (
    <div className="details-container">
      <Link to="/achievements" className="back-btn">← Back to Achievements</Link>

      <div className="details-header">
        <div>
          <h1 className="details-title">{achievement.title}</h1>
          <p className="details-meta">
            {achievement.category} • {achievement.level} • PPST {achievement.ppstDomain}
          </p>
          <p className="details-meta">
            {achievementDate ? `Achieved on ${achievementDate}` : "Date not set"}
            {achievement.schoolYear ? ` • School Year ${achievement.schoolYear}` : ""}
            {achievement.quarter ? ` • ${achievement.quarter}` : ""}
          </p>
        </div>
        <AchievementStatusBadge status={achievement.status} />
      </div>

      {isEditable && (
        <div className="details-actions">
          <button
            type="button"
            className="delete-btn"
            onClick={handleDelete}
            disabled={saving || deleting}
          >
            {deleting ? "Deleting..." : "Delete Achievement"}
          </button>
        </div>
      )}

      {achievement.reviewerComments && (
        <div className="review-banner">
          <h3>Reviewer Notes</h3>
          <p>{achievement.reviewerComments}</p>
        </div>
      )}

      <div className="details-card">
        {!isEditable && (
          <p className="edit-locked-message">
            This achievement is currently under review or already approved. Editing is only allowed when it has been rejected.
          </p>
        )}
        <AchievementForm
          defaultValues={achievement}
          disabled={!isEditable}
          submitting={saving}
          submitLabel="Resubmit Achievement"
          onSubmit={handleSubmit}
        />
      </div>

      <section className="evidence-section">
        <h2>Uploaded Evidence</h2>
        {evidence.length === 0 ? (
          <p className="empty-state">No files uploaded yet.</p>
        ) : (
          <ul className="evidence-list">
            {evidence.map((file) => {
              const href = file.fileUrl?.startsWith("http")
                ? file.fileUrl
                : `${API_ROOT}/${String(file.fileUrl || "").replace(/^\/+/, "")}`;
              return (
                <li key={file.id} className="evidence-item">
                  <a href={href} target="_blank" rel="noopener noreferrer" className="evidence-link">
                    {file.fileName || "Attachment"}
                  </a>
                  {file.fileType && <span className="evidence-type">{file.fileType}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {achievement.verifiedBy && (
        <div className="verification-note">
          <p>
            Verified by <strong>{achievement.verifiedBy}</strong>
            {verifiedDate ? ` on ${verifiedDate}` : ""}
          </p>
        </div>
      )}
    </div>
  );
}
