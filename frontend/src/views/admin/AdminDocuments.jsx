import "./AdminDocuments.css";
import { useState } from "react";
import { toast } from "react-toastify";

// Mock list for now — replace with backend later
const mockTeachers = [
  {
    id: 1,
    name: "Juan Dela Cruz",
    documents: {
      employment: true,
      ratings: true,
      rftp: true,
      tor: false,
      serviceRecord: true,
      pds: false,
    },
  },
  {
    id: 2,
    name: "Maria Santos",
    documents: {
      employment: true,
      ratings: true,
      rftp: true,
      tor: true,
      serviceRecord: true,
      pds: true,
    },
  },
];

export default function AdminDocuments() {
  const [teachers] = useState(mockTeachers);

  function approveIER(name) {
    toast.success(`IER Approved for ${name}`);
  }

  return (
    <div className="admin-docs-container">

      <h1>Document Review</h1>
      <p className="subtitle">Check submitted documents and generate IER</p>

      <div className="teacher-doc-list">
        {teachers.map((t) => (
          <div key={t.id} className="teacher-doc-card">

            <h3>{t.name}</h3>

            <table className="doc-table">
              <tbody>
                {Object.entries(t.documents).map(([key, value]) => (
                  <tr key={key}>
                    <td>{formatLabel(key)}</td>

                    <td>
                      {value ? (
                        <span className="doc-status success">Submitted</span>
                      ) : (
                        <span className="doc-status missing">Missing</span>
                      )}
                    </td>

                    <td>
                      {value && (
                        <button className="view-btn">
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <button
              className="approve-ier-btn"
              onClick={() => approveIER(t.name)}
              disabled={!allComplete(t.documents)}
            >
              Generate & Approve IER
            </button>

          </div>
        ))}
      </div>

    </div>
  );
}

// Helper functions
function allComplete(docs) {
  return Object.values(docs).every((v) => v === true);
}

function formatLabel(str) {
  return str
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase());
}
