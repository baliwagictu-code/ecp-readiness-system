import "./Profile.css";
import { useState } from "react";

export default function Profile() {
  const userEmail = localStorage.getItem("userEmail");

  const [editMode, setEditMode] = useState(false);

  const [profile, setProfile] = useState({
    name: "Juan Dela Cruz",
    email: userEmail,
    school: "Baliuag National High School",
    position: "Teacher II",
    rank: "Teacher II",
    years: 5,
    achievements: 12,
    avgIpcrf: 4.3,
    readiness: 62,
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
        <h1 className="profile-title">Teacher Profile</h1>
        <div>
          <button className="edit-btn" onClick={editMode ? handleSave : toggleEdit}>
            {editMode ? "Save Changes" : "Edit Profile"}
          </button>
        </div>
      </div>

      <div className="profile-top">
        <div className="profile-picture-box">
          <label htmlFor="profilePic" className="profile-picture">
            {profile.picture ? (
              <img src={profile.picture} alt="Profile" className="profile-img" />
            ) : (
              "JD"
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

          <p className="profile-name">{profile.name}</p>
          <p className="profile-email">{profile.email}</p>
        </div>

        <div className="profile-info-box">
          <h3>Basic Information</h3>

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
              <label>Years in Service</label>
              {editMode ? (
                <input type="number" name="years" className="edit-input" value={profile.years} onChange={handleChange} />
              ) : (
                <p>{profile.years}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <h2 className="section-title">Profile Summary</h2>

      <div className="profile-stats">
        <div className="stat-card">
          <h4>Achievements</h4>
          <p className="stat-value">{profile.achievements}</p>
        </div>

        <div className="stat-card">
          <h4>Avg. IPCRF</h4>
          <p className="stat-value">{profile.avgIpcrf}</p>
        </div>

        <div className="stat-card">
          <h4>Readiness</h4>
          <p className="stat-value">{profile.readiness}%</p>
        </div>
      </div>
    </div>
  );
}
