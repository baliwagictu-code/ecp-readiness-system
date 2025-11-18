import { useState } from "react";
import MainLayout from "../layouts/MainLayout";

export default function AddAchievement() {
  const [title, setTitle] = useState("");
  const [hours, setHours] = useState("");
  const [date, setDate] = useState("");

  return (
    <MainLayout>
      <h2>Add Achievement</h2>

      <div className="card p-3">
        <input
          type="text"
          placeholder="Achievement Title"
          className="form-control mb-3"
          onChange={(e) => setTitle(e.target.value)}
        />

        <input
          type="number"
          placeholder="Hours (optional)"
          className="form-control mb-3"
          onChange={(e) => setHours(e.target.value)}
        />

        <input
          type="date"
          className="form-control mb-3"
          onChange={(e) => setDate(e.target.value)}
        />

        <button className="btn btn-success">Save Achievement</button>
      </div>
    </MainLayout>
  );
}
