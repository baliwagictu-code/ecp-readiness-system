import "./LoadingOverlay.css";

export default function LoadingOverlay({ loading }) {
  if (!loading) return null;

  return (
    <div className="loading-overlay">
      <div className="spinner"></div>
    </div>
  );
}
