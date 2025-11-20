import "./EmptyState.css";

export default function EmptyState({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      
      {/* Illustration */}
      <div className="empty-illustration">📄</div>

      {/* Title */}
      <h2 className="empty-title">{title}</h2>

      {/* Subtitle */}
      <p className="empty-subtitle">{subtitle}</p>

      {/* Optional CTA Button */}
      {actionLabel && (
        <button className="empty-btn" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
