import React, { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import exportFromJSON from "export-from-json";
import Head from "../../../../layout/head/Head";
import Content from "../../../../layout/content/Content";
import { Icon } from "../../../../components/Component";
import { useGetSignupTrends } from "../../../../api/analytics";
import LoadingSpinner from "../../../components/spinner";
import DateRangeFilter from "../tables/date-range-filter";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { AnalyticsTopBar, AnalyticsFetchingPill, AnalyticsCardOverlay } from "./AnalyticsLoader";
import "./signup-trends.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const PRESET_OPTIONS = [
  { label: "Last 7 Days", value: "7d", days: 7 },
  { label: "Last 30 Days", value: "30d", days: 30 },
  { label: "Last 90 Days", value: "90d", days: 90 },
  { label: "This Year", value: "1y", days: 365 },
];

const GRANULARITY_OPTIONS = [
  { label: "Daily", value: "day" },
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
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

const SignupTrends = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters from query params
  const granularity = searchParams.get("granularity") || "day";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const compare = searchParams.get("compare") === "true";
  const userQuality = searchParams.get("userQuality") || "all";
  const usageSegment = searchParams.get("usageSegment") || "all";
  const channel = searchParams.get("channel") || "all";

  // Local UI state
  const [chartType, setChartType] = useState("line"); // "line" | "bar"
  const [isExporting, setIsExporting] = useState(false);

  const formatLagosDate = (date) => {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  };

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
      if (value === undefined || value === null || value === "" || value === "all") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      return next;
    });
  };

  const { data: response, isLoading, isFetching, refetch } = useGetSignupTrends({
    granularity,
    startDate,
    endDate,
    compare,
    userQuality,
    usageSegment,
    channel,
  });

  const trendsData = response?.data?.data || null;
  const breakdownSeries = trendsData?.breakdownSeries || trendsData?.series || [];

  const chartConfig = useMemo(() => {
    if (!trendsData || !breakdownSeries.length) {
      return { labels: [], datasets: [] };
    }

    const labels = breakdownSeries.map((item) => item.label);
    const currentCounts = breakdownSeries.map((item) => item.count);
    const realCounts = breakdownSeries.map((item) => item.realUsers ?? 0);
    const activeCounts = breakdownSeries.map((item) => item.activeUsers ?? 0);

    const datasets = [
      {
        label: compare ? "Current Period (Total)" : "Total Signups",
        data: currentCounts,
        borderColor: "#007bff",
        backgroundColor: chartType === "bar" ? "#007bff" : "rgba(0, 123, 255, 0.10)",
        borderWidth: 2,
        tension: 0.35,
        fill: chartType === "line",
        pointBackgroundColor: "#007bff",
        pointRadius: breakdownSeries.length > 45 ? 1 : 4,
        pointHoverRadius: 6,
      },
      {
        label: "Real / Verified Users",
        data: realCounts,
        borderColor: "#10b981",
        backgroundColor: chartType === "bar" ? "#10b981" : "rgba(16, 185, 129, 0.08)",
        borderWidth: 2,
        tension: 0.35,
        fill: false,
        pointBackgroundColor: "#10b981",
        pointRadius: breakdownSeries.length > 45 ? 1 : 3,
        pointHoverRadius: 5,
      },
      {
        label: "Active in App",
        data: activeCounts,
        borderColor: "#8b5cf6",
        backgroundColor: chartType === "bar" ? "#8b5cf6" : "rgba(139, 92, 246, 0.08)",
        borderWidth: 2,
        tension: 0.35,
        fill: false,
        pointBackgroundColor: "#8b5cf6",
        pointRadius: breakdownSeries.length > 45 ? 1 : 3,
        pointHoverRadius: 5,
      },
    ];

    if (compare && trendsData.comparison?.series) {
      const prevCounts = trendsData.comparison.series.map((item) => item.count);
      datasets.push({
        label: "Previous Period (Total)",
        data: prevCounts,
        borderColor: "#94a3b8",
        backgroundColor: chartType === "bar" ? "#cbd5e1" : "rgba(148, 163, 184, 0.1)",
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.35,
        fill: false,
        pointBackgroundColor: "#94a3b8",
        pointRadius: trendsData.comparison.series.length > 45 ? 1 : 3,
        pointHoverRadius: 5,
      });
    }

    return { labels, datasets };
  }, [trendsData, breakdownSeries, compare, chartType]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        align: "end",
        labels: {
          boxWidth: 12,
          font: { size: 12, weight: "500" },
          color: "#475569",
        },
      },
      tooltip: {
        mode: "index",
        intersect: false,
        backgroundColor: "#0f172a",
        titleFont: { size: 12, weight: "600" },
        bodyFont: { size: 12 },
        padding: 10,
        callbacks: {
          label: (context) => {
            const label = context.dataset.label || "";
            const value = context.parsed.y ?? 0;
            return ` ${label}: ${value.toLocaleString()} users`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 11 },
          color: "#64748b",
          maxRotation: 45,
          autoSkip: true,
          maxTicksLimit: 14,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#f1f5f9" },
        ticks: {
          precision: 0,
          font: { size: 11 },
          color: "#64748b",
        },
      },
    },
  };

  const handleExport = (exportFormat = "csv") => {
    if (!trendsData || !breakdownSeries.length) return;
    setIsExporting(true);

    try {
      const fileName = `paymint-signup-trends-${granularity}-${trendsData.startDate}-to-${trendsData.endDate}`;
      const pairedList = trendsData.comparison?.paired || [];

      const exportRows = breakdownSeries.map((item, idx) => {
        const row = {
          date: item.date,
          label: item.label,
          new_users: item.count,
          real_users: item.realUsers ?? 0,
          real_rate_pct: item.realRate ?? 0,
          active_users: item.activeUsers ?? 0,
          active_rate_pct: item.activeRate ?? 0,
          transacted_users: item.transactedUsers ?? 0,
          transacted_rate_pct: item.transactedRate ?? 0,
          bill_payment_users: item.billPaymentUsers ?? 0,
          fintech_users: item.fintechUsers ?? 0,
          hybrid_users: item.hybridUsers ?? 0,
          app_only_users: item.appOnlyUsers ?? 0,
          cumulative_users: item.cumulative,
        };

        if (compare && pairedList[idx]) {
          const pair = pairedList[idx];
          row.previous_period_date = pair.previous?.date || "—";
          row.previous_period_users = pair.previous?.count ?? 0;
          row.difference = pair.diff;
          row.percentage_growth = `${pair.percentageChange}%`;
        }

        return row;
      });

      const exportType = exportFormat === "xls" ? exportFromJSON.types.xls : exportFromJSON.types.csv;
      exportFromJSON({ data: exportRows, fileName, exportType });
    } catch (err) {
      console.error("Signup trends export error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const summary = trendsData?.summary || {
    currentTotal: 0,
    dailyAverage: 0,
    peakCount: 0,
  };

  const qSummary = trendsData?.qualitySummary || {
    totalSignups: summary.currentTotal,
    realUsers: 0,
    nonRealUsers: 0,
    realUserRate: 0,
    activeUsers: 0,
    activeRate: 0,
    transactedUsers: 0,
    transactedRate: 0,
    billPaymentUsers: 0,
    fintechUsers: 0,
    hybridUsers: 0,
    appOnlyUsers: 0,
  };

  const currentPreset = searchParams.get("preset") || (!startDate && !endDate ? "30d" : "");

  return (
    <div className="sut-wrapper">
      <AnalyticsTopBar isFetching={isFetching} />
      <Head title="Signup Trends Analytics | Paymint Admin" />
      <Content>
        {/* Header Block */}
        <div className="sut-header-block">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h2 className="sut-title mb-0">Signup Trends & User Quality</h2>
              <AnalyticsFetchingPill isFetching={isFetching} label="Crunching signup quality..." />
            </div>
            <p className="sut-subtitle">
              Track total signups vs. real verified users, active app users, and Bill-Pay vs. Fintech usage in Africa/Lagos (WAT, UTC+1).
            </p>
          </div>
          <div className="sut-actions">
            <button
              type="button"
              className="sut-btn sut-btn-outline"
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh data"
            >
              <span>{isFetching ? "Refreshing..." : "🔄 Refresh"}</span>
            </button>
            <button
              type="button"
              className="sut-btn sut-btn-export"
              onClick={() => handleExport("csv")}
              disabled={isExporting || isLoading || isFetching || !breakdownSeries.length}
              title="Export Signup Intake Data as CSV (Zero PII)"
            >
              <Icon name="download-cloud" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              className="sut-btn sut-btn-export-excel"
              onClick={() => handleExport("xls")}
              disabled={isExporting || isLoading || isFetching || !breakdownSeries.length}
              title="Export Signup Intake Data as Excel"
            >
              <Icon name="file-excel" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="sut-kpi-grid analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Updating intake KPIs..." />
          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Total New Users</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-primary">👥</div>
            </div>
            <h3 className="sut-kpi-value">{summary.currentTotal.toLocaleString()}</h3>
            <span className="sut-kpi-subtext">
              {compare && summary.growthRate !== undefined ? (
                <span className={summary.growthRate >= 0 ? "sut-badge-positive" : "sut-badge-negative"}>
                  {summary.growthRate >= 0 ? `+${summary.growthRate}%` : `${summary.growthRate}%`} vs prior
                </span>
              ) : (
                `Avg ${summary.dailyAverage}/day · Peak ${summary.peakCount}`
              )}
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Real / Verified Users</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-success">✅</div>
            </div>
            <h3 className="sut-kpi-value" style={{ color: "#059669" }}>
              {qSummary.realUsers.toLocaleString()}
              <span style={{ fontSize: "14px", fontWeight: 600, marginLeft: "6px", color: "#10b981" }}>
                ({qSummary.realUserRate}%)
              </span>
            </h3>
            <span className="sut-kpi-subtext">
              {qSummary.nonRealUsers.toLocaleString()} unverified / flagged / burner
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Active in App</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-info">⚡</div>
            </div>
            <h3 className="sut-kpi-value" style={{ color: "#6d28d9" }}>
              {qSummary.activeUsers.toLocaleString()}
              <span style={{ fontSize: "14px", fontWeight: 600, marginLeft: "6px", color: "#8b5cf6" }}>
                ({qSummary.activeRate}%)
              </span>
            </h3>
            <span className="sut-kpi-subtext">
              {qSummary.appOnlyUsers.toLocaleString()} browsing / app-only · {qSummary.transactedUsers.toLocaleString()} transacted ({qSummary.transactedRate}%)
            </span>
          </div>

          <div className="sut-kpi-card">
            <div className="sut-kpi-header">
              <span className="sut-kpi-label">Bill Pay vs. Fintech</span>
              <div className="sut-kpi-icon-badge sut-kpi-icon-warning">💳</div>
            </div>
            <h3 className="sut-kpi-value" style={{ fontSize: "18px", paddingTop: "2px" }}>
              {qSummary.billPaymentUsers.toLocaleString()} Bill · {qSummary.fintechUsers.toLocaleString()} Fintech
            </h3>
            <span className="sut-kpi-subtext">
              {qSummary.hybridUsers.toLocaleString()} Hybrid (both) · {trendsData ? `${trendsData.startDate} → ${trendsData.endDate}` : "WAT"}
            </span>
          </div>
        </div>

        {/* Controls & Filter Toolbar */}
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

          <div className="sut-control-group" style={{ flexWrap: "wrap" }}>
            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "145px" }}
              value={userQuality}
              onChange={(e) => updateParam("userQuality", e.target.value)}
              disabled={isFetching}
              title="Filter by user quality"
            >
              {QUALITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "175px" }}
              value={usageSegment}
              onChange={(e) => updateParam("usageSegment", e.target.value)}
              disabled={isFetching}
              title="Filter by how users use Paymint"
            >
              {SEGMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "125px" }}
              value={channel}
              onChange={(e) => updateParam("channel", e.target.value)}
              disabled={isFetching}
              title="Filter by signup channel"
            >
              {CHANNEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="sut-segmented">
              {GRANULARITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sut-segmented-btn ${granularity === opt.value ? "active" : ""}`}
                  onClick={() => updateParam("granularity", opt.value)}
                  disabled={isFetching}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="sut-segmented">
              <button
                type="button"
                className={`sut-segmented-btn ${chartType === "line" ? "active" : ""}`}
                onClick={() => setChartType("line")}
                title="Line Chart"
              >
                <span>📈 Line</span>
              </button>
              <button
                type="button"
                className={`sut-segmented-btn ${chartType === "bar" ? "active" : ""}`}
                onClick={() => setChartType("bar")}
                title="Bar Chart"
              >
                <span>📊 Bar</span>
              </button>
            </div>

            <button
              type="button"
              className={`sut-toggle-compare ${compare ? "active" : ""}`}
              onClick={() => updateParam("compare", !compare)}
              disabled={isFetching}
              title="Compare with prior period of equal length"
            >
              <span>{compare ? "☑ Comparing Prior" : "☐ Compare Prior"}</span>
            </button>
          </div>
        </div>

        {/* Main Chart Card */}
        <div className="sut-card analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Updating intake curves..." />
          <div className="sut-card-header">
            <div>
              <h5 className="sut-card-title">Signup Intake vs. Real & Active Users</h5>
              <p className="sut-card-subtitle">
                {compare
                  ? `Blue: ${trendsData?.startDate} to ${trendsData?.endDate} | Gray dashed: ${trendsData?.comparison?.previousStartDate} to ${trendsData?.comparison?.previousEndDate}`
                  : `Showing total signups alongside real verified users and active app users (${granularity})`}
              </p>
            </div>
            <div className="d-flex align-items-center gap-2">
              <span className="badge badge-dim badge-outline-primary">
                {breakdownSeries.length} {granularity} buckets
              </span>
            </div>
          </div>
          <div className="sut-chart-container">
            {isLoading ? (
              <div style={{ padding: "80px 0", textAlign: "center" }}>
                <LoadingSpinner />
                <p style={{ marginTop: "12px", color: "#64748b", fontSize: "13px" }}>
                  Calculating signup quality & intake curves...
                </p>
              </div>
            ) : chartConfig.labels.length === 0 ? (
              <div style={{ padding: "80px 0", textAlign: "center", color: "#64748b" }}>
                <p>No user signups found for this date range and filter combination.</p>
              </div>
            ) : chartType === "line" ? (
              <Line data={chartConfig} options={chartOptions} />
            ) : (
              <Bar data={chartConfig} options={chartOptions} />
            )}
          </div>
        </div>

        {/* Detailed Breakdown Table Card */}
        <div className="sut-card analytics-card-relative">
          <AnalyticsCardOverlay isFetching={isFetching && !isLoading} message="Updating intake breakdown..." />
          <div className="sut-card-header">
            <div>
              <h5 className="sut-card-title">Detailed Intake & Quality Breakdown Table</h5>
              <p className="sut-card-subtitle">
                Per-interval signups, real verified count, active app users, and Bill Payment vs. Fintech split.
              </p>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                onClick={() => handleExport("csv")}
                disabled={!breakdownSeries.length}
              >
                <Icon name="download-cloud" />
                <span>Export CSV Table</span>
              </button>
            </div>
          </div>
          <div className="sut-table-wrapper">
            <table className="sut-table">
              <thead>
                <tr>
                  <th>Interval / Date</th>
                  <th>New Users</th>
                  <th>Real Users</th>
                  <th>Active in App</th>
                  <th>Transacted</th>
                  <th>Bill Pay</th>
                  <th>Fintech</th>
                  <th>Hybrid</th>
                  <th>Cumulative</th>
                  {compare && (
                    <>
                      <th>Prior Period</th>
                      <th>Diff</th>
                      <th>Growth (%)</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={compare ? 12 : 9} style={{ textAlign: "center", padding: "40px" }}>
                      <LoadingSpinner />
                    </td>
                  </tr>
                ) : !trendsData || breakdownSeries.length === 0 ? (
                  <tr>
                    <td colSpan={compare ? 12 : 9} style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                      No data available for the selected interval.
                    </td>
                  </tr>
                ) : (
                  breakdownSeries.map((item, idx) => {
                    const total = summary.currentTotal || 1;
                    const pair = trendsData.comparison?.paired?.[idx];

                    return (
                      <tr key={item.date}>
                        <td>
                          <b>{item.label}</b>
                          <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>
                            {item.date}
                          </span>
                        </td>
                        <td>
                          <span className="sut-count-badge">{item.count.toLocaleString()}</span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: "#059669" }}>
                            {(item.realUsers ?? 0).toLocaleString()}
                          </span>
                          <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "4px" }}>
                            ({item.realRate ?? 0}%)
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: "#6d28d9" }}>
                            {(item.activeUsers ?? 0).toLocaleString()}
                          </span>
                          <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "4px" }}>
                            ({item.activeRate ?? 0}%)
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: "#0f172a" }}>
                            {(item.transactedUsers ?? 0).toLocaleString()}
                          </span>
                          <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "4px" }}>
                            ({item.transactedRate ?? 0}%)
                          </span>
                        </td>
                        <td>{(item.billPaymentUsers ?? 0).toLocaleString()}</td>
                        <td>{(item.fintechUsers ?? 0).toLocaleString()}</td>
                        <td>{(item.hybridUsers ?? 0).toLocaleString()}</td>
                        <td>
                          <div className="sut-cum-progress">
                            <span>{item.cumulative.toLocaleString()}</span>
                            <div className="sut-bar-bg">
                              <div
                                className="sut-bar-fill"
                                style={{ width: `${Math.min(100, (item.cumulative / total) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        {compare && pair && (
                          <>
                            <td>
                              <span style={{ color: "#64748b" }}>
                                {pair.previous?.count?.toLocaleString() ?? 0}
                              </span>
                            </td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 600,
                                  color: pair.diff > 0 ? "#059669" : pair.diff < 0 ? "#dc2626" : "#64748b",
                                }}
                              >
                                {pair.diff > 0 ? `+${pair.diff}` : pair.diff}
                              </span>
                            </td>
                            <td>
                              <span
                                className={
                                  pair.percentageChange > 0
                                    ? "sut-badge-positive"
                                    : pair.percentageChange < 0
                                    ? "sut-badge-negative"
                                    : ""
                                }
                              >
                                {pair.percentageChange > 0
                                  ? `+${pair.percentageChange}%`
                                  : `${pair.percentageChange}%`}
                              </span>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Content>
    </div>
  );
};

export default SignupTrends;
