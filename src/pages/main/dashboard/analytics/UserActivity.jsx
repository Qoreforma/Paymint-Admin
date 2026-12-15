import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import exportFromJSON from "export-from-json";
import Head from "../../../../layout/head/Head";
import Content from "../../../../layout/content/Content";
import { Icon } from "../../../../components/Component";
import { useGetUserActivity, exportUserActivityApi } from "../../../../api/analytics";
import LoadingSpinner from "../../../components/spinner";
import DateRangeFilter from "../tables/date-range-filter";
import { formatter } from "../../../../utils/Utils";
import { AnalyticsTopBar, AnalyticsFetchingPill, AnalyticsCardOverlay } from "./AnalyticsLoader";
import "./user-activity.css";

const TRANSACTED_OPTIONS = [
  { label: "All Users", value: "all" },
  { label: "Transacted Only", value: "transacted" },
  { label: "Not Transacted", value: "not_transacted" },
];

const ACTIVITY_OPTIONS = [
  { label: "All Activity", value: "all" },
  { label: "Active in 7 Days", value: "active_7d" },
  { label: "Active in 30 Days", value: "active_30d" },
  { label: "Dormant (>30d / Never)", value: "dormant" },
];

const QUALITY_OPTIONS = [
  { label: "All Quality", value: "all" },
  { label: "Real Users Only", value: "real" },
  { label: "Unverified / Flagged", value: "non_real" },
];

const SEGMENT_OPTIONS = [
  { label: "All Usage Segments", value: "all" },
  { label: "Any Bill Payment", value: "any_bill_payment" },
  { label: "Bill Payment Only", value: "bill_payment_only" },
  { label: "Any Fintech / Banking", value: "any_fintech" },
  { label: "Fintech / Banking Only", value: "fintech_only" },
  { label: "Hybrid (Bill + Fintech)", value: "hybrid" },
  { label: "Trading (Crypto / Giftcard)", value: "trading" },
  { label: "App-Only (No Txns)", value: "app_only" },
  { label: "Never Used App", value: "never_used" },
];

const CHANNEL_OPTIONS = [
  { label: "All Channels", value: "all" },
  { label: "Android", value: "android" },
  { label: "iOS", value: "ios" },
  { label: "Web", value: "web" },
];

const SORT_OPTIONS = [
  { label: "Newest Signups", value: "newest" },
  { label: "Recently Active", value: "last_active" },
  { label: "Oldest Signups", value: "oldest" },
];

const LIMIT_OPTIONS = [20, 50, 100];

const SEGMENT_META = {
  bill_payment_only: { label: "Bill Pay", bg: "#eff6ff", color: "#1d4ed8" },
  fintech_only: { label: "Fintech", bg: "#ecfdf5", color: "#047857" },
  hybrid: { label: "Hybrid", bg: "#f5f3ff", color: "#6d28d9" },
  trading: { label: "Trading", bg: "#fff7ed", color: "#c2410c" },
  app_only: { label: "App-Only", bg: "#fefce8", color: "#a16207" },
  never_used: { label: "Never Used", bg: "#f1f5f9", color: "#64748b" },
};

