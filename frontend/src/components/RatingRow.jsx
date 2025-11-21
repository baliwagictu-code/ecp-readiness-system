// src/components/RatingRow.jsx
import "./RatingRow.css";

export default function RatingRow({ label, value = 0, onChange }) {
  const scale = [1,2,3,4,5];

  return (
    <div className="rating-row">
      <div className="rating-label">{label}</div>
      <div className="rating-scale">
        {scale.map(s => (
          <button
            key={s}
            type="button"
            className={`rate-btn ${value === s ? "active" : ""}`}
            onClick={() => onChange(s)}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
