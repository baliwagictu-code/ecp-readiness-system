import "./Header.css";

export default function Header() {
  const userEmail = localStorage.getItem("userEmail");

  return (
    <header className="header">
      <h2 className="header-title">ECP Teacher Readiness System</h2>

      <div className="header-user">
        <span>{userEmail}</span>
      </div>
    </header>
  );
}
