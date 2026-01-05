import "./TeachersList.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listTeachers } from "../../services/adminTeacherApi";
import { getPositionLabel } from "../../constants/positionTitles";

function displayName(teacher) {
  const name = [teacher.firstName, teacher.middleName, teacher.lastName].filter(Boolean).join(" ");
  return name || teacher.email?.split("@")[0] || "Unnamed";
}

export default function TeachersList() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState("");
  const [positionFilter, setPositionFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await listTeachers();
        const rows = Array.isArray(res.data) ? res.data : [];
        setTeachers(rows);
      } catch (err) {
        console.error(err);
        setError("Failed to load teachers");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const uniqueSchools = useMemo(() => {
    const set = new Set();
    teachers.forEach((t) => {
      if (t.school) set.add(t.school);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [teachers]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const name = displayName(t).toLowerCase();
      const email = (t.email || "").toLowerCase();
      const matchesSearch = !query || name.includes(query) || email.includes(query) || (t.school || "").toLowerCase().includes(query);
      if (!matchesSearch) return false;

      if (positionFilter !== "all") {
        const pos = getPositionLabel(t.positionCode) || "";
        if (pos !== positionFilter) return false;
      }

      if (schoolFilter !== "all" && t.school !== schoolFilter) return false;

      return true;
    });
  }, [teachers, search, positionFilter, schoolFilter]);

  return (
    <div className="admin-teacherlist-container">
      <h1>Teachers</h1>
      <p className="subtitle">Manage teachers and view their promotion readiness</p>

      <div className="tl-controls">
        <input
          type="text"
          className="tl-search"
          placeholder="Search by name, email, or school"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="tl-select"
          value={positionFilter}
          onChange={(event) => setPositionFilter(event.target.value)}
        >
          <option value="all">All positions</option>
          {Array.from(new Set(teachers.map((t) => getPositionLabel(t.positionCode) || "--")))
            .sort((a, b) => a.localeCompare(b))
            .map((label) => (
              <option key={label} value={label}>{label}</option>
            ))}
        </select>
        <select
          className="tl-select"
          value={schoolFilter}
          onChange={(event) => setSchoolFilter(event.target.value)}
        >
          <option value="all">All schools</option>
          {uniqueSchools.map((school) => (
            <option key={school} value={school}>{school}</option>
          ))}
        </select>
        <button
          type="button"
          className="tl-clear"
          onClick={() => {
            setSearch("");
            setPositionFilter("all");
            setSchoolFilter("all");
          }}
        >
          Reset
        </button>
      </div>

      {loading && <p className="hint">Loading teachers...</p>}
      {error && <p className="error-text">{error}</p>}

      <div className="table-scroll">
        <table className="teacherlist-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Position</th>
              <th>School</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {!loading && filtered.length === 0 ? (
              <tr>
                <td colSpan="4" className="empty-state">No teachers found.</td>
              </tr>
            ) : (
              filtered.map((t) => {
                const position = getPositionLabel(t.positionCode) || "--";
                const school = t.school || "--";
                return (
                  <tr key={t.id}>
                    <td data-label="Name">{displayName(t)}</td>
                    <td data-label="Position">{position}</td>
                    <td data-label="School">{school}</td>
                    <td data-label="Action">
                      <Link to={`/admin/teacher/${t.id}`} className="view-btn">
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

        </table>
      </div>

    </div>
  );
}
