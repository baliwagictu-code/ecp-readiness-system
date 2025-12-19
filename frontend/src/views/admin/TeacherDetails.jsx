import "./TeacherDetails.css";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getTeacherOverview } from "../../services/adminTeacherApi";
import { EvidenceLinkButton, useEvidenceViewer } from "../../components/EvidenceViewer";

function formatDate(value) {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString();
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const initials = parts.map((part) => part[0]?.toUpperCase() || "").join("");
  return initials || "T";
}

function StatusPill({ status }) {
  const normalized = (status || "").toLowerCase();
  return <span className={`status-pill ${normalized || "pending"}`}>{status || "Pending"}</span>;
}

function EmptyState({ message }) {
  return <p className="empty-state">{message}</p>;
}

export default function TeacherDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const evidence = useEvidenceViewer();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const response = await getTeacherOverview(id);
        setData(response.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load teacher details");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="admin-teacherdetails-container">
        <p>Loading teacher profile...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="admin-teacherdetails-container">
        <p>{error || "Teacher not found."}</p>
      </div>
    );
  }

  const profile = data.profile || {};
  const displayName = profile.name || [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Unnamed";

  return (
    <div className="admin-teacherdetails-container">
      <header className="td-header">
        <div>
          <button type="button" className="td-back" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1>{displayName}</h1>
          <p className="subtitle">{profile.position || "--"} • {profile.school || "--"}</p>
          <div className="meta-row">
            <span className="meta">Employee ID: {profile.employeeId || "--"}</span>
            <span className="meta">Email: {profile.email || "--"}</span>
            <span className="meta">Contact: {profile.contactNumber || "--"}</span>
          </div>
        </div>
        <div className="td-header-actions">
          <div className="readiness-chip">
            <span>Readiness</span>
            <strong>{(profile.readiness ?? data.readiness?.score ?? 0)}%</strong>
          </div>
          <span className={`status-chip ${profile.status ? profile.status.toLowerCase() : "active"}`}>
            {profile.status || "Active"}
          </span>
        </div>
      </header>

      <div className="td-sections">
        <section id="section-profile" className="section-anchor">
          <div className="section-divider-title">
            <span>Profile</span>
          </div>
          <div className="td-panel">
            <ProfileSection profile={profile} />
          </div>
        </section>
        <section id="section-employment" className="section-anchor">
          <div className="section-divider-title">
            <span>Employment</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <EmploymentSection items={data.employment || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-education" className="section-anchor">
          <div className="section-divider-title">
            <span>Education</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <EducationSection items={data.education || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-eligibility" className="section-anchor">
          <div className="section-divider-title">
            <span>Eligibility</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <EligibilitySection items={data.eligibility || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-training" className="section-anchor">
          <div className="section-divider-title">
            <span>Training</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <TrainingSection items={data.training || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-experience" className="section-anchor">
          <div className="section-divider-title">
            <span>Experience</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <ExperienceSection items={data.experience || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-performance" className="section-anchor">
          <div className="section-divider-title">
            <span>Performance</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <PerformanceSection items={data.performance || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-achievements" className="section-anchor">
          <div className="section-divider-title">
            <span>Achievements</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <AchievementsSection items={data.achievements || []} onOpenEvidence={evidence.openEvidence} />
            </div>
          </div>
        </section>
        <section id="section-readiness" className="section-anchor">
          <div className="section-divider-title">
            <span>Readiness</span>
          </div>
          <div className="td-panel">
            <ReadinessSection readiness={data.readiness} />
          </div>
        </section>
        <section id="section-applications" className="section-anchor">
          <div className="section-divider-title">
            <span>Applications</span>
          </div>
          <div className="td-panel">
            <div className="td-table-wrapper">
              <ApplicationsSection items={data.applications || []} />
            </div>
          </div>
        </section>
      </div>

      {evidence.modal}
    </div>
  );
}

function ProfileSection({ profile }) {
  const profileFields = [
    { label: "Name", value: profile.name || "--" },
    { label: "Email", value: profile.email || "--" },
    { label: "Employee ID", value: profile.employeeId || "--" },
    { label: "Position", value: profile.position || "--" },
    { label: "Grade Level", value: profile.gradeLevel || "--" },
    { label: "School", value: profile.school || "--" },
    { label: "Sex", value: profile.sex || "--" },
    { label: "Birthdate", value: formatDate(profile.birthDate) },
    { label: "Contact", value: profile.contactNumber || "--" },
    { label: "Status", value: <StatusPill status={profile.status || "Active"} /> }
  ];

  return (
    <div className="card profile-card">
      <div className="profile-header-row">
        <div className="profile-avatar" aria-hidden>
          {getInitials(profile.name || profile.email || "Teacher")}
        </div>
        <div className="profile-header-text">
          <h2 className="profile-title">Profile</h2>
          <p className="profile-subtext">Key identifiers and contact details</p>
          <div className="profile-chip-row">
            <span className="profile-chip">Employee ID: {profile.employeeId || "--"}</span>
            <span className="profile-chip">Grade: {profile.gradeLevel || "--"}</span>
            <span className="profile-chip">Status: {profile.status || "Active"}</span>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        {profileFields.map((field) => (
          <div key={field.label} className="profile-field">
            <span className="profile-label">{field.label}</span>
            <span className="profile-value">{field.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmploymentSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No employment records yet." />;

  return (
    <div className="card">
      <h2>Employment</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Employer</th>
            <th>Position</th>
            <th>Start</th>
            <th>End</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.employerName}</td>
              <td>{item.positionTitle}</td>
              <td>{formatDate(item.startDate)}</td>
              <td>{item.isCurrent ? "Present" : formatDate(item.endDate)}</td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EducationSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No education records yet." />;

  return (
    <div className="card">
      <h2>Education</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Level</th>
            <th>Degree</th>
            <th>School</th>
            <th>Completion</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.level}</td>
              <td>{item.degreeTitle}</td>
              <td>{item.school}</td>
              <td>
                {item.isCompleted
                  ? `Completed ${item.yearGraduated || ""}`
                  : `${item.unitsEarned || 0} unit(s)`}
              </td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EligibilitySection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No eligibility records yet." />;

  return (
    <div className="card">
      <h2>Eligibility</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>PRC / Exam</th>
            <th>Date</th>
            <th>Rating</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.eligibilityType}</td>
              <td>{item.prcLicenseNumber || "--"}</td>
              <td>{formatDate(item.examinationDate)}</td>
              <td>{item.rating || "--"}</td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrainingSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No training records yet." />;

  return (
    <div className="card">
      <h2>Training</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Details</th>
            <th>Schedule</th>
            <th>Hours</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="stack">
                  <strong>{item.title}</strong>
                  <span className="muted">{item.provider}</span>
                </div>
              </td>
              <td>{[item.trainingType, item.level, item.modality].filter(Boolean).join(" • ") || "--"}</td>
              <td>{`${formatDate(item.startDate)} - ${formatDate(item.endDate)}`}</td>
              <td>{item.hours ?? "--"}</td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExperienceSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No experience records yet." />;

  return (
    <div className="card">
      <h2>Experience</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Employer</th>
            <th>Position</th>
            <th>Type</th>
            <th>Start</th>
            <th>End</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.employerName}</td>
              <td>{item.positionTitle}</td>
              <td>{item.experienceType}</td>
              <td>{formatDate(item.startDate)}</td>
              <td>{item.isCurrent ? "Present" : formatDate(item.endDate)}</td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PerformanceSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No performance records yet." />;

  return (
    <div className="card">
      <h2>Performance</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Rating</th>
            <th>Status</th>
            <th>Evidence</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.year}</td>
              <td>{item.rating ?? "--"}</td>
              <td><StatusPill status={item.status} /></td>
              <td><EvidenceLinkButton href={item.evidenceLink || item.file_path} onOpen={onOpenEvidence} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AchievementsSection({ items, onOpenEvidence }) {
  if (!items.length) return <EmptyState message="No achievements submitted." />;

  return (
    <div className="card">
      <h2>Achievements</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Category</th>
            <th>Title</th>
            <th>Year</th>
            <th>Level</th>
            <th>Evidence</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.category}</td>
              <td>{item.title}</td>
              <td>{item.year}</td>
              <td>{item.level || "--"}</td>
              <td><EvidenceLinkButton href={item.evidenceLink} onOpen={onOpenEvidence} /></td>
              <td><StatusPill status={item.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


function ReadinessSection({ readiness }) {
  if (!readiness) {
    return <EmptyState message="Readiness scoring logic coming soon." />;
  }

  return (
    <div className="card">
      <h2>Readiness</h2>
      <div className="readiness-grid">
        <div className="readiness-hero">
          <p className="label">Overall</p>
          <div className="readiness-score">{readiness.score}%</div>
          <p className="muted">Target: {readiness.target || "--"}</p>
        </div>
        <div className="readiness-breakdown">
          {Array.isArray(readiness.breakdown) && readiness.breakdown.length ? (
            readiness.breakdown.map((item, idx) => (
              <div className="breakdown-row" key={idx}>
                <div>
                  <strong>{item.label}</strong>
                  <p className="muted">{item.value} / {item.required}</p>
                </div>
                <div className="bar">
                  <div
                    className="fill"
                    style={{ width: `${Math.min(100, (item.value / (item.required || 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>
            ))
          ) : (
            <p className="muted">No breakdown available.</p>
          )}
        </div>
      </div>

      <div className="readiness-list">
        <h3>What is missing</h3>
        {Array.isArray(readiness.missing) && readiness.missing.length ? (
          <ul>
            {readiness.missing.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">No missing items listed.</p>
        )}
      </div>

      <div className="readiness-list">
        <h3>Recommendations</h3>
        {Array.isArray(readiness.recommendations) && readiness.recommendations.length ? (
          <ul>
            {readiness.recommendations.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">Recommendations will appear here.</p>
        )}
      </div>
    </div>
  );
}

function ApplicationsSection({ items }) {
  if (!items.length) return <EmptyState message="No applications filed." />;

  return (
    <div className="card">
      <h2>Applications</h2>
      <table className="td-table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Submitted On</th>
            <th>Status</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.position}</td>
              <td>{formatDate(item.submittedOn)}</td>
              <td><StatusPill status={item.status} /></td>
              <td>{item.notes || "--"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
