import React from "react";
import { Badge } from "reactstrap";
import { Icon } from "../../../../../components/Component";
import { formatDateWithTime } from "../../../../../utils/Utils";

const safeFormatTime = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return formatDateWithTime(parsed);
};

const getAttemptStatusStyle = (status) => {
  const s = (status || "").toLowerCase();
  if (s === "success" || s === "completed") {
    return {
      color: "success",
      label: "Success",
      bg: "#f0fdf4",
      border: "#bbf7d0",
      text: "#166534",
    };
  }
  if (s === "pending" || s === "processing") {
    return {
      color: "warning",
      label: "Pending",
      bg: "#fffbeb",
      border: "#fde68a",
      text: "#92400e",
    };
  }
  if (s === "timeout") {
    return {
      color: "warning",
      label: "Timeout",
      bg: "#fff7ed",
      border: "#fed7aa",
      text: "#9a3412",
    };
  }
  return {
    color: "danger",
    label: s === "error" ? "Error" : "Failed",
    bg: "#fef2f2",
    border: "#fecaca",
    text: "#991b1b",
  };
};

export const TransactionFallbackBadges = ({ meta, status, compact = false }) => {
  if (!meta) return null;

  const needsManualRefund = Boolean(meta.needsManualIntervention || meta.refundFailed);
  const history = Array.isArray(meta.fallbackHistory) ? meta.fallbackHistory : [];
  const hasMultipleAttempts = history.length > 1;
  const isRescuedSuccess =
    (meta.deferredFallbackRescued || hasMultipleAttempts) && status === "success";
  const isDeferredPending =
    meta.deferredFallbackRescued && (status === "pending" || status === "processing");

  if (!needsManualRefund && !isRescuedSuccess && !isDeferredPending) {
    return null;
  }

  return (
    <span className={`d-inline-flex align-items-center flex-wrap gap-1 ${compact ? "ms-1" : ""}`}>
      {needsManualRefund && (
        <Badge color="danger" className="badge-sm" style={{ fontSize: "10px" }}>
          Manual Refund Required
        </Badge>
      )}
      {isRescuedSuccess && (
        <Badge color="info" className="badge-sm" style={{ fontSize: "10px" }}>
          {meta.deferredFallbackRescued ? "Deferred Fallback Rescued" : "Fallback Rescued"}
        </Badge>
      )}
      {isDeferredPending && (
        <Badge color="warning" className="badge-sm" style={{ fontSize: "10px" }}>
          Routed to Fallback
        </Badge>
      )}
    </span>
  );
};

export const TransactionFallbackDetails = ({ meta, status, reference }) => {
  if (!meta) return null;

  const needsManualRefund = Boolean(meta.needsManualIntervention || meta.refundFailed);
  const history = Array.isArray(meta.fallbackHistory) ? meta.fallbackHistory : [];
  const hasFallbackHistory = history.length > 0;
  const hasActiveAltRef =
    meta.activeAttemptReference && meta.activeAttemptReference !== reference;

  if (!needsManualRefund && !hasFallbackHistory && !hasActiveAltRef) {
    return null;
  }

  const winningEntry =
    [...history].reverse().find((h) => (h?.status || "").toLowerCase() === "success") ||
    null;

  return (
    <div className="d-flex flex-column gap-2 mt-2 mb-2">
      {needsManualRefund && (
        <div
          style={{
            padding: "12px 14px",
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            color: "#991b1b",
          }}
        >
          <div className="d-flex align-items-center gap-2 fw-bold" style={{ fontSize: "13px" }}>
            <Icon name="alert-circle" />
            <span>Manual Refund Required</span>
          </div>
          <div style={{ fontSize: "12px", marginTop: "4px", color: "#7f1d1d" }}>
            Automatic wallet refund failed for this transaction. Please verify the wallet ledger
            and process a manual refund if the user has not been credited.
          </div>
          {(meta.refundError || meta.refundFailedAt) && (
            <div style={{ fontSize: "11px", marginTop: "6px", color: "#991b1b" }}>
              {meta.refundError && (
                <div>
                  <strong>Error:</strong> {meta.refundError}
                </div>
              )}
              {safeFormatTime(meta.refundFailedAt) && (
                <div>
                  <strong>Failed At:</strong> {safeFormatTime(meta.refundFailedAt)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {(hasFallbackHistory || hasActiveAltRef) && (
        <div
          style={{
            padding: "12px 14px",
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
          }}
        >
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <span className="fw-bold text-dark" style={{ fontSize: "13px" }}>
                Fallback History ({history.length} {history.length === 1 ? "attempt" : "attempts"})
              </span>
              {meta.deferredFallbackRescued && (
                <Badge color="info" className="badge-sm" style={{ fontSize: "10px" }}>
                  Deferred (Async)
                </Badge>
              )}
              {winningEntry && status === "success" && history.length > 1 && (
                <Badge color="success" className="badge-sm" style={{ fontSize: "10px" }}>
                  Rescued by {String(winningEntry.provider || "fallback").toUpperCase()}
                </Badge>
              )}
            </div>
            {hasActiveAltRef && (
              <span className="text-muted" style={{ fontSize: "11px" }}>
                Active Attempt Ref: <code>{meta.activeAttemptReference}</code>
              </span>
            )}
          </div>

          {hasFallbackHistory && (
            <div className="d-flex flex-column gap-2">
              {history.map((entry, idx) => {
                const st = getAttemptStatusStyle(entry?.status);
                const attemptNum = entry?.attempt ?? idx + 1;
                const timeDisplay =
                  safeFormatTime(entry?.failedAt) || safeFormatTime(entry?.timestamp);

                return (
                  <div
                    key={`${entry?.reference || idx}-${attemptNum}`}
                    style={{
                      padding: "8px 12px",
                      backgroundColor: "#ffffff",
                      border: `1px solid ${st.border}`,
                      borderRadius: "6px",
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                      <div className="d-flex align-items-center flex-wrap gap-2">
                        <span
                          className="fw-bold"
                          style={{ fontSize: "12px", color: "#334155" }}
                        >
                          #{attemptNum} {String(entry?.provider || "unknown").toUpperCase()}
                        </span>
                        {entry?.productName && (
                          <span className="text-muted" style={{ fontSize: "12px" }}>
                            ({entry.productName})
                          </span>
                        )}
                        <Badge color={st.color} className="badge-sm" style={{ fontSize: "10px" }}>
                          {st.label}
                        </Badge>
                        {entry?.deferred && (
                          <Badge color="secondary" className="badge-sm" style={{ fontSize: "10px" }}>
                            Async Fallback
                          </Badge>
                        )}
                      </div>
                      {timeDisplay && (
                        <span className="text-muted" style={{ fontSize: "11px" }}>
                          {timeDisplay}
                        </span>
                      )}
                    </div>

                    <div
                      className="d-flex flex-wrap gap-3 mt-1 text-muted"
                      style={{ fontSize: "11px" }}
                    >
                      {entry?.reference && (
                        <span>
                          Ref: <code>{entry.reference}</code>
                        </span>
                      )}
                      {entry?.providerReference && (
                        <span>
                          Provider Ref: <code>{entry.providerReference}</code>
                        </span>
                      )}
                    </div>

                    {entry?.error && (
                      <div
                        style={{
                          fontSize: "11px",
                          marginTop: "4px",
                          color: "#b91c1c",
                          wordBreak: "break-word",
                        }}
                      >
                        Reason: {entry.error}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
