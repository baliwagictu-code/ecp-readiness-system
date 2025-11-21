import "./ScoreCOI.css";
import { useNavigate } from "react-router-dom";

const mockTeachers = [
  {
    id: 1,
    name: "Juan Dela Cruz",
    position: "Teacher II",
    school: "Baliuag Integrated School",
    pendingCOI: true,
    pendingNCOI: false,
  },
  {
    id: 2,
    name: "Maria Santos",
    position: "Teacher I",
    school: "Baliuag Elementary School",
    pendingCOI: false,
    pendingNCOI: true,
  },
  {
    id: 3,
    name: "Ana Reyes",
    position: "Master Teacher I",
    school: "Baliuag Elementary School",
    pendingCOI: true,
    pendingNCOI: true,
  },
];

export default function ScoreCOI() {
  const navigate = useNavigate();

  return (
    <div className="scorecoi-container">

      <h1>Teacher Assessment</h1>
      <p className="scorecoi-subtitle">
        Select a teacher to begin scoring COI or NCOI.
      </p>

      {/* FILTERS */}
      <div className="scorecoi-filters">
        <select className="filter-input">
          <option value="">All Schools</option>
          <option>Baliuag Integrated School</option>
          <option>Baliuag Elementary School</option>
        </select>

        <select className="filter-input">
          <option value="">All Positions</option>
          <option>Teacher I</option>
          <option>Teacher II</option>
          <option>Master Teacher I</option>
        </select>

        <select className="filter-input">
          <option value="">Status</option>
          <option value="coi">Pending COI</option>
          <option value="ncoi">Pending NCOI</option>
        </select>
      </div>

      {/* TEACHER LIST */}
      <div className="scorecoi-list">
        {mockTeachers.map((t) => (
          <div className="scorecoi-card" key={t.id}>
            <div className="scorecoi-info">
              <h3>{t.name}</h3>
              <p>{t.position}</p>
              <p className="school">{t.school}</p>
            </div>

            <div className="score-buttons">
              {t.pendingCOI ? (
                <button
                  className="score-btn"
                  onClick={() => navigate(`/assessor/assess/${t.id}?type=coi`)}
                >
                  Score COI
                </button>
              ) : (
                <button className="done-btn">COI Done</button>
              )}

              {t.pendingNCOI ? (
                <button
                  className="score-btn"
                  onClick={() => navigate(`/assessor/assess/${t.id}?type=ncoi`)}
                >
                  Score NCOI
                </button>
              ) : (
                <button className="done-btn">NCOI Done</button>
              )}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
