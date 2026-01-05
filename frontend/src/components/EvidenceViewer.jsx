import "./EvidenceViewer.css";
import { useEffect, useState } from "react";

function extractDriveFileId(url) {
  if (!url) return "";
  const patterns = [
    /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([^/&?]+)/i,
    /drive\.google\.com\/uc\?export=download&id=([^/&?]+)/i
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return "";
}

function EvidenceModal({ url, fileId, onClose }) {
  const [failed, setFailed] = useState(false);
  const previewSrc = fileId ? `https://drive.google.com/file/d/${fileId}/preview` : url;

  useEffect(() => {
    setFailed(false);
  }, [url, fileId]);

  if (!url) return null;

  function openInNewTab() {
    window.open(url, "_blank", "noopener,noreferrer");
    onClose();
  }

  return (
    <div className="td-modal-overlay td-evidence-overlay" onClick={onClose}>
      <div className="td-modal td-evidence-modal" onClick={(event) => event.stopPropagation()}>
        <div className="td-modal-header">
          <h3>Evidence Preview</h3>
          <div className="td-modal-header-actions">
            <button type="button" className="td-modal-open" onClick={openInNewTab}>
              Open in new tab ↗
            </button>
            <button type="button" className="td-modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {!failed ? (
          <iframe
            title="Evidence preview"
            className="td-modal-iframe td-evidence-iframe"
            src={previewSrc}
            onError={() => setFailed(true)}
            allowFullScreen
          />
        ) : (
          <div className="td-modal-fallback">
            <p className="muted">Preview unavailable. Open the file in a new tab.</p>
            <div className="td-modal-actions">
              {fileId && (
                <a
                  className="primary-link"
                  href={`https://drive.google.com/file/d/${fileId}/view`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Drive
                </a>
              )}
              <a
                className="secondary-link"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open original link
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function EvidenceLinkButton({ href, onOpen, label = "View Evidence", className = "" }) {
  if (!href) return <span className="muted">--</span>;
  const open = () => onOpen?.(href);
  return (
    <button type="button" className={`link-btn evidence-link-btn ${className}`.trim()} onClick={open}>
      {label}
    </button>
  );
}

export function useEvidenceViewer() {
  const [state, setState] = useState({ open: false, url: "", fileId: "" });

  function openEvidence(url) {
    if (!url) return;
    const fileId = extractDriveFileId(url);
    setState({ open: true, url, fileId });
  }

  function closeEvidence() {
    setState({ open: false, url: "", fileId: "" });
  }

  const modal = state.open ? (
    <EvidenceModal url={state.url} fileId={state.fileId} onClose={closeEvidence} />
  ) : null;

  return { openEvidence, closeEvidence, modal, state };
}
