import "./ReadinessChecker.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import {
  POSITION_TITLE_OPTIONS,
  getPositionLabel,
  getPositionMeta,
  getNextHigherPosition,
  evaluateTargetSelection
} from "../../constants/positionTitles";
import { getReadiness } from "../../services/readinessApi";

function percent(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "0.00";
  return numeric.toFixed(2);
}

function progressWidth(value, required) {
  const safeValue = Number(value) || 0;
  const safeRequired = Number(required) || 1;
  return Math.min(100, (safeValue / safeRequired) * 100);
}

function humanizeMissing(text) {
  if (!text) return "Complete the missing requirement.";
  const lower = text.toLowerCase();
  if (lower.includes("education")) return "Submit an approved education record that meets the required degree or units for your target position.";
  if (lower.includes("experience")) return "Reach the required years of relevant experience and ensure your record is approved.";
  if (lower.includes("training")) return "Complete the required training hours and upload an approved training record.";
  if (lower.includes("eligibility")) return "Provide an approved PRC/RA 1080 eligibility record.";
  if (lower.includes("performance")) return "Have at least three approved IPCRF records.";
  return text.replace(/gate/gi, "requirement");
}

function adjectivalReadiness(percentValue) {
  const value = Number(percentValue) || 0;
  if (value < 40) return { label: "Not Ready", message: "Major requirements or readiness gaps exist" };
  if (value < 60) return { label: "Emerging", message: "Initial readiness present; substantial development needed" };
  if (value < 75) return { label: "Developing", message: "Meets basic expectations; improvements required" };
  if (value < 90) return { label: "Ready", message: "Generally prepared for the target position" };
  return { label: "Highly Ready", message: "Strong readiness with minimal gaps" };
}

