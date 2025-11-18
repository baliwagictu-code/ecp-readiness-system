import MainLayout from "../layouts/MainLayout";

export default function IPCRFUpload() {
  return (
    <MainLayout>
      <h1 style={{ color: "#1E4C8A" }}>IPCRF Records</h1>

      <div className="card">
        <h3>Upload IPCRF</h3>

        <input type="file" className="form-control mb-3" />

        <input type="text" className="form-control mb-3" placeholder="Final Rating (e.g. 4.28)" />

        <button className="btn btn-primary">Upload</button>
      </div>
    </MainLayout>
  );
}
