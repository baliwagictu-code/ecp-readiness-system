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

      <div className="profile-info-box">
        <h3>Personal Information</h3>

        <div className="info-grid">
          <div className="info-item">
            <label>Address</label>
            {editMode ? (
              <input name="address" className="edit-input" value={profile.address} onChange={handleChange} />
            ) : (
              <p>{profile.address}</p>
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
        </div>
      </div>
    </div>
  );
}
