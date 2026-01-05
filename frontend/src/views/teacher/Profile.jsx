import "./Profile.css";
import { useState } from "react";
import { getAuthEmail } from "../../services/authStorage";

export default function Profile() {
  const userEmail = getAuthEmail();

  const [editMode, setEditMode] = useState(false);

  const [profile, setProfile] = useState({
    name: "Juan Dela Cruz",
    email: userEmail,
    school: "Baliuag National High School",
    position: "Teacher II",
    rank: "Teacher II",
    gradeLevel: "Junior High School",
    employeeId: "EMP-2025-001",
    status: "Active",
    readiness: 72,
    years: 5,
    address: "123 Mabini St., Barangay Poblacion, Baliuag, Bulacan",
    age: 32,
    sex: "Male",
    civilStatus: "Married",
    religion: "Roman Catholic",
    disability: "None",
    ethnicGroup: "Tagalog",
    contactNo: "0917-123-4567",
    picture: null
  });

  function handleChange(e) {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  }

  function toggleEdit() {
    setEditMode(!editMode);
  }

  function handleSave() {
    setEditMode(false);
    alert("Profile updated successfully (temporary frontend storage).");
  }

  function handlePictureUpload(e) {
    const file = e.target.files[0];
    const preview = URL.createObjectURL(file);
    setProfile({ ...profile, picture: preview });
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div>
          <p className="eyebrow">Your Profile</p>
          <h1 className="profile-title">Teacher Profile</h1>
          <p className="profile-subtitle">Keep these details updated to speed up evaluations and approvals.</p>
        </div>
        <div className="profile-actions">
          <button className="ghost-btn" onClick={toggleEdit}>
            {editMode ? "Cancel" : "Edit"}
          </button>
          <button className="primary-btn" onClick={editMode ? handleSave : toggleEdit}>
            {editMode ? "Save Changes" : "Update Details"}
          </button>
        </div>
      </div>

      <div className="teacher-hero-card">
        <div className="hero-top">
          <div className="hero-left">
            <label htmlFor="profilePic" className="avatar-lg">
              {profile.picture ? (
                <img src={profile.picture} alt="Profile" className="avatar-img" />
              ) : (
                (profile.name || "Teacher").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
              )}
            </label>

            {editMode && (
              <input
                type="file"
                id="profilePic"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handlePictureUpload}
              />
            )}

            <div className="hero-text">
              <h2>{profile.name}</h2>
              <p className="hero-sub">{profile.position} • {profile.school}</p>
              <div className="chip-row">
                <span className="chip">Employee ID: {profile.employeeId}</span>
                <span className="chip">Rank: {profile.rank}</span>
                <span className="chip status">Status: {profile.status}</span>
              </div>
              <div className="meta-row">
                <span className="meta">Email: {profile.email}</span>
                <span className="meta">Contact: {profile.contactNo}</span>
                <span className="meta">Location: {profile.address}</span>
              </div>
            </div>
          </div>

          <div className="hero-metrics">
            <div className="metric-card">
              <span className="metric-label">Years in Service</span>
              <span className="metric-value">{profile.years}</span>
              <span className="metric-sub">as of today</span>
            </div>
            <div className="metric-card">
              <span className="metric-label">Current Rank</span>
              <span className="metric-value">{profile.rank}</span>
              <span className="metric-sub">{profile.gradeLevel}</span>
            </div>
            <div className="metric-card highlight">
              <span className="metric-label">Readiness</span>
              <span className="metric-value">{profile.readiness}%</span>
              <span className="metric-sub">keep records updated</span>
            </div>
          </div>
        </div>

        <div className="hero-grid">
          <div className="profile-field">
            <span className="profile-label">School</span>
            <span className="profile-value">{profile.school}</span>
          </div>
          <div className="profile-field">
            <span className="profile-label">Grade Level</span>
            <span className="profile-value">{profile.gradeLevel}</span>
          </div>
          <div className="profile-field">
            <span className="profile-label">Sex</span>
            <span className="profile-value">{profile.sex}</span>
          </div>
          <div className="profile-field">
            <span className="profile-label">Civil Status</span>
            <span className="profile-value">{profile.civilStatus}</span>
          </div>
          <div className="profile-field">
            <span className="profile-label">Age</span>
            <span className="profile-value">{profile.age}</span>
          </div>
          <div className="profile-field">
            <span className="profile-label">Religion</span>
            <span className="profile-value">{profile.religion}</span>
          </div>
        </div>
      </div>

      <div className="info-panels">
        <div className="profile-info-box">
          <div className="panel-heading">
            <div>
              <p className="panel-eyebrow">Professional Details</p>
              <h3>Work Information</h3>
            </div>
            {editMode && <span className="edit-tag">Editable</span>}
          </div>
          <div className="info-grid">
            <div className="info-item">
              <label>School</label>
              {editMode ? (
                <input name="school" className="edit-input" value={profile.school} onChange={handleChange} />
              ) : (
                <p>{profile.school}</p>
              )}
            </div>
            <div className="info-item">
              <label>Position</label>
              {editMode ? (
                <input name="position" className="edit-input" value={profile.position} onChange={handleChange} />
              ) : (
                <p>{profile.position}</p>
              )}
            </div>
            <div className="info-item">
              <label>Rank</label>
              {editMode ? (
                <input name="rank" className="edit-input" value={profile.rank} onChange={handleChange} />
              ) : (
                <p>{profile.rank}</p>
              )}
            </div>
            <div className="info-item">
              <label>Grade Level</label>
              {editMode ? (
                <input name="gradeLevel" className="edit-input" value={profile.gradeLevel} onChange={handleChange} />
              ) : (
                <p>{profile.gradeLevel}</p>
              )}
            </div>
            <div className="info-item">
              <label>Employee ID</label>
              {editMode ? (
                <input name="employeeId" className="edit-input" value={profile.employeeId} onChange={handleChange} />
              ) : (
                <p>{profile.employeeId}</p>
              )}
            </div>
            <div className="info-item">
              <label>Status</label>
              {editMode ? (
                <input name="status" className="edit-input" value={profile.status} onChange={handleChange} />
              ) : (
                <p>{profile.status}</p>
              )}
            </div>
            <div className="info-item">
              <label>Years in Service</label>
              {editMode ? (
                <input type="number" name="years" className="edit-input" value={profile.years} onChange={handleChange} />
              ) : (
                <p>{profile.years}</p>
              )}
            </div>
          </div>
        </div>

        <div className="profile-info-box">
          <div className="panel-heading">
            <div>
              <p className="panel-eyebrow">Contact & Identity</p>
              <h3>Reachability</h3>
            </div>
            {editMode && <span className="edit-tag">Editable</span>}
          </div>
          <div className="info-grid">
            <div className="info-item">
              <label>Email Address</label>
              {editMode ? (
                <input name="email" className="edit-input" value={profile.email} onChange={handleChange} />
              ) : (
                <p>{profile.email}</p>
              )}
            </div>
            <div className="info-item">
              <label>Contact No.</label>
              {editMode ? (
                <input name="contactNo" className="edit-input" value={profile.contactNo} onChange={handleChange} />
              ) : (
                <p>{profile.contactNo}</p>
              )}
            </div>
            <div className="info-item">
              <label>Address</label>
              {editMode ? (
                <input name="address" className="edit-input" value={profile.address} onChange={handleChange} />
              ) : (
                <p>{profile.address}</p>
              )}
            </div>
          </div>
        </div>

        <div className="profile-info-box">
          <div className="panel-heading">
            <div>
              <p className="panel-eyebrow">Personal Details</p>
              <h3>Demographics</h3>
            </div>
            {editMode && <span className="edit-tag">Editable</span>}
          </div>
          <div className="info-grid">
            <div className="info-item">
              <label>Sex</label>
              {editMode ? (
                <input name="sex" className="edit-input" value={profile.sex} onChange={handleChange} />
              ) : (
                <p>{profile.sex}</p>
              )}
            </div>
            <div className="info-item">
              <label>Civil Status</label>
              {editMode ? (
                <input name="civilStatus" className="edit-input" value={profile.civilStatus} onChange={handleChange} />
              ) : (
                <p>{profile.civilStatus}</p>
              )}
            </div>
            <div className="info-item">
              <label>Age</label>
              {editMode ? (
                <input type="number" name="age" className="edit-input" value={profile.age} onChange={handleChange} />
              ) : (
                <p>{profile.age}</p>
              )}
            </div>
            <div className="info-item">
              <label>Religion</label>
              {editMode ? (
                <input name="religion" className="edit-input" value={profile.religion} onChange={handleChange} />
              ) : (
                <p>{profile.religion}</p>
              )}
            </div>
            <div className="info-item">
              <label>Disability</label>
              {editMode ? (
                <input name="disability" className="edit-input" value={profile.disability} onChange={handleChange} />
              ) : (
                <p>{profile.disability}</p>
              )}
            </div>
            <div className="info-item">
              <label>Ethnic Group</label>
              {editMode ? (
                <input name="ethnicGroup" className="edit-input" value={profile.ethnicGroup} onChange={handleChange} />
              ) : (
                <p>{profile.ethnicGroup}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
