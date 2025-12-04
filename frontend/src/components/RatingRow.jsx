// src/components/RatingRow.jsx
import "./RatingRow.css";

export default function RatingRow({ label, value, onChange }) {
  return (
    <div className="rating-row">
      <div className="rating-label">{label}</div>
      <select
        className="rating-select"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        <option value={0}>0 - Not Observed</option>
        <option value={1}>1 - Beginning</option>
        <option value={2}>2 - Developing</option>
        <option value={3}>3 - Proficient</option>
        <option value={4}>4 - Highly Proficient</option>
      </select>
    </div>
  );
}
