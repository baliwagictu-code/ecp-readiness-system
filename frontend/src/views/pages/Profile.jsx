import MainLayout from "../layouts/MainLayout";

export default function Profile() {
  const email = localStorage.getItem("userEmail");

  return (
    <MainLayout>
      <h1 style={{ color: "#1E4C8A" }}>My Profile</h1>

      <div className="card">
        <h3>Basic Information</h3>

        <div style={{ marginTop: "15px", lineHeight: "1.8rem" }}>
          <p><strong>Name:</strong> Juan Dela Cruz</p>
          <p><strong>School:</strong> Example Elementary School</p>
          <p><strong>Position:</strong> Teacher III</p>
          <p><strong>Email:</strong> {email}</p>
        </div>
      </div>
    </MainLayout>
  );
}
