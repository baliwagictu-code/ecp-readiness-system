import "./Achievements.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AchievementCard from "../../components/achievements/AchievementCard";
import {
  ACHIEVEMENT_CATEGORIES,
  PPST_DOMAINS,
  STATUSES,
  deleteAchievement,
  listMyAchievements
} from "../../services/achievementsApi";

export default function Achievements() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadAchievements = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await listMyAchievements();
      setAchievements(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to load achievements";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  const yearOptions = useMemo(() => {
    const years = new Set();
    achievements.forEach((item) => {
      if (item.schoolYear) {
        years.add(item.schoolYear);
      }
    });
    return Array.from(years).sort().reverse();
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    return achievements.filter((a) => {
      const title = (a.title || "").toLowerCase();
      const matchesSearch = title.includes(search.toLowerCase());
      const matchesDomain = domainFilter ? a.ppstDomain === domainFilter : true;
      const matchesCategory = categoryFilter ? a.category === categoryFilter : true;
      const matchesStatus = statusFilter ? a.status === statusFilter : true;
      const matchesYear = yearFilter ? a.schoolYear === yearFilter : true;
      return matchesSearch && matchesDomain && matchesCategory && matchesStatus && matchesYear;
    });
  }, [achievements, search, domainFilter, categoryFilter, statusFilter, yearFilter]);

  const handleDelete = async (id) => {
    const target = achievements.find((item) => item.id === id);
    if (!target) return;
    if (target.status !== "Rejected") {
      toast.error("Only rejected achievements can be deleted.");
      return;
    }
    if (!window.confirm(`Delete "${target.title}"? This cannot be undone.`)) {
      return;
    }

    try {
      await deleteAchievement(id);
      toast.success("Achievement deleted");
      loadAchievements();
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to delete achievement";
      toast.error(message);
    }
  };

  return (
    <div className="achievements-container">
      <div className="achievements-header">
        <div>
          <h1>Achievements</h1>
          <p className="achievements-subtitle">Track trainings, recognitions, and notable milestones.</p>
        </div>
        <Link to="/add-achievement" className="add-btn">+ Add Achievement</Link>
      </div>

      <div className="achievement-controls">
        <input
          type="text"
          placeholder="Search by title"
          className="search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="achievement-filters">
          <select className="filter-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select className="filter-input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {ACHIEVEMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select className="filter-input" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
            <option value="">All PPST Domains</option>
            {PPST_DOMAINS.map((domain) => (
              <option key={domain} value={domain}>{domain}</option>
            ))}
          </select>

          <select className="filter-input" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="">All School Years</option>
            {yearOptions.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="achievements-list">
          <p>Loading achievements…</p>
        </div>
      ) : filteredAchievements.length === 0 ? (
        <div className="achievements-list">
          <p className="empty-state">No achievements match your filters.</p>
        </div>
      ) : (
        <div className="achievements-list">
          {filteredAchievements.map((achievement) => (
            <AchievementCard
              key={achievement.id}
              achievement={achievement}
              onViewDetails={() => navigate(`/achievement/${achievement.id}`)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
