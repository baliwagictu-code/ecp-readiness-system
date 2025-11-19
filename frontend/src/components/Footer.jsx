import "./Footer.css";

export default function Footer({ collapsed }) {
  return (
    <footer className={`footer ${collapsed ? "collapsed" : ""}`}>
      <p>© {new Date().getFullYear()} Department of Education — ECP Readiness System</p>
    </footer>
  );
}
