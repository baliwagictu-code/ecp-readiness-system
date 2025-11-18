import MainLayout from "../layouts/MainLayout";
import { Link } from "react-router-dom";

export default function ReadinessChecker() {
  return (
    <MainLayout>
      <h1 style={{ color: "#1E4C8A" }}>Promotion Readiness</h1>

      <div className="card">
        <label className="mb-2"><strong>Select Target Position:</strong></label>
        <select className="form-control mb-3">
          <option>Teacher III → Teacher IV</option>
          <option>Teacher II → Teacher III</option>
          <option>Teacher I → Teacher II</option>
        </select>

        <Link to="/readiness/result" className="btn btn-success">
          Check Now
        </Link>
      </div>
    </MainLayout>
  );
}