const UserActivity = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL Query state
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const transacted = searchParams.get("transacted") || "all";
  const activityStatus = searchParams.get("activityStatus") || "all";
  const userQuality = searchParams.get("userQuality") || "all";
  const usageSegment = searchParams.get("usageSegment") || "all";
  const channel = searchParams.get("channel") || "all";
  const sort = searchParams.get("sort") || "newest";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const search = searchParams.get("search") || "";

  // Local UI state
  const [searchInput, setSearchInput] = useState(search);
  const [isExporting, setIsExporting] = useState(false);

  const updateFilter = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === undefined || value === null || value === "" || value === "all") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      if (key !== "page") {
        next.set("page", "1");
      }
      return next;
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter("search", searchInput.trim());
  };

  const { data: response, isLoading, isFetching, refetch } = useGetUserActivity({
    startDate,
    endDate,
    transacted,
    activityStatus,
    userQuality,
    usageSegment,
    channel,
    sort,
    search,
    page,
    limit,
  });

  const activityData = response?.data?.data || null;
  const records = activityData?.records || [];
  const summary = activityData?.summary || {
    totalUsers: 0,
    realUsers: 0,
    nonRealUsers: 0,
    realUserRate: 0,
    activeUsers7d: 0,
    activeUsers30d: 0,
    dormantUsers: 0,
    transactedUsers: 0,
    transactedRate: 0,
    billPaymentUsers: 0,
    fintechUsers: 0,
    hybridUsers: 0,
    appOnlyUsers: 0,
    dropoffAfterSignupDay: 0,
    medianDaysToFirstTxn: null,
    averageDaysToFirstTxn: null,
    averageSpendPerUser: 0,
    totalSpend: 0,
  };

  const handleExport = async (exportFormat = "csv") => {
    setIsExporting(true);
    try {
      const exportRecords = await exportUserActivityApi({
        startDate,
        endDate,
        transacted,
        activityStatus,
        userQuality,
        usageSegment,
        channel,
        sort,
        search,
      });

      if (!exportRecords || !exportRecords.length) return;

      const fileName = `paymint-user-activity-${new Date().toISOString().split("T")[0]}`;
      const exportRows = exportRecords.map((r) => ({
        "Anonymized User ID": r.anonymizedUserId,
        "Real User": r.isRealUser ? "Yes" : "No",
        "Quality Flags": (r.qualityReasons || []).join(", ") || "None",
        "Usage Segment": SEGMENT_META[r.usageSegment]?.label || r.usageSegment,
        "Channel": r.channel || "unknown",
        "KYC Tier": r.kycTier || 1,
        "Signup Date (WAT)": r.signupAt,
        "Last Active (WAT)": r.lastActiveAt || "Never",
        "Last Login Date (WAT)": r.lastLoginAt || "Never",
        "Login Count": r.loginCount ?? 0,
        "Top Features": (r.topFeatures || []).join(", ") || "None",
        "Days Since Signup": r.daysSinceSignup,
        "Days Since Last Active": r.daysSinceLastActive ?? "Never",
        "Has Transacted": r.hasTransacted ? "Yes" : "No",
        "First Transaction Date (WAT)": r.firstTransactionAt || "None",
        "Days to First Transaction": r.daysToFirstTransaction ?? "N/A",
        "Bill Payment Txns": r.billPaymentCount ?? 0,
        "Fintech Txns": r.fintechCount ?? 0,
        "Total Transactions": r.totalTransactions,
        "Total Spend (NGN)": r.totalSpend,
        "Status": r.status,
        "User Type": r.userType,
      }));

      const exportType = exportFormat === "xls" ? exportFromJSON.types.xls : exportFromJSON.types.csv;
      exportFromJSON({ data: exportRows, fileName, exportType });
    } catch (err) {
      console.error("User activity export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="uac-wrapper">
      <AnalyticsTopBar isFetching={isFetching} />
      <Head title="User Activity Analytics | Paymint Admin" />
      <Content>
        {/* Header Block */}
        <div className="uac-header-block">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h2 className="uac-title mb-0">User Activity & Product Segmentation</h2>
              <AnalyticsFetchingPill isFetching={isFetching} label="Loading user activity..." />
            </div>
            <p className="uac-subtitle">
              Anonymized user quality, Bill-Payment vs. Fintech segmentation, real app activity (logins + endpoint hits), and spend metrics.
            </p>
          </div>
          <div className="uac-actions">
            <button
              type="button"
              className="uac-btn uac-btn-outline"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <span>{isFetching ? "Refreshing..." : "🔄 Refresh"}</span>
            </button>
            <button
              type="button"
              className="uac-btn uac-btn-export"
              onClick={() => handleExport("csv")}
              disabled={isExporting || isLoading || isFetching || summary.totalUsers === 0}
              title="Download anonymized activity report as CSV (Zero PII)"
            >
              <Icon name="download-cloud" />
              <span>{isExporting ? "Exporting..." : "Export CSV"}</span>
            </button>
            <button
              type="button"
              className="uac-btn uac-btn-export-excel"
              onClick={() => handleExport("xls")}
              disabled={isExporting || isLoading || isFetching || summary.totalUsers === 0}
              title="Download anonymized activity report as Excel"
            >
              <Icon name="file-excel" />
              <span>{isExporting ? "Exporting..." : "Export Excel"}</span>
            </button>
          </div>
        </div>

        {/* Executive Summary Cards Grid */}
        <div className="uac-kpi-grid analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Updating activity KPIs..." />
          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">Users in Scope</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-primary">👥</div>
            </div>
            <h3 className="uac-kpi-value">{summary.totalUsers.toLocaleString()}</h3>
            <span className="uac-kpi-subtext">
              {(summary.realUsers ?? 0).toLocaleString()} real ({summary.realUserRate ?? 0}%)
            </span>
          </div>

          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">Transacted Rate</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-success">💳</div>
            </div>
            <h3 className="uac-kpi-value" style={{ color: "#059669" }}>
              {summary.transactedRate}%
            </h3>
            <span className="uac-kpi-subtext">
              {summary.transactedUsers.toLocaleString()} transacted · {(summary.appOnlyUsers ?? 0).toLocaleString()} app-only
            </span>
          </div>

          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">Bill Pay vs Fintech</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-info">🧭</div>
            </div>
            <h3 className="uac-kpi-value" style={{ fontSize: "17px", paddingTop: "2px" }}>
              {(summary.billPaymentUsers ?? 0).toLocaleString()} Bill · {(summary.fintechUsers ?? 0).toLocaleString()} Fintech
            </h3>
            <span className="uac-kpi-subtext">
              {(summary.hybridUsers ?? 0).toLocaleString()} Hybrid (both)
            </span>
          </div>

          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">7d / 30d Active</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-info">⚡</div>
            </div>
            <h3 className="uac-kpi-value">{summary.activeUsers7d.toLocaleString()}</h3>
            <span className="uac-kpi-subtext">
              30d Active: {summary.activeUsers30d.toLocaleString()} · Dormant: {summary.dormantUsers.toLocaleString()}
            </span>
          </div>

          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">Drop-off (Day 0)</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-danger">📉</div>
            </div>
            <h3 className="uac-kpi-value" style={{ color: summary.dropoffAfterSignupDay > 50 ? "#dc2626" : "#475569" }}>
              {summary.dropoffAfterSignupDay}%
            </h3>
            <span className="uac-kpi-subtext">
              1st Txn median: {summary.medianDaysToFirstTxn !== null ? `${summary.medianDaysToFirstTxn}d` : "—"}
            </span>
          </div>

          <div className="uac-kpi-card">
            <div className="uac-kpi-header">
              <span className="uac-kpi-label">Avg User Spend</span>
              <div className="uac-kpi-icon-badge uac-kpi-icon-success">💰</div>
            </div>
            <h3 className="uac-kpi-value">
              ₦{summary.averageSpendPerUser > 1000 ? `${(summary.averageSpendPerUser / 1000).toFixed(1)}k` : summary.averageSpendPerUser}
            </h3>
            <span className="uac-kpi-subtext">
              Total GMV: ₦{(summary.totalSpend / 1000000).toFixed(2)}M
            </span>
          </div>
        </div>

        {/* Toolbar & Filter Card */}
        <div className="uac-toolbar-card">
          <div className="uac-control-group" style={{ flexWrap: "wrap" }}>
            <div className="uac-segmented">
              {TRANSACTED_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`uac-segmented-btn ${transacted === opt.value ? "active" : ""}`}
                  onClick={() => updateFilter("transacted", opt.value)}
                  disabled={isFetching}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <select
              className="uac-select"
              value={activityStatus}
              onChange={(e) => updateFilter("activityStatus", e.target.value)}
              disabled={isFetching}
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="uac-select"
              value={userQuality}
              onChange={(e) => updateFilter("userQuality", e.target.value)}
              disabled={isFetching}
            >
              {QUALITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="uac-select"
              value={usageSegment}
              onChange={(e) => updateFilter("usageSegment", e.target.value)}
              disabled={isFetching}
            >
              {SEGMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="uac-select"
              value={channel}
              onChange={(e) => updateFilter("channel", e.target.value)}
              disabled={isFetching}
            >
              {CHANNEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <DateRangeFilter />
          </div>

          <div className="uac-control-group">
            <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: "6px" }}>
              <input
                type="text"
                className="uac-search-input"
                placeholder="Search USR-ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button
                type="submit"
                className="uac-btn uac-btn-outline"
                style={{ padding: "6px 10px" }}
                disabled={isFetching}
              >
                <Icon name="search" />
              </button>
            </form>

            <select
              className="uac-select"
              value={sort}
              onChange={(e) => updateFilter("sort", e.target.value)}
              disabled={isFetching}
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              className="uac-select"
              value={limit}
              onChange={(e) => updateFilter("limit", e.target.value)}
              disabled={isFetching}
            >
              {LIMIT_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  {l} per page
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* User Activity Table Card */}
        <div className="uac-card analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Fetching user records..." />
          <div className="uac-card-header">
            <div>
              <h5 className="uac-card-title">Anonymized User Activity Roster</h5>
              <p className="uac-card-subtitle">
                Showing {records.length} of {activityData?.totalRecords?.toLocaleString() || 0} users (Africa/Lagos WAT timestamps).
              </p>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                onClick={() => handleExport("csv")}
                disabled={isExporting || isLoading || isFetching || summary.totalUsers === 0}
              >
                <Icon name="download-cloud" />
                <span>Export Dataset</span>
              </button>
            </div>
          </div>

          <div className="uac-table-wrapper">
            <table className="uac-table">
              <thead>
                <tr>
                  <th>Anonymized ID</th>
                  <th>Quality</th>
                  <th>Segment</th>
                  <th>Joined (WAT)</th>
                  <th>Last Active (WAT)</th>
                  <th>Logins / Features</th>
                  <th>Txns (Bill / Fin)</th>
                  <th>Total Spend</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "50px" }}>
                      <LoadingSpinner />
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                      No user activity records found matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => {
                    const segMeta = SEGMENT_META[r.usageSegment] || {
                      label: r.usageSegment || "Unknown",
                      bg: "#f1f5f9",
                      color: "#475569",
                    };
                    return (
                      <tr key={r.anonymizedUserId}>
                        <td>
                          <span className="uac-id-badge">{r.anonymizedUserId}</span>
                          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
                            {r.channel || "unknown"} · T{r.kycTier || 1}
                          </span>
                        </td>
                        <td>
                          {r.isRealUser ? (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 600,
                                background: "#ecfdf5",
                                color: "#059669",
                              }}
                            >
                              Real
                            </span>
                          ) : (
                            <span
                              title={(r.qualityReasons || []).join(", ")}
                              style={{
                                display: "inline-block",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 600,
                                background: "#fef2f2",
                                color: "#dc2626",
                              }}
                            >
                              Non-Real
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 600,
                              background: segMeta.bg,
                              color: segMeta.color,
                            }}
                          >
                            {segMeta.label}
                          </span>
                        </td>
                        <td>
                          <span>{r.signupAt}</span>
                          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
                            {r.daysSinceSignup}d ago
                          </span>
                        </td>
                        <td>
                          {r.lastActiveAt ? (
                            <>
                              <span>{r.lastActiveAt}</span>
                              <span
                                style={{
                                  display: "block",
                                  fontSize: "11px",
                                  color: r.daysSinceLastActive > 30 ? "#dc2626" : "#64748b",
                                }}
                              >
                                {r.daysSinceLastActive}d ago
                              </span>
                            </>
                          ) : (
                            <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Never</span>
                          )}
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{r.loginCount ?? 0}</span>{" "}
                          <span style={{ fontSize: "11px", color: "#64748b" }}>logins</span>
                          {r.topFeatures?.length > 0 && (
                            <span style={{ display: "block", fontSize: "11px", color: "#475569" }}>
                              {r.topFeatures.join(", ")}
                            </span>
                          )}
                        </td>
                        <td>
                          <b>{r.totalTransactions}</b>
                          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
                            {r.billPaymentCount ?? 0} bill · {r.fintechCount ?? 0} fin
                          </span>
                        </td>
                        <td>
                          <b>{formatter("NGN").format(r.totalSpend)}</b>
                          {r.daysToFirstTransaction !== null && (
                            <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
                              1st txn: {r.daysToFirstTransaction === 0 ? "Same day" : `${r.daysToFirstTransaction}d`}
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`badge badge-dot badge-${
                              r.status === "active"
                                ? "success"
                                : r.status === "suspended" || r.status === "fraudulent"
                                ? "danger"
                                : "secondary"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {activityData && activityData.totalPages > 1 && (
            <div className="uac-pagination-bar">
              <div className="uac-page-info">
                Page <b>{activityData.page}</b> of <b>{activityData.totalPages}</b> (Total{" "}
                <b>{activityData.totalRecords.toLocaleString()}</b> users)
              </div>
              <div className="uac-page-buttons">
                <button
                  type="button"
                  className="uac-page-btn"
                  onClick={() => updateFilter("page", page - 1)}
                  disabled={page <= 1 || isFetching}
                >
                  &laquo; Prev
                </button>

                {Array.from({ length: Math.min(5, activityData.totalPages) }, (_, i) => {
                  let pageNum;
                  if (activityData.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= activityData.totalPages - 2) {
                    pageNum = activityData.totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      type="button"
                      className={`uac-page-btn ${pageNum === page ? "active" : ""}`}
                      onClick={() => updateFilter("page", pageNum)}
                      disabled={isFetching}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="uac-page-btn"
                  onClick={() => updateFilter("page", page + 1)}
                  disabled={page >= activityData.totalPages || isFetching}
                >
                  Next &raquo;
                </button>
              </div>
            </div>
          )}
        </div>
      </Content>
    </div>
  );
};

export default UserActivity;
