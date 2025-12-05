import "./AchievementStatusBadge.css";

const STATUS_CLASSES = {
  Pending: "status-pending",
  Returned: "status-returned",
  Approved: "status-approved",
  Rejected: "status-rejected"
};

export default function AchievementStatusBadge({ status }) {
  if (!status) return null;
  const cls = STATUS_CLASSES[status] || "status-default";
  return <span className={`achievement-status-badge ${cls}`}>{status}</span>;
}