export default function ReadinessChecker() {
  const storedCurrentPosition = useMemo(
    () => localStorage.getItem("currentPositionCode") || "",
    []
  );
  const storedConfirmedTarget = useMemo(
    () => localStorage.getItem("readinessTargetPosition") || "",
    []
  );

  const [currentPosition, setCurrentPosition] = useState(storedCurrentPosition);
  const defaultTarget = useMemo(
    () => getNextHigherPosition(currentPosition) || POSITION_TITLE_OPTIONS[0]?.value || "",
    [currentPosition]
  );

  const [proposedTarget, setProposedTarget] = useState(storedConfirmedTarget || defaultTarget);
  const [confirmedTarget, setConfirmedTarget] = useState(storedConfirmedTarget || defaultTarget);
  const [activeTarget, setActiveTarget] = useState(storedConfirmedTarget || defaultTarget);
  const hasUserConfirmedRef = useRef(Boolean(storedConfirmedTarget));
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const validation = useMemo(
    () => evaluateTargetSelection(currentPosition, proposedTarget),
    [currentPosition, proposedTarget]
  );
  const currentMeta = useMemo(() => getPositionMeta(currentPosition), [currentPosition]);
  const targetMeta = useMemo(() => getPositionMeta(proposedTarget), [proposedTarget]);

  useEffect(() => {
    if (hasUserConfirmedRef.current) return;
    setProposedTarget(defaultTarget);
    setConfirmedTarget(defaultTarget);
    setActiveTarget(defaultTarget);
  }, [defaultTarget]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!activeTarget) return;
      setLoading(true);
      setError("");

      try {
        const response = await getReadiness({ targetPositionCode: activeTarget });
        if (cancelled) return;
        setReadiness(response?.data || null);

        const serverPosition =
          response?.data?.current_position?.code ||
          response?.data?.teacher?.positionCode ||
          response?.data?.positionCode ||
          null;

        if (serverPosition && serverPosition !== currentPosition) {
          setCurrentPosition(serverPosition);
          localStorage.setItem("currentPositionCode", serverPosition);
        }
      } catch (err) {
        if (cancelled) return;
        const message = err?.response?.data?.message || "Failed to load readiness";
        setError(message);
        toast.error(message);
        setReadiness(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [activeTarget]);

  const breakdown = useMemo(() => (Array.isArray(readiness?.breakdown) ? readiness.breakdown : []), [readiness]);
  const missingItems = useMemo(() => readiness?.missing || [], [readiness]);
  const recommendations = useMemo(() => readiness?.recommendations || [], [readiness]);
  const qualificationStatus = readiness?.qualification_status || "NOT_QUALIFIED";
  const isQualified = qualificationStatus === "QUALIFIED";

  const readinessScore = readiness?.readiness_score != null ? Number(readiness.readiness_score) : 0;
  const readinessPercent = Math.max(0, Math.min(100, readinessScore));
  const chartData = [{ name: "Readiness", value: readinessPercent, fill: "#0fa3b1" }];
  const targetLabel = readiness?.target_position?.label || getPositionLabel(activeTarget) || activeTarget || "--";
  const rating = adjectivalReadiness(readinessPercent);

  useEffect(() => {
    setActiveTarget(proposedTarget);
  }, [proposedTarget]);

  function handleConfirmTarget() {
    if (!validation.isValid) {
      toast.warn("Please address the target warnings before confirming.");
      return;
    }

    setConfirmedTarget(proposedTarget);
    setActiveTarget(proposedTarget);
    localStorage.setItem("readinessTargetPosition", proposedTarget);
    hasUserConfirmedRef.current = true;
    toast.success("Target position updated.");
  }

  function handleResetTarget() {
    setProposedTarget(defaultTarget);
    setConfirmedTarget(defaultTarget);
    setActiveTarget(defaultTarget);
    localStorage.setItem("readinessTargetPosition", defaultTarget);
    hasUserConfirmedRef.current = false;
  }

  return (
    <div className="readiness-container">
      <h1 className="readiness-title">Promotion Readiness Check</h1>
      <p className="readiness-subtitle">Choose a target position and review your eligibility requirements and readiness score.</p>
      <div className="readiness-disclaimer">
        <span className="disclaimer-badge">Notice</span>
        <span className="disclaimer-text">
          The Readiness Score is an indicative, system-generated guide and does not replace DepEd’s official evaluation or guarantee approval.
        </span>
        <button type="button" className="link-button" onClick={() => setShowDisclaimer(true)}>Read more</button>
      </div>

      <div className="readiness-top">
        <div className="radial-chart-card">
          <div className="chart-title-row">
            <h3 className="chart-title">Overall Readiness</h3>
            <span className={`status-pill ${qualificationStatus.toLowerCase()}`}>
              {qualificationStatus.replace(/_/g, " ")}
            </span>
          </div>

          <div className="chart-visual">
            <ResponsiveContainer width="100%" height={240}>
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="62%"
                outerRadius="95%"
                barSize={16}
                data={chartData}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar dataKey="value" background cornerRadius={14} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="chart-center">
              <div className="score-number">{percent(readinessPercent)}%</div>
              <div className="score-rating">{rating.label}</div>
            </div>
          </div>
          <p className="chart-target">Target: {targetLabel}</p>
          <p className="chart-rating-message">{rating.message}</p>
          {error && <p className="error-text">{error}</p>}
        </div>

        <div className="summary-card">
          <h3>Target Position</h3>
          <div className="target-select-group">
            <select
              value={proposedTarget}
              onChange={(e) => setProposedTarget(e.target.value)}
              className="target-select"
            >
              {POSITION_TITLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <div className="target-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={handleConfirmTarget}
                disabled={!validation.isValid || proposedTarget === confirmedTarget}
              >
                Confirm target
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={handleResetTarget}
              >
                Reset to default
              </button>
            </div>
          </div>

          <p className="summary-subtext">
            Default target: {getPositionLabel(defaultTarget) || "--"}. Profile target is advisory only and does not affect application eligibility.
          </p>

          <div className="pill-row">
            <span className="pill pill-ghost">Current: {currentMeta?.label || "--"}</span>
            <span className="pill pill-ghost">Target: {targetMeta?.label || "--"}</span>
            <span className={`pill ${isQualified ? "pill-success" : "pill-warn"}`}>
              {isQualified ? "All requirements met" : "Requirements pending"}
            </span>
          </div>

          {!validation.isValid && (
            <ul className="warning-list">
              {validation.messages.map((msg, idx) => (
                <li key={idx} className="warning-text">{msg}</li>
              ))}
            </ul>
          )}

          <h3>Eligibility Requirements</h3>
          {isQualified ? (
            <p className="success-text">All requirements met. Readiness score computed.</p>
          ) : (
            <p className="warning-text">Readiness score is unavailable until all requirements are met.</p>
          )}

          {Array.isArray(readiness?.explanation) && readiness.explanation.length > 0 && (
            <ul className="summary-list">
              {readiness.explanation.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <h2 className="section-title">Requirements Breakdown</h2>
      <div className="requirements-grid">
        {loading && <p className="loading-text">Loading readiness…</p>}
        {!loading && !breakdown.length && (
          <p className="empty-state">No readiness data yet. Ensure your records are approved.</p>
        )}
        {!loading && breakdown.map((item) => (
          <div className="req-card" key={item.key || item.label}>
            <h4>{item.label}</h4>
            <p className="req-value">{item.value} / {item.required}</p>
            <div className="req-progress">
              <div
                className="req-progress-fill"
                style={{ width: `${progressWidth(item.value, item.required)}%` }}
              ></div>
            </div>
            <p className="muted">Weight: {(item.weight || 0) * 100}%</p>
          </div>
        ))}
      </div>

      <div className="readiness-duo">
        <div className="missing-card">
          <h2 className="section-title">What You Still Need</h2>
          {missingItems.length === 0 ? (
              <p className="empty-state">{isQualified ? "All requirements cleared." : "Resolve the listed requirements to compute readiness."}</p>
          ) : (
            <ul>
              {missingItems.map((item, index) => (
                <li key={index}>{humanizeMissing(item)}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="recommendation-card">
          <h2 className="section-title">Recommendations</h2>
          {recommendations.length === 0 ? (
            <p className="empty-state">Recommendations will appear once readiness is computed.</p>
          ) : (
            <ul>
              {recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {showDisclaimer && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Readiness Scoring Disclaimer</h3>
              <button type="button" className="close-btn" onClick={() => setShowDisclaimer(false)} aria-label="Close disclaimer">×</button>
            </div>
            <div className="modal-body">
              <p>
                The Readiness Score shown in this system is a decision-support and self-assessment tool designed to help teachers and administrators estimate preparedness for possible reclassification or promotion under the Expanded Career Progression (ECP) framework.
              </p>
              <p>
                This score is system-generated based on uploaded and approved records (e.g., education, experience, training, and performance) and does not constitute an official evaluation, ranking, or guarantee of approval.
              </p>
              <p>The Readiness Scoring logic:</p>
              <ul>
                <li>Does not replace the official evaluation, screening, or selection processes of the Department of Education (DepEd);</li>
                <li>Does not exactly replicate DepEd’s internal deliberations, assessments, or approval mechanisms;</li>
                <li>Is intended solely to provide guidance, transparency, and developmental feedback.</li>
              </ul>
              <p>Final decisions on qualification, reclassification, promotion, or appointment remain subject to:</p>
              <ul>
                <li>Applicable DepEd Orders and issuances,</li>
                <li>Civil Service Commission (CSC) rules,</li>
                <li>Department of Budget and Management (DBM) regulations,</li>
                <li>And the judgment of authorized DepEd committees and officials.</li>
              </ul>
              <p>
                Users are advised to treat the Readiness Score as an indicative reference only, and not as a definitive or binding result.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="primary-btn" onClick={() => setShowDisclaimer(false)}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
