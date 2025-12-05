import { Link } from "react-router-dom";
import AchievementStatusBadge from "./AchievementStatusBadge";
import "./AchievementCard.css";

function formatDate(value) {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function AchievementCard({ achievement, onViewDetails, onDelete }) {
  const canEdit = achievement.status === "Rejected";
  const achievementDate = formatDate(achievement.dateOfAchievement);

  return (
    <div className="achievement-card-item">
      <div className="card-header">
        <div>
          <h3>{achievement.title}</h3>
          <p className="meta">
            {achievement.category} • {achievement.level}
          </p>
          <p className="meta">PPST: {achievement.ppstDomain}</p>
          <p className="meta">
            {achievementDate ? `Achieved ${achievementDate}` : "Date not set"}
            {achievement.schoolYear ? ` • SY ${achievement.schoolYear}` : ""}
            {achievement.quarter ? ` • ${achievement.quarter}` : ""}
          </p>
        </div>
        <AchievementStatusBadge status={achievement.status} />
      </div>

      <p className="description">{achievement.shortDescription || "No description provided."}</p>

      <div className="card-actions">
        <button className="ghost-btn" onClick={() => onViewDetails?.()}>View Details</button>
        {canEdit && (
          <Link className="secondary-btn" to={`/achievement/${achievement.id}`}>Edit</Link>
        )}
        {achievement.status === "Rejected" && (
          <button className="danger-btn" onClick={() => onDelete?.(achievement.id)}>Delete</button>
        )}
      </div>
    </div>
  );
}
