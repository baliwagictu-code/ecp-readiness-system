import "./ReadinessChecker.css";
<<<<<<< HEAD
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { ResponsiveContainer, RadialBarChart, RadialBar } from "recharts";
import { fetchOwnReadiness } from "../../services/readinessApi";

const RADIAL_COLOR = "#1e4c8a";

export default function ReadinessChecker() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSummary() {
      setLoading(true);
      try {
        const { data } = await fetchOwnReadiness();
        if (isMounted) {
          setSummary(data);
          setError(null);
        }
      } catch (err) {
        const message = err?.response?.data?.message || "Failed to load readiness summary";
        if (isMounted) {
          setError(message);
        }
        toast.error(message);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  const readinessScore = summary?.readinessScore ?? 0;
  const requirements = useMemo(() => summary?.requirements || [], [summary]);
  const credentialDetails = useMemo(() => summary?.metrics?.credentials?.categories || [], [summary]);
  const missingDocuments = useMemo(() => summary?.missingDocuments || [], [summary]);
  const pendingDocuments = useMemo(() => summary?.pendingDocuments || [], [summary]);
  const needsAttentionDocuments = useMemo(() => summary?.needsAttentionDocuments || [], [summary]);
  const targetPosition = summary?.targetPosition || "Master Teacher I";

  const chartData = useMemo(
    () => [
      {
        name: "Readiness",
        value: readinessScore,
        fill: RADIAL_COLOR
      }
    ],
    [readinessScore]
  );

  const actionItems = useMemo(() => {
    const messages = [];

    requirements.forEach((req) => {
      if (req.meetsRequirement) return;
      const remaining = req.required && req.value != null ? Math.max(req.required - req.value, 0) : null;
      switch (req.key) {
        case "achievements":
          if (remaining != null && remaining > 0) {
            messages.push(`Add ${remaining} more approved achievement${remaining === 1 ? "" : "s"}.`);
          }
          break;
        case "documents":
          if (remaining != null && remaining > 0) {
            messages.push(`Get ${remaining} document${remaining === 1 ? "" : "s"} approved.`);
          }
          break;
        case "ipcrf":
          messages.push(`Submit an approved IPCRF rating of ${Number(req.required || 0).toFixed(2)} or higher.`);
          break;
        case "credentials":
          credentialDetails.filter((item) => !item.met).forEach((item) => {
            messages.push(`${item.label} still awaiting approval.`);
          });
          break;
        default:
          break;
      }
    });

    missingDocuments.forEach((doc) => {
      messages.push(`${doc.label} has not been submitted.`);
    });

    pendingDocuments.forEach((doc) => {
      messages.push(`${doc.label} is pending (${doc.statusLabel}).`);
    });

    needsAttentionDocuments.forEach((doc) => {
      const base = `${doc.label} was ${doc.statusLabel.toLowerCase()}.`;
      if (doc.feedback) {
        messages.push(`${base} ${doc.feedback}`.trim());
      } else {
        messages.push(base);
      }
    });

    return Array.from(new Set(messages));
  }, [credentialDetails, missingDocuments, pendingDocuments, needsAttentionDocuments, requirements]);

  function renderRequirementValue(req) {
    if (req.key === "ipcrf") {
      const rating = Number(req.value);
      const required = Number(req.required);
      const ratingLabel = Number.isFinite(rating) ? rating.toFixed(2) : "--";
      const requiredLabel = Number.isFinite(required) ? required.toFixed(2) : "--";
      return `${ratingLabel} / ${requiredLabel}`;
    }

    const value = Number.isFinite(req.value) ? req.value : req.value ?? 0;
    return `${value}${req.required ? ` / ${req.required}` : ""}`;
=======
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { getCurrentPositionCode, setCurrentPositionCode } from "../../services/authStorage";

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
    () => getCurrentPositionCode(),
    []
  );
  const storedConfirmedTarget = useMemo(
    () => sessionStorage.getItem("readinessTargetPosition") || "",
    []
  );
  const storedCooldown = useMemo(
    () => Number(sessionStorage.getItem("readinessConfirmCooldownUntil")) || 0,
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
  const [confirmCooldownUntil, setConfirmCooldownUntil] = useState(storedCooldown);
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [showConfirmRule, setShowConfirmRule] = useState(true);
  const navigate = useNavigate();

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
          setCurrentPositionCode(serverPosition);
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

  useEffect(() => {
    if (confirmCooldownUntil && Date.now() >= confirmCooldownUntil) {
      setConfirmCooldownUntil(0);
      sessionStorage.removeItem("readinessConfirmCooldownUntil");
    }
  }, [confirmCooldownUntil]);

  const breakdown = useMemo(() => (Array.isArray(readiness?.breakdown) ? readiness.breakdown : []), [readiness]);
  const missingItems = useMemo(() => readiness?.missing || [], [readiness]);
  const recommendations = useMemo(() => readiness?.recommendations || [], [readiness]);
  const filteredRecommendations = useMemo(
    () => recommendations.filter((item) => !/achievement/i.test(item || "")),
    [recommendations]
  );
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

  function resolveNeedLink(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    if (lower.includes("education")) return { path: "/education", label: "Education" };
    if (lower.includes("experience")) return { path: "/experience", label: "Experience" };
    if (lower.includes("training")) return { path: "/training", label: "Training" };
    if (lower.includes("eligibility")) return { path: "/eligibility", label: "Eligibility" };
    if (lower.includes("performance") || lower.includes("ipcrf")) return { path: "/ipcrf", label: "IPCRF" };
    if (lower.includes("achievement")) return { path: "/achievements", label: "Achievements" };
    return null;
  }

  function handleConfirmTarget() {
    if (confirmCooldownUntil && Date.now() < confirmCooldownUntil) {
      toast.warn(`You can confirm a target once per day. Next reset: ${new Date(confirmCooldownUntil).toLocaleString()}`);
      return;
    }
    if (!validation.isValid) {
      toast.warn("Please address the target warnings before confirming.");
      return;
    }

    setConfirmedTarget(proposedTarget);
    setActiveTarget(proposedTarget);
    sessionStorage.setItem("readinessTargetPosition", proposedTarget);
    const nextReset = new Date();
    nextReset.setHours(24, 0, 0, 0);
    const resetTs = nextReset.getTime();
    setConfirmCooldownUntil(resetTs);
    sessionStorage.setItem("readinessConfirmCooldownUntil", String(resetTs));
    hasUserConfirmedRef.current = true;
    toast.success("Target position updated.");
  }

  function handleResetTarget() {
    setProposedTarget(defaultTarget);
    setConfirmedTarget(defaultTarget);
    setActiveTarget(defaultTarget);
    sessionStorage.setItem("readinessTargetPosition", defaultTarget);
    hasUserConfirmedRef.current = false;
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
  }

  return (
    <div className="readiness-container">
      <h1 className="readiness-title">Promotion Readiness Check</h1>
<<<<<<< HEAD
      <p className="readiness-subtitle">Based on your achievements, IPCRF rating, credentials, and document submissions.</p>

      {loading && <p className="readiness-loading">Crunching the latest readiness data…</p>}
      {error && !loading && <p className="readiness-error">{error}</p>}
=======
      <p className="readiness-subtitle">Choose a target position and review your eligibility requirements and readiness score.</p>

      {showConfirmRule && (
        <div className="confirm-rule-alert">
          <span className="confirm-rule-text">You can confirm a target position once per day. The limit resets daily.</span>
          <button type="button" onClick={() => setShowConfirmRule(false)} aria-label="Dismiss confirmation rule">×</button>
        </div>
      )}

      <div className="readiness-disclaimer">
        <span className="disclaimer-badge">Notice</span>
        <span className="disclaimer-text">
          The Readiness Score is an indicative, system-generated guide and does not replace DepEd’s official evaluation or guarantee approval.
        </span>
        <button type="button" className="link-button" onClick={() => setShowDisclaimer(true)}>Read more</button>
      </div>
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

      <div className="readiness-top">
        <div className="radial-chart-card">
          <div className="chart-title-row">
            <h3 className="chart-title">Overall Readiness</h3>
            <span className={`status-pill ${qualificationStatus.toLowerCase()}`}>
              {qualificationStatus.replace(/_/g, " ")}
            </span>
          </div>

<<<<<<< HEAD
          <ResponsiveContainer width="100%" height={220}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="90%"
              barSize={20}
              data={chartData}
              startAngle={180}
              endAngle={0}
            >
              <RadialBar dataKey="value" cornerRadius={10} background />
            </RadialBarChart>
          </ResponsiveContainer>

          <div className="score-text">{Math.round(readinessScore)}%</div>
=======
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
        </div>

        <div className="summary-card">
          <h3>Target Position</h3>
<<<<<<< HEAD
          <p className="summary-target">{targetPosition}</p>

          <h3>Summary</h3>
          <ul className="summary-list">
            {requirements.map((req) => (
              <li key={req.key} className="summary-item">
                <span>{req.label}</span>
                <span className={`summary-badge ${req.meetsRequirement ? "summary-badge--met" : "summary-badge--pending"}`}>
                  {renderRequirementValue(req)}
                </span>
              </li>
            ))}
          </ul>
=======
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
                disabled={!validation.isValid || proposedTarget === confirmedTarget || (confirmCooldownUntil && Date.now() < confirmCooldownUntil)}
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
        </div>
      </div>

      <h2 className="section-title">Requirements Breakdown</h2>
      <div className="requirements-grid">
<<<<<<< HEAD
        {requirements.map((req) => {
          const denominator = Number(req.required) || 0;
          const numerator = Number(req.value) || 0;
          const progress = denominator ? Math.min(numerator / denominator, 1) : req.meetsRequirement ? 1 : 0;

          return (
            <div className="req-card" key={`req-${req.key}`}>
              <h4>{req.label}</h4>
              <p className="req-value">{renderRequirementValue(req)}</p>
              <div className="req-progress">
                <div className="req-progress-fill" style={{ width: `${Math.round(progress * 100)}%` }}></div>
              </div>
              <p className={`req-status ${req.meetsRequirement ? "req-status--met" : "req-status--pending"}`}>
                {req.meetsRequirement ? "Requirement met" : "Needs attention"}
              </p>
            </div>
          );
        })}
      </div>

      <h2 className="section-title">Action Checklist</h2>
      <div className="missing-card">
        {actionItems.length === 0 ? (
          <p className="empty-state">No gaps detected. Great job!</p>
        ) : (
          <ul className="checklist">
            {actionItems.map((item, index) => (
              <li key={`todo-${index}`}>✔ {item}</li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="section-title">Credentials Snapshot</h2>
      <div className="recommendation-card">
        {credentialDetails.length === 0 ? (
          <p className="empty-state">No credential submissions yet.</p>
        ) : (
          <ul className="credential-list">
            {credentialDetails.map((item) => (
              <li key={item.key}>
                <span>{item.label}</span>
                <span className={`credential-status ${item.met ? "credential-status--met" : "credential-status--pending"}`}>
                  {item.met ? "Approved" : "Pending"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
=======
        {loading && <p className="loading-text">Loading readiness…</p>}
        {!loading && !breakdown.length && (
          <p className="empty-state">No readiness data yet. Ensure your records are approved.</p>
        )}
        {!loading && breakdown.map((item) => (
          <div className="req-card" key={item.key || item.label}>
            <h4>{item.label}</h4>
            <p className="req-value">
              {item.key === "achievement" ? item.value : `${item.value} / ${item.required}`}
            </p>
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
                <li key={index}>
                  {(() => {
                    const label = humanizeMissing(item);
                    const link = resolveNeedLink(item);
                    if (!link) return label;
                    return (
                      <>
                        {label}
                        {" "}
                        <button type="button" className="need-link" onClick={() => navigate(link.path)}>
                          Go to {link.label}
                        </button>
                      </>
                    );
                  })()}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="recommendation-card">
          <h2 className="section-title">Recommendations</h2>
          {filteredRecommendations.length === 0 ? (
            <p className="empty-state">Recommendations will appear once readiness is computed.</p>
          ) : (
            <ul>
              {filteredRecommendations.map((item, index) => (
                <li key={index}>
                  {(() => {
                    const link = resolveNeedLink(item);
                    if (!link) return item;
                    return (
                      <>
                        {item}
                        {" "}
                        <button type="button" className="need-link" onClick={() => navigate(link.path)}>
                          Go to {link.label}
                        </button>
                      </>
                    );
                  })()}
                </li>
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
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
    </div>
  );
}
