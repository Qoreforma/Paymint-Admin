import React from "react";
import { useSearchParams } from "react-router-dom";
import Head from "../../../../layout/head/Head";
import Content from "../../../../layout/content/Content";
import { useGetUserInsights } from "../../../../api/analytics";
import LoadingSpinner from "../../../components/spinner";
import DateRangeFilter from "../tables/date-range-filter";
import { AnalyticsTopBar, AnalyticsFetchingPill, AnalyticsCardOverlay } from "./AnalyticsLoader";
import "./signup-trends.css";

const PRESET_OPTIONS = [
  { label: "Last 7 Days", value: "7d", days: 7 },
  { label: "Last 30 Days", value: "30d", days: 30 },
  { label: "Last 90 Days", value: "90d", days: 90 },
  { label: "This Year", value: "1y", days: 365 },
];

const CHANNEL_OPTIONS = [
  { label: "All Channels", value: "all" },
  { label: "Android", value: "android" },
  { label: "iOS", value: "ios" },
  { label: "Web", value: "web" },
];

const QUALITY_OPTIONS = [
  { label: "All Quality", value: "all" },
  { label: "Real Users Only", value: "real" },
  { label: "Unverified / Flagged", value: "non_real" },
];

const UserInsights = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const channel = searchParams.get("channel") || "all";
  const userQuality = searchParams.get("userQuality") || "all";

  const formatLagosDate = (date) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);

  const handlePresetChange = (presetValue) => {
    const selected = PRESET_OPTIONS.find((p) => p.value === presetValue);
    if (!selected) return;

    const today = new Date();
    const endStr = formatLagosDate(today);
    const past = new Date();
    past.setDate(past.getDate() - (selected.days - 1));
    const startStr = formatLagosDate(past);

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("startDate", startStr);
      next.set("endDate", endStr);
      next.set("preset", presetValue);
      return next;
    });
  };

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!value || value === "all") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      return next;
    });
  };

  const { data: response, isLoading, isFetching, refetch } = useGetUserInsights({
    startDate,
    endDate,
    channel,
    userQuality,
  });

  const insights = response?.data?.data || null;
  const engagement = insights?.engagement || {
    dau: 0,
    wau: 0,
    mau: 0,
    stickinessPct: 0,
    mauBySegment: { billPayment: 0, fintech: 0, hybrid: 0, trading: 0, appOnly: 0 },
  };
  const segments = insights?.segments || {
    totalSignups: 0,
    billPaymentOnly: 0,
    fintechOnly: 0,
    hybrid: 0,
    anyBillPayment: 0,
    anyFintech: 0,
    trading: 0,
    appOnly: 0,
    neverUsed: 0,
  };
  const logins = insights?.logins || {
    totalExplicitLogins: 0,
    totalTokenRefreshes: 0,
    failedLogins: 0,
    uniqueLoggedInUsers: 0,
    byAuthType: [],
    byChannel: [],
  };
  const economics = insights?.economics || {
    realMoneySpenders: 0,
    bonusOnlySpenders: 0,
    realMoneySpenderRate: 0,
    cohortGmv: 0,
    cohortGrossProfit: 0,
    cohortPromoCost: 0,
    netProfitAfterPromo: 0,
  };

  const currentPreset = searchParams.get("preset") || (!startDate && !endDate ? "30d" : "");

  return (
    <div className="sut-wrapper">
      <AnalyticsTopBar isFetching={isFetching} />
      <Head title="User Funnel & Usage Insights | Paymint Admin" />
      <Content>
        {/* Header */}
        <div className="sut-header-block">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h2 className="sut-title mb-0">User Funnel, Engagement & Telemetry</h2>
              <AnalyticsFetchingPill isFetching={isFetching} label="Computing user insights..." />
            </div>
            <p className="sut-subtitle">
              Real-user conversion funnel, DAU/WAU/MAU stickiness, Bill-Pay vs. Fintech usage, login methods, and endpoint activity.
            </p>
          </div>
          <div className="sut-actions">
            <button
              type="button"
              className="sut-btn sut-btn-outline"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <span>{isFetching ? "Refreshing..." : "🔄 Refresh"}</span>
            </button>
          </div>
        </div>

        {/* Live Engagement KPIs */}
        <div className="sut-kpi-grid analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Updating insights..." />
          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">DAU / WAU / MAU</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-primary">📱</div>
            </div>
            <h3 className="sut-kpi-value" style={{ fontSize: "20px" }}>
              {engagement.dau.toLocaleString()} / {engagement.wau.toLocaleString()} / {engagement.mau.toLocaleString()}
            </h3>
            <span className="sut-kpi-subtext">
              Stickiness (DAU/MAU): <b>{engagement.stickinessPct}%</b>
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">30d MAU Product Split</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-success">🧭</div>
            </div>
            <h3 className="sut-kpi-value" style={{ fontSize: "17px", paddingTop: "2px" }}>
              {engagement.mauBySegment.billPayment} Bill · {engagement.mauBySegment.fintech} Fin · {engagement.mauBySegment.hybrid} Hybrid
            </h3>
            <span className="sut-kpi-subtext">
              {engagement.mauBySegment.appOnly.toLocaleString()} active app-only (no txns in 30d)
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Logins & Sessions</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-info">🔐</div>
            </div>
            <h3 className="sut-kpi-value">{logins.totalExplicitLogins.toLocaleString()}</h3>
            <span className="sut-kpi-subtext">
              {logins.uniqueLoggedInUsers.toLocaleString()} unique users · {logins.totalTokenRefreshes.toLocaleString()} refreshes · {logins.failedLogins.toLocaleString()} failed
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Cohort Window</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-warning">📅</div>
            </div>
            <h3 className="sut-kpi-value" style={{ fontSize: "16px", paddingTop: "4px" }}>
              {insights ? `${insights.startDate} → ${insights.endDate}` : "Africa/Lagos"}
            </h3>
            <span className="sut-kpi-subtext">
              {segments.totalSignups.toLocaleString()} signups evaluated
            </span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="sut-toolbar-card">
          <div className="sut-control-group">
            <div className="sut-segmented">
              {PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sut-segmented-btn ${currentPreset === opt.value ? "active" : ""}`}
                  onClick={() => handlePresetChange(opt.value)}
                  disabled={isFetching}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <DateRangeFilter />
          </div>

          <div className="sut-control-group">
            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "145px" }}
              value={userQuality}
              onChange={(e) => updateParam("userQuality", e.target.value)}
              disabled={isFetching}
            >
              {QUALITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "130px" }}
              value={channel}
              onChange={(e) => updateParam("channel", e.target.value)}
              disabled={isFetching}
            >
              {CHANNEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="sut-card" style={{ padding: "80px 0", textAlign: "center" }}>
            <LoadingSpinner />
            <p style={{ marginTop: "12px", color: "#64748b", fontSize: "13px" }}>
              Building onboarding funnel and telemetry insights...
            </p>
          </div>
        ) : (
          <>
            {/* Onboarding Funnel + Product Usage Split */}
            <div className="row g-3 mb-3">
              <div className="col-lg-7">
                <div className="sut-card h-100 analytics-card-relative">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">New User Onboarding & Activation Funnel</h5>
                      <p className="sut-card-subtitle">
                        Step-by-step drop-off from signup to repeat usage for users who joined in this window.
                      </p>
                    </div>
                  </div>
                  <div style={{ padding: "16px 20px" }}>
                    {(insights?.funnel || []).map((step) => (
                      <div key={step.key} style={{ marginBottom: "14px" }}>
                        <div className="d-flex justify-content-between align-items-center mb-1" style={{ fontSize: "13px" }}>
                          <span style={{ fontWeight: 600, color: "#0f172a" }}>{step.label}</span>
                          <span style={{ color: "#475569" }}>
                            <b>{step.count.toLocaleString()}</b> ({step.pctOfSignups}% of signups · {step.pctOfPrevious}% step conv.)
                          </span>
                        </div>
                        <div style={{ height: "10px", background: "#f1f5f9", borderRadius: "999px", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${Math.min(100, step.pctOfSignups)}%`,
                              height: "100%",
                              background: "linear-gradient(90deg, #2563eb, #10b981)",
                              borderRadius: "999px",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="col-lg-5">
                <div className="sut-card h-100 analytics-card-relative">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Cohort Usage Segmentation</h5>
                      <p className="sut-card-subtitle">
                        How users who signed up in this period actually use Paymint.
                      </p>
                    </div>
                  </div>
                  <div className="sut-table-wrapper">
                    <table className="sut-table">
                      <thead>
                        <tr>
                          <th>Segment</th>
                          <th>Users</th>
                          <th>Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { label: "Bill Payment Only", value: segments.billPaymentOnly },
                          { label: "Fintech / Banking Only", value: segments.fintechOnly },
                          { label: "Hybrid (Bill + Fintech)", value: segments.hybrid },
                          { label: "Trading (Crypto / Giftcard)", value: segments.trading },
                          { label: "App-Only (Browsing / No Txns)", value: segments.appOnly },
                          { label: "Never Used After Signup", value: segments.neverUsed },
                        ].map((row) => {
                          const share = segments.totalSignups
                            ? ((row.value / segments.totalSignups) * 100).toFixed(1)
                            : "0.0";
                          return (
                            <tr key={row.label}>
                              <td><b>{row.label}</b></td>
                              <td>{row.value.toLocaleString()}</td>
                              <td>{share}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Acquisition Quality + Channel Split */}
            <div className="row g-3 mb-3">
              <div className="col-12">
                <div className="sut-card">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Revenue Quality &amp; Cohort Promo Economics</h5>
                      <p className="sut-card-subtitle">
                        Real-money depositors vs. bonus-only spenders, and gross profit vs. promo credits given to this cohort.
                      </p>
                    </div>
                  </div>
                  <div style={{ padding: "16px 20px" }}>
                    <div className="row g-3">
                      <div className="col-6 col-md-3">
                        <div className="p-3 rounded bg-light">
                          <div style={{ fontSize: "12px", color: "#64748b" }}>Real-Money Spenders</div>
                          <div style={{ fontSize: "20px", fontWeight: 700, color: "#059669" }}>
                            {economics.realMoneySpenders.toLocaleString()} ({economics.realMoneySpenderRate}%)
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            Deposited &amp; transacted
                          </div>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-3 rounded bg-light">
                          <div style={{ fontSize: "12px", color: "#64748b" }}>Bonus-Only Spenders</div>
                          <div style={{ fontSize: "20px", fontWeight: 700, color: "#ea580c" }}>
                            {economics.bonusOnlySpenders.toLocaleString()}
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            Transacted with 0 deposits
                          </div>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-3 rounded bg-light">
                          <div style={{ fontSize: "12px", color: "#64748b" }}>Cohort GMV / Gross Profit</div>
                          <div style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>
                            ₦{economics.cohortGmv.toLocaleString()}
                          </div>
                          <div style={{ fontSize: "12px", color: "#059669", fontWeight: 600 }}>
                            Gross Profit: ₦{economics.cohortGrossProfit.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="p-3 rounded bg-light">
                          <div style={{ fontSize: "12px", color: "#64748b" }}>Promo Cost vs Net Profit</div>
                          <div style={{ fontSize: "18px", fontWeight: 700, color: economics.netProfitAfterPromo >= 0 ? "#059669" : "#dc2626" }}>
                            Net: ₦{economics.netProfitAfterPromo.toLocaleString()}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            Promo Credits: ₦{economics.cohortPromoCost.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Acquisition Quality + Login Methods */}
            <div className="row g-3 mb-3">
              <div className="col-lg-7">
                <div className="sut-card h-100">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Acquisition Quality (Organic vs. Referrals)</h5>
                      <p className="sut-card-subtitle">
                        Real-user rate, active rate, transaction conversion, and flagged accounts by source.
                      </p>
                    </div>
                  </div>
                  <div className="sut-table-wrapper">
                    <table className="sut-table">
                      <thead>
                        <tr>
                          <th>Source</th>
                          <th>Signups</th>
                          <th>Real (%)</th>
                          <th>Active (%)</th>
                          <th>Transacted (%)</th>
                          <th>Flagged</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(insights?.acquisition || []).map((a) => (
                          <tr key={a.source}>
                            <td><b>{a.label}</b></td>
                            <td>{a.signups.toLocaleString()}</td>
                            <td>{a.realUsers.toLocaleString()} ({a.realRate}%)</td>
                            <td>{a.activeUsers.toLocaleString()} ({a.activeRate}%)</td>
                            <td>{a.transactedUsers.toLocaleString()} ({a.transactedRate}%)</td>
                            <td style={{ color: a.flaggedUsers > 0 ? "#dc2626" : "#64748b" }}>
                              {a.flaggedUsers.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="col-lg-5">
                <div className="sut-card h-100">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Login Methods & Channels</h5>
                      <p className="sut-card-subtitle">
                        Passive login & session resume tracking across auth types.
                      </p>
                    </div>
                  </div>
                  <div className="sut-table-wrapper">
                    <table className="sut-table">
                      <thead>
                        <tr>
                          <th>Auth Method</th>
                          <th>Events</th>
                          <th>Unique Users</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logins.byAuthType.length === 0 ? (
                          <tr>
                            <td colSpan={3} style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>
                              No login telemetry recorded in this range yet.
                            </td>
                          </tr>
                        ) : (
                          logins.byAuthType.map((m) => (
                            <tr key={m.authType}>
                              <td><b style={{ textTransform: "capitalize" }}>{m.authType.replace("_", " ")}</b></td>
                              <td>{m.count.toLocaleString()}</td>
                              <td>{m.uniqueUsers.toLocaleString()}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Endpoints / Features + Channel Breakdown */}
            <div className="row g-3">
              <div className="col-lg-7">
                <div className="sut-card h-100">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Major Endpoint & Feature Activity</h5>
                      <p className="sut-card-subtitle">
                        Top tracked app endpoints hit during the selected range (deduplicated reads + mutations).
                      </p>
                    </div>
                  </div>
                  <div className="sut-table-wrapper">
                    <table className="sut-table">
                      <thead>
                        <tr>
                          <th>Feature</th>
                          <th>Action / Event</th>
                          <th>Unique Users</th>
                          <th>Total Hits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(insights?.topFeatures || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>
                              No feature telemetry events recorded in this range yet.
                            </td>
                          </tr>
                        ) : (
                          insights.topFeatures.map((f) => (
                            <tr key={`${f.feature}:${f.event}`}>
                              <td><b style={{ textTransform: "capitalize" }}>{f.feature.replace("_", " ")}</b></td>
                              <td><code>{f.event}</code></td>
                              <td>{f.uniqueUsers.toLocaleString()}</td>
                              <td>{f.totalHits.toLocaleString()}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="col-lg-5">
                <div className="sut-card h-100">
                  <div className="sut-card-header">
                    <div>
                      <h5 className="sut-card-title">Signup Channel Breakdown</h5>
                      <p className="sut-card-subtitle">
                        Signups, active users, and Bill Pay vs Fintech by platform.
                      </p>
                    </div>
                  </div>
                  <div className="sut-table-wrapper">
                    <table className="sut-table">
                      <thead>
                        <tr>
                          <th>Channel</th>
                          <th>Signups</th>
                          <th>Real</th>
                          <th>Active</th>
                          <th>Bill / Fin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(insights?.channels || []).length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>
                              No channel data in range.
                            </td>
                          </tr>
                        ) : (
                          insights.channels.map((c) => (
                            <tr key={c.channel}>
                              <td><b style={{ textTransform: "uppercase" }}>{c.channel}</b></td>
                              <td>{c.signups.toLocaleString()}</td>
                              <td>{c.realUsers.toLocaleString()}</td>
                              <td>{c.activeUsers.toLocaleString()}</td>
                              <td>{c.billPaymentUsers} / {c.fintechUsers}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </Content>
    </div>
  );
};

export default UserInsights;
