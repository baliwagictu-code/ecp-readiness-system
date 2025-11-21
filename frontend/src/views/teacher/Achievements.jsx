import "./Achievements.css";
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Achievements() {
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");

  const achievements = [
    { id: 1, title: "National Webinar on Literacy", category: "Training", date: "2025", ppst: "Domain 1" },
    { id: 2, title: "Completed LAC Session 3", category: "LAC", date: "2025", ppst: "Domain 2" },
    { id: 3, title: "Advanced PPST Understanding", category: "Training", date: "2024", ppst: "Domain 3" },
  ];

  // ✅ FILTER LOGIC MUST COME BEFORE RENDER
  const filteredAchievements = achievements.filter(a => {
    return (
      a.title.toLowerCase().includes(search.toLowerCase()) &&
      (domainFilter ? a.ppst === domainFilter : true) &&
      (categoryFilter ? a.category === categoryFilter : true) &&
      (yearFilter ? a.date === yearFilter : true)
    );
  });

  return (
    <div className="achievements-container">

      <div className="achievements-header">
        <h1>Achievements</h1>
        <Link to="/add-achievement" className="add-btn">+ Add Achievement</Link>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search achievements..."
        className="search-input"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Filters */}
      <div className="achievement-filters">
        <select className="filter-input" onChange={(e) => setDomainFilter(e.target.value)}>
          <option value="">All PPST Domains</option>
          <option value="Domain 1">Domain 1</option>
          <option value="Domain 2">Domain 2</option>
          <option value="Domain 3">Domain 3</option>
        </select>

        <select className="filter-input" onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          <option value="Training">Training</option>
          <option value="LAC">LAC</option>
        </select>

        <select className="filter-input" onChange={(e) => setYearFilter(e.target.value)}>
          <option value="">All Years</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
      </div>

      {/* Achievement List */}
      <div className="achievements-list">

        {filteredAchievements.length === 0 ? (
          <p className="empty-state">No achievements found.</p>
        ) : (
          filteredAchievements.map(a => (
            <div className="achievement-card" key={a.id}>
              <div className="achievement-info">
                <h3 className="achievement-title">{a.title}</h3>
                <p className="achievement-meta">{a.category} • <span>{a.ppst}</span></p>
                <p className="achievement-date">{a.date}</p>
              </div>

              <Link to={`/achievement/${a.id}`} className="view-btn">View</Link>
            </div>
          ))
        )}

      </div>

    </div>
  );
}
