import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Badge, Card, Nav, NavItem, NavLink, Progress, TabContent, TabPane } from "reactstrap";
import exportFromJSON from "export-from-json";
import {
  Block,
  BlockBetween,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Col,
  Icon,
  Row,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { fetchDataProductAnalytics, useGetDataProductAnalytics } from "../../../../api/analytics";
import { formatter } from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import DateRangeFilter from "../tables/date-range-filter";
import { Doughnut, Line, Bar } from "react-chartjs-2";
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
  ArcElement,
  Filler,
} from "chart.js";
import { AnalyticsTopBar, AnalyticsFetchingPill, AnalyticsCardOverlay } from "./AnalyticsLoader";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const PERIOD_OPTIONS = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "1m" },
  { label: "This Year", value: "1y" },
];

const NETWORK_OPTIONS = [
  { label: "All Networks", value: "all" },
  { label: "MTN", value: "mtn" },
  { label: "Airtel", value: "airtel" },
  { label: "Glo", value: "glo" },
  { label: "9mobile", value: "9mobile" },
];

const CHANNEL_OPTIONS = [
  { label: "All Channels", value: "all" },
  { label: "Android", value: "android" },
  { label: "iOS", value: "ios" },
  { label: "Web", value: "web" },
  { label: "API", value: "api" },
];

const GRANULARITY_OPTIONS = [
  { label: "Daily", value: "day" },
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
];

const SORT_OPTIONS = [
  { label: "Most Purchased", value: "successCount" },
  { label: "Highest Volume (NGN)", value: "volume" },
  { label: "Highest Profit (NGN)", value: "profit" },
  { label: "Most Unique Buyers", value: "uniqueBuyers" },
  { label: "Highest Margin (%)", value: "profitMargin" },
  { label: "Highest Success Rate (%)", value: "successRate" },
  { label: "Lowest Success Rate (%)", value: "lowestSuccessRate" },
  { label: "Highest Fallback Rate (%)", value: "fallbackRate" },
];

const NETWORK_META = {
  mtn: { label: "MTN", color: "#f59e0b", badgeColor: "warning" },
  airtel: { label: "Airtel", color: "#ef4444", badgeColor: "danger" },
  glo: { label: "Glo", color: "#10b981", badgeColor: "success" },
  "9mobile": { label: "9mobile", color: "#06b6d4", badgeColor: "info" },
  other: { label: "Other", color: "#64748b", badgeColor: "secondary" },
};

const DATA_TYPE_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

const DEFAULT_DATA_TYPES = ["SME", "CORPORATE GIFTING", "GIFTING", "AWOOF DATA", "SME2", "DIRECT", "OTHER"];

const DataProductAnalytics = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const period = searchParams.get("period") || "all";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const network = searchParams.get("network") || "all";
  const provider = searchParams.get("provider") || "all";
  const dataType = searchParams.get("dataType") || "all";
  const channel = searchParams.get("channel") || "all";
  const granularity = searchParams.get("granularity") || "";

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState("bundle"); // "bundle" | "sku"
  const [expandedBundleKeys, setExpandedBundleKeys] = useState({});
  const [networkChartMetric, setNetworkChartMetric] = useState("count"); // "count" | "volume" | "profit"
  const [trendMetric, setTrendMetric] = useState("count"); // "count" | "volume"
  const [activeNetworkTab, setActiveNetworkTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("successCount");
  const [catalogStatusFilter, setCatalogStatusFilter] = useState("all"); // "all" | "active" | "inactive"
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

  const hasCustomDate = Boolean(startDate && endDate);

  const queryFilters = useMemo(
    () => ({
      period: hasCustomDate ? "custom" : period,
      startDate,
      endDate,
      network,
      provider,
      dataType,
      channel,
      granularity: granularity || undefined,
      limit: 10,
    }),
    [hasCustomDate, period, startDate, endDate, network, provider, dataType, channel, granularity]
  );

  const { data: response, isLoading, isFetching } = useGetDataProductAnalytics(queryFilters);
  const busy = isFetching || isManualRefreshing;

  const handleForceRefresh = async () => {
    try {
      setIsManualRefreshing(true);
      const freshRes = await fetchDataProductAnalytics({ ...queryFilters, refresh: true });
      queryClient.setQueryData(["data-product-analytics", queryFilters], freshRes);
    } catch {
      // keep existing cached data on error
    } finally {
      setIsManualRefreshing(false);
    }
  };

  const analytics = response?.data?.data || {
    summary: {},
    networks: [],
    dataTypes: [],
    providers: [],
    topBundlesByNetwork: [],
    topProductsByNetwork: [],
    bundles: [],
    products: [],
    trends: { labels: [], series: [] },
  };

  const summary = analytics.summary || {};
  const networks = analytics.networks || [];
  const dataTypes = analytics.dataTypes || [];
  const providers = analytics.providers || [];
  const bundles = analytics.bundles || [];
  const products = analytics.products || [];
  const topGroups =
    viewMode === "bundle" && analytics.topBundlesByNetwork?.length
      ? analytics.topBundlesByNetwork
      : analytics.topProductsByNetwork || [];
  const activeDataset = viewMode === "bundle" && bundles.length ? bundles : products;
  const trends = analytics.trends || { labels: [], series: [] };

  const topWinner = viewMode === "bundle" ? summary.topBundle || summary.topProduct : summary.topProduct;

  const updateParam = (key, value) => {
    setPage(1);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!value || value === "all") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
      return next;
    });
  };

  const handlePeriodChange = (newPeriod) => {
    setPage(1);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPeriod === "all") {
        next.delete("period");
      } else {
        next.set("period", newPeriod);
      }
      next.delete("startDate");
      next.delete("endDate");
      return next;
    });
  };

  const toggleExpandBundle = (bundleKey) => {
    setExpandedBundleKeys((prev) => ({ ...prev, [bundleKey]: !prev[bundleKey] }));
  };

  const dataTypeOptions = useMemo(() => {
    const discovered = dataTypes.map((d) => d.dataType).filter(Boolean);
    const merged = Array.from(new Set([...discovered, ...DEFAULT_DATA_TYPES]));
    return [{ label: "All Categories", value: "all" }, ...merged.map((t) => ({ label: t, value: t }))];
  }, [dataTypes]);

  const providerOptions = useMemo(() => {
    const opts = providers
      .filter((p) => p.provider)
      .map((p) => ({ label: `${p.label} (${p.successCount})`, value: p.provider }));
    return [{ label: "All Providers", value: "all" }, ...opts];
  }, [providers]);

  const filteredAndSortedItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = activeDataset.filter((item) => {
      if (catalogStatusFilter === "active" && item.isActive !== true) return false;
      if (catalogStatusFilter === "inactive" && item.isActive !== false) return false;
      if (!q) return true;
      const matchesSelf =
        (item.name || "").toLowerCase().includes(q) ||
        (item.code || "").toLowerCase().includes(q) ||
        (item.networkLabel || "").toLowerCase().includes(q) ||
        (item.dataType || "").toLowerCase().includes(q) ||
        (item.providers || []).some((p) => p.toLowerCase().includes(q));
      const matchesVariant = (item.variants || []).some(
        (v) =>
          (v.name || "").toLowerCase().includes(q) ||
          (v.code || "").toLowerCase().includes(q) ||
          (v.providers || []).some((p) => p.toLowerCase().includes(q))
      );
      return matchesSelf || matchesVariant;
    });

    const sorted = [...list].sort((a, b) => {
      if (sortBy === "lowestSuccessRate") {
        return (a.successRate || 0) - (b.successRate || 0) || (b.totalAttempts || 0) - (a.totalAttempts || 0);
      }
      return (b[sortBy] || 0) - (a[sortBy] || 0) || (b.successCount || 0) - (a.successCount || 0);
    });

    return sorted;
  }, [activeDataset, searchTerm, catalogStatusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredAndSortedItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Network Share Doughnut Data
  const networkDoughnutData = useMemo(() => {
    const getVal = (n) => {
      if (networkChartMetric === "volume") return n.volume || 0;
      if (networkChartMetric === "profit") return Math.max(0, n.profit || 0);
      return n.successCount || 0;
    };
    return {
      labels: networks.map((n) => n.label),
      datasets: [
        {
          data: networks.map(getVal),
          backgroundColor: networks.map((n) => NETWORK_META[n.network]?.color || "#64748b"),
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    };
  }, [networks, networkChartMetric]);

  // Network Trend Line Data
  const trendChartData = useMemo(() => {
    const activeNets = ["mtn", "airtel", "glo", "9mobile"].filter(
      (netKey) =>
        network === "all" ||
        network === netKey ||
        trends.series.some((pt) => (pt.byNetwork?.[netKey]?.count || 0) > 0)
    );
    if (trends.series.some((pt) => (pt.byNetwork?.other?.count || 0) > 0)) {
      activeNets.push("other");
    }
    const netsToPlot = activeNets.length ? activeNets : ["mtn", "airtel", "glo", "9mobile"];

    return {
      labels: trends.labels || [],
      datasets: netsToPlot.map((netKey) => ({
        label: NETWORK_META[netKey]?.label || netKey.toUpperCase(),
        data: (trends.series || []).map((pt) =>
          trendMetric === "volume"
            ? pt.byNetwork?.[netKey]?.volume || 0
            : pt.byNetwork?.[netKey]?.count || 0
        ),
        borderColor: NETWORK_META[netKey]?.color || "#3b82f6",
        backgroundColor: `${NETWORK_META[netKey]?.color || "#3b82f6"}22`,
        tension: 0.3,
        fill: false,
        pointRadius: 2.5,
      })),
    };
  }, [trends, trendMetric, network]);

  // Plan Category Horizontal Bar Data
  const dataTypeBarData = useMemo(() => {
    return {
      labels: dataTypes.map((d) => d.dataType),
      datasets: [
        {
          label: "Successful Purchases",
          data: dataTypes.map((d) => d.successCount),
          backgroundColor: dataTypes.map((_, idx) => DATA_TYPE_COLORS[idx % DATA_TYPE_COLORS.length]),
          borderRadius: 4,
        },
      ],
    };
  }, [dataTypes]);

  const handleExportProducts = (exportFormat = "csv") => {
    if (!filteredAndSortedItems.length) return;
    const fileName = `paymint-data-${viewMode}-${network}-${period || "custom"}-${new Date().toISOString().split("T")[0]}`;
    const exportData = filteredAndSortedItems.map((item, idx) => ({
      Rank: idx + 1,
      "Plan Name": item.name,
      ...(viewMode === "bundle"
        ? {
            "Merged SKUs": item.skuCount || 1,
            "Constituent Plans": (item.variants || []).map((v) => `${v.name} (${v.primaryProvider})`).join(" | "),
          }
        : {
            "Product Code": item.code || "-",
          }),
      Network: item.networkLabel,
      Category: item.dataType,
      Validity: item.validity || "-",
      "Catalog Status": item.isActive === true ? "Active" : item.isActive === false ? "Inactive" : "Unknown",
      Providers: (item.providers || []).join(", "),
      "Successful Purchases": item.successCount,
      "Failed / Reversed": item.failedCount,
      "Success Rate (%)": item.successRate,
      "Unique Buyers": item.uniqueBuyers,
      "Fallback Count": item.fallbackCount,
      "Fallback Rate (%)": item.fallbackRate,
      "Total Volume (NGN)": item.volume,
      "Total Profit (NGN)": item.profit,
      "Profit Margin (%)": item.profitMargin,
      "Avg Profit / Sale (NGN)": item.avgProfitPerSale,
      "Share of Network (%)": item.shareOfNetworkCountPct,
      "Share of All Data (%)": item.shareOfTotalCountPct,
    }));

    const exportType = exportFormat === "xls" ? exportFromJSON.types.xls : exportFromJSON.types.csv;
    exportFromJSON({ data: exportData, fileName, exportType });
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <React.Fragment>
      <Head title="Data Product Analytics" />
      <Content>
        <AnalyticsTopBar isFetching={busy} />
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <BlockTitle page>Data Product & Network Analytics</BlockTitle>
                <AnalyticsFetchingPill isFetching={busy} label="Updating data metrics..." />
              </div>
              <div className="text-soft">
                Compare network demand, unified data bundles (merging fallback/provider SKUs), plan categories (SME / CG / Gifting), profit margins, and fallback rates.
              </div>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <Link to="/transactions/data" className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1">
                  <Icon name="list" />
                  <span>Data Transactions</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                  onClick={handleForceRefresh}
                  disabled={busy}
                  title="Force refresh cached metrics"
                >
                  <Icon name="reload" />
                  <span>{isManualRefreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
                <div className="btn-group">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-light d-flex align-items-center gap-1"
                    onClick={() => handleExportProducts("csv")}
                    disabled={!filteredAndSortedItems.length || busy}
                  >
                    <Icon name="download-cloud" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-light d-flex align-items-center gap-1"
                    onClick={() => handleExportProducts("xls")}
                    disabled={!filteredAndSortedItems.length || busy}
                  >
                    <Icon name="file-excel" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        {/* Filter Bar */}
        <Block>
          <Card className="card-bordered">
            <div className="card-inner py-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  {PERIOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`btn btn-sm ${
                        !hasCustomDate && period === opt.value ? "btn-primary" : "btn-outline-primary"
                      }`}
                      onClick={() => handlePeriodChange(opt.value)}
                      disabled={busy}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <DateRangeFilter
                    startDate={startDate}
                    endDate={endDate}
                    onFilter={(dates) => {
                      setPage(1);
                      setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.delete("period");
                        next.set("startDate", dates.startDate);
                        next.set("endDate", dates.endDate);
                        return next;
                      });
                    }}
                  />
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto", minWidth: "135px" }}
                    value={network}
                    onChange={(e) => updateParam("network", e.target.value)}
                  >
                    {NETWORK_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto", minWidth: "160px" }}
                    value={dataType}
                    onChange={(e) => updateParam("dataType", e.target.value)}
                  >
                    {dataTypeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto", minWidth: "155px" }}
                    value={provider}
                    onChange={(e) => updateParam("provider", e.target.value)}
                  >
                    {providerOptions.map((opt) => (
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
                  >
                    {CHANNEL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </Card>
        </Block>

        {/* KPI Cards */}
        <Block>
          <Row className="g-3">
            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100 analytics-card-relative">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">Data Purchases</div>
                  <h4 className="mb-1">{(summary.totalSuccessCount || 0).toLocaleString()}</h4>
                  <div className="fs-12px text-soft">
                    Success Rate:{" "}
                    <span className="fw-semibold text-success">{(summary.successRate || 0).toFixed(1)}%</span>
                    {" · "}
                    <span>{(summary.totalFailedCount || 0).toLocaleString()} failed</span>
                  </div>
                </div>
              </Card>
            </Col>

            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">Total Volume</div>
                  <h4 className="mb-1">{formatter("NGN").format(summary.totalVolume || 0)}</h4>
                  <div className="fs-12px text-soft">
                    Avg Ticket: <span className="fw-semibold">{formatter("NGN").format(summary.avgTicketSize || 0)}</span>
                  </div>
                </div>
              </Card>
            </Col>

            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">Total Profit</div>
                  <h4 className={`mb-1 ${(summary.totalProfit || 0) >= 0 ? "text-success" : "text-danger"}`}>
                    {formatter("NGN").format(summary.totalProfit || 0)}
                  </h4>
                  <div className="fs-12px text-soft">
                    Margin: <span className="fw-semibold">{(summary.profitMargin || 0).toFixed(2)}%</span>
                    {" · "}
                    {formatter("NGN").format(summary.avgProfitPerSale || 0)}/sale
                  </div>
                </div>
              </Card>
            </Col>

            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">Top Network</div>
                  <h4 className="mb-1">{summary.topNetwork?.label || "—"}</h4>
                  <div className="fs-12px text-soft">
                    {summary.topNetwork ? (
                      <>
                        <span className="fw-semibold">{summary.topNetwork.count.toLocaleString()}</span> sales (
                        {summary.topNetwork.sharePct}%)
                      </>
                    ) : (
                      "No sales yet"
                    )}
                  </div>
                </div>
              </Card>
            </Col>

            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">#1 Best-Selling Plan</div>
                  <h6 className="mb-1 text-truncate" title={topWinner?.name || ""}>
                    {topWinner?.name || "—"}
                  </h6>
                  <div className="fs-12px text-soft">
                    {topWinner ? (
                      <>
                        <Badge color={NETWORK_META[topWinner.network]?.badgeColor || "secondary"} className="me-1">
                          {topWinner.networkLabel}
                        </Badge>
                        <span className="fw-semibold">{topWinner.count.toLocaleString()}</span> ({topWinner.sharePct}%)
                      </>
                    ) : (
                      "No sales yet"
                    )}
                  </div>
                </div>
              </Card>
            </Col>

            <Col sm="6" lg="4" xl="2">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="text-soft fs-12px text-uppercase fw-semibold mb-1">Unique Buyers & Fallback</div>
                  <h4 className="mb-1">{(summary.uniqueBuyers || 0).toLocaleString()}</h4>
                  <div className="fs-12px text-soft">
                    Fallbacks:{" "}
                    <span className={`fw-semibold ${(summary.fallbackRate || 0) > 10 ? "text-warning" : ""}`}>
                      {(summary.fallbackCount || 0).toLocaleString()} ({(summary.fallbackRate || 0).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </Block>

        {/* Network Share + Trend Charts */}
        <Block>
          <Row className="g-gs">
            <Col lg="5">
              <Card className="card-bordered h-100 analytics-card-relative">
                <AnalyticsCardOverlay isFetching={busy} message="Updating network share..." />
                <div className="card-inner">
                  <div className="card-title-group mb-3">
                    <div className="card-title">
                      <h6 className="title">Network Market Share</h6>
                    </div>
                    <div className="card-tools">
                      <div className="btn-group btn-group-sm">
                        {[
                          { key: "count", label: "Count" },
                          { key: "volume", label: "Volume" },
                          { key: "profit", label: "Profit" },
                        ].map((m) => (
                          <button
                            key={m.key}
                            type="button"
                            className={`btn ${networkChartMetric === m.key ? "btn-primary" : "btn-outline-light"}`}
                            onClick={() => setNetworkChartMetric(m.key)}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div style={{ height: "280px", display: "flex", justifyContent: "center" }}>
                    {networks.length ? (
                      <Doughnut
                        data={networkDoughnutData}
                        options={{
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: "bottom" },
                          },
                        }}
                      />
                    ) : (
                      <div className="d-flex align-items-center text-soft">No data purchases for this filter.</div>
                    )}
                  </div>
                </div>
              </Card>
            </Col>

            <Col lg="7">
              <Card className="card-bordered h-100 analytics-card-relative">
                <AnalyticsCardOverlay isFetching={busy} message="Updating network trends..." />
                <div className="card-inner">
                  <div className="card-title-group mb-3 flex-wrap gap-2">
                    <div className="card-title">
                      <h6 className="title">Network Trend Over Time ({analytics.granularity || "day"})</h6>
                    </div>
                    <div className="card-tools d-flex align-items-center gap-2 flex-wrap">
                      <div className="btn-group btn-group-sm">
                        {GRANULARITY_OPTIONS.map((g) => (
                          <button
                            key={g.value}
                            type="button"
                            className={`btn ${
                              (granularity || analytics.granularity) === g.value ? "btn-primary" : "btn-outline-light"
                            }`}
                            onClick={() => updateParam("granularity", g.value)}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className={`btn ${trendMetric === "count" ? "btn-primary" : "btn-outline-light"}`}
                          onClick={() => setTrendMetric("count")}
                        >
                          Purchases
                        </button>
                        <button
                          type="button"
                          className={`btn ${trendMetric === "volume" ? "btn-primary" : "btn-outline-light"}`}
                          onClick={() => setTrendMetric("volume")}
                        >
                          Volume
                        </button>
                      </div>
                    </div>
                  </div>
                  <div style={{ height: "280px" }}>
                    {trends.labels?.length ? (
                      <Line
                        data={trendChartData}
                        options={{
                          maintainAspectRatio: false,
                          interaction: { mode: "index", intersect: false },
                          plugins: { legend: { position: "bottom" } },
                          scales: {
                            y: { beginAtZero: true },
                          },
                        }}
                      />
                    ) : (
                      <div className="h-100 d-flex align-items-center justify-content-center text-soft">
                        No trend points available for this filter.
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </Block>

        {/* Network Breakdown Table */}
        <Block>
          <Card className="card-bordered analytics-card-relative">
            <AnalyticsCardOverlay isFetching={busy} message="Updating network comparison..." />
            <div className="card-inner border-bottom">
              <div className="card-title-group">
                <div className="card-title">
                  <h6 className="title">Network Comparison Breakdown</h6>
                </div>
                {network !== "all" && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => updateParam("network", "all")}
                  >
                    Show All Networks
                  </button>
                )}
              </div>
            </div>
            <div className="card-inner p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead>
                    <tr className="bg-light">
                      <th>Network</th>
                      <th>Purchases</th>
                      <th>Share</th>
                      <th>Unique Buyers</th>
                      <th>Volume (NGN)</th>
                      <th>Avg Order</th>
                      <th>Profit (NGN)</th>
                      <th>Margin</th>
                      <th>Success Rate</th>
                      <th>Fallback Rate</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {networks.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="text-center text-soft py-4">
                          No network sales found for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      networks.map((n) => (
                        <tr key={n.network}>
                          <td>
                            <Badge color={NETWORK_META[n.network]?.badgeColor || "secondary"} className="px-2 py-1">
                              {n.label}
                            </Badge>
                          </td>
                          <td className="fw-bold">{n.successCount.toLocaleString()}</td>
                          <td style={{ minWidth: "120px" }}>
                            <div className="d-flex align-items-center gap-2">
                              <Progress value={n.countSharePct} style={{ height: "6px", flex: 1 }} />
                              <span className="fs-12px">{n.countSharePct}%</span>
                            </div>
                          </td>
                          <td>{n.uniqueBuyers.toLocaleString()}</td>
                          <td>{formatter("NGN").format(n.volume)}</td>
                          <td>{formatter("NGN").format(n.avgOrderValue)}</td>
                          <td className={n.profit >= 0 ? "text-success fw-semibold" : "text-danger fw-semibold"}>
                            {formatter("NGN").format(n.profit)}
                          </td>
                          <td>{n.profitMargin.toFixed(2)}%</td>
                          <td>
                            <span className={`badge bg-${n.successRate >= 90 ? "success" : n.successRate >= 70 ? "warning" : "danger"}-dim text-${n.successRate >= 90 ? "success" : n.successRate >= 70 ? "warning" : "danger"}`}>
                              {n.successRate.toFixed(1)}%
                            </span>
                          </td>
                          <td>
                            {n.fallbackCount > 0 ? `${n.fallbackCount} (${n.fallbackRate.toFixed(1)}%)` : "0%"}
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className={`btn btn-xs ${network === n.network ? "btn-primary" : "btn-outline-primary"}`}
                              onClick={() => updateParam("network", network === n.network ? "all" : n.network)}
                            >
                              {network === n.network ? "Filtered" : "Focus"}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </Block>

        {/* Plan Category Split (SME vs CG vs Gifting) + Provider Reliability */}
        <Block>
          <Row className="g-gs">
            <Col lg="6">
              <Card className="card-bordered h-100 analytics-card-relative">
                <AnalyticsCardOverlay isFetching={busy} message="Updating plan categories..." />
                <div className="card-inner">
                  <div className="card-title-group mb-3">
                    <div className="card-title">
                      <h6 className="title">Plan Category Split (SME / CG / Gifting / Awoof)</h6>
                    </div>
                    {dataType !== "all" && (
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-secondary"
                        onClick={() => updateParam("dataType", "all")}
                      >
                        Clear Category Filter
                      </button>
                    )}
                  </div>
                  <div style={{ height: "220px" }} className="mb-3">
                    {dataTypes.length ? (
                      <Bar
                        data={dataTypeBarData}
                        options={{
                          indexAxis: "y",
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                        }}
                      />
                    ) : (
                      <div className="h-100 d-flex align-items-center justify-content-center text-soft">
                        No category breakdown available.
                      </div>
                    )}
                  </div>
                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead>
                        <tr className="bg-light">
                          <th>Category</th>
                          <th>Purchases</th>
                          <th>Share</th>
                          <th>Volume</th>
                          <th>Profit</th>
                          <th>Success</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dataTypes.map((dt) => (
                          <tr
                            key={dt.dataType}
                            style={{ cursor: "pointer" }}
                            onClick={() => updateParam("dataType", dataType === dt.dataType ? "all" : dt.dataType)}
                          >
                            <td className="fw-semibold">
                              {dt.dataType}
                              {dataType === dt.dataType && <Badge color="primary" className="ms-1">Active</Badge>}
                            </td>
                            <td>{dt.successCount.toLocaleString()}</td>
                            <td>{dt.countSharePct}%</td>
                            <td>{formatter("NGN").format(dt.volume)}</td>
                            <td className={dt.profit >= 0 ? "text-success" : "text-danger"}>
                              {formatter("NGN").format(dt.profit)}
                            </td>
                            <td>{dt.successRate.toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Card>
            </Col>

            <Col lg="6">
              <Card className="card-bordered h-100 analytics-card-relative">
                <AnalyticsCardOverlay isFetching={busy} message="Updating provider metrics..." />
                <div className="card-inner">
                  <div className="card-title-group mb-3">
                    <div className="card-title">
                      <h6 className="title">Provider Fulfillment & Fallback Breakdown (Data)</h6>
                    </div>
                    {provider !== "all" && (
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-secondary"
                        onClick={() => updateParam("provider", "all")}
                      >
                        Clear Provider Filter
                      </button>
                    )}
                  </div>
                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead>
                        <tr className="bg-light">
                          <th>Provider</th>
                          <th>Purchases</th>
                          <th>Share</th>
                          <th>Volume</th>
                          <th>Profit</th>
                          <th>Success</th>
                          <th>Fallbacks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {providers.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center text-soft py-4">
                              No provider data available.
                            </td>
                          </tr>
                        ) : (
                          providers.map((p) => (
                            <tr
                              key={p.provider}
                              style={{ cursor: "pointer" }}
                              onClick={() => updateParam("provider", provider === p.provider ? "all" : p.provider)}
                            >
                              <td className="text-capitalize fw-semibold">
                                {p.label}
                                {provider === p.provider && <Badge color="primary" className="ms-1">Active</Badge>}
                              </td>
                              <td>{p.successCount.toLocaleString()}</td>
                              <td>{p.countSharePct}%</td>
                              <td>{formatter("NGN").format(p.volume)}</td>
                              <td className={p.profit >= 0 ? "text-success" : "text-danger"}>
                                {formatter("NGN").format(p.profit)}
                              </td>
                              <td>
                                <span className={`text-${p.successRate >= 90 ? "success" : p.successRate >= 70 ? "warning" : "danger"} fw-semibold`}>
                                  {p.successRate.toFixed(1)}%
                                </span>
                              </td>
                              <td>
                                {p.fallbackCount > 0 ? `${p.fallbackCount} (${p.fallbackRate.toFixed(1)}%)` : "0"}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </Block>

        {/* Top Plans Per Network (Tabbed Spotlight) */}
        <Block>
          <Card className="card-bordered analytics-card-relative">
            <AnalyticsCardOverlay isFetching={busy} message="Updating top plans..." />
            <div className="card-inner border-bottom pb-0">
              <div className="card-title-group mb-2 flex-wrap gap-2">
                <div className="card-title">
                  <h6 className="title">
                    Top Data {viewMode === "bundle" ? "Bundles" : "SKUs"} Per Network (Top 10)
                  </h6>
                </div>
                <div className="btn-group btn-group-sm">
                  <button
                    type="button"
                    className={`btn ${viewMode === "bundle" ? "btn-primary" : "btn-outline-light"}`}
                    onClick={() => {
                      setViewMode("bundle");
                      setPage(1);
                    }}
                  >
                    Unified Bundles ({bundles.length})
                  </button>
                  <button
                    type="button"
                    className={`btn ${viewMode === "sku" ? "btn-primary" : "btn-outline-light"}`}
                    onClick={() => {
                      setViewMode("sku");
                      setPage(1);
                    }}
                  >
                    Individual SKUs ({products.length})
                  </button>
                </div>
              </div>
              <Nav tabs className="nav-tabs-mb-icon nav-tabs-card border-bottom-0">
                <NavItem>
                  <NavLink
                    tag="button"
                    type="button"
                    className={activeNetworkTab === "all" ? "active" : ""}
                    onClick={() => setActiveNetworkTab("all")}
                  >
                    All Networks Overview
                  </NavLink>
                </NavItem>
                {topGroups.map((group) => (
                  <NavItem key={group.network}>
                    <NavLink
                      tag="button"
                      type="button"
                      className={activeNetworkTab === group.network ? "active" : ""}
                      onClick={() => setActiveNetworkTab(group.network)}
                    >
                      {group.label} ({group.totalCount.toLocaleString()})
                    </NavLink>
                  </NavItem>
                ))}
              </Nav>
            </div>
            <div className="card-inner">
              <TabContent activeTab={activeNetworkTab}>
                <TabPane tabId="all">
                  {topGroups.length === 0 ? (
                    <div className="text-center text-soft py-4">No product rankings available yet.</div>
                  ) : (
                    <Row className="g-3">
                      {topGroups.map((group) => (
                        <Col md="6" key={group.network}>
                          <Card className="card-bordered h-100">
                            <div className="card-inner">
                              <div className="d-flex justify-content-between align-items-center mb-3">
                                <div className="d-flex align-items-center gap-2">
                                  <Badge color={NETWORK_META[group.network]?.badgeColor || "secondary"}>
                                    {group.label}
                                  </Badge>
                                  <span className="fw-bold">{group.totalCount.toLocaleString()} sales</span>
                                </div>
                                <span className="fs-12px text-soft">
                                  {formatter("NGN").format(group.totalVolume)} · Profit {formatter("NGN").format(group.totalProfit)}
                                </span>
                              </div>
                              <div className="table-responsive">
                                <table className="table table-sm mb-0">
                                  <thead>
                                    <tr className="bg-light">
                                      <th>#</th>
                                      <th>Plan</th>
                                      <th>Sales</th>
                                      <th>Net Share</th>
                                      <th>Profit</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {group.products.slice(0, 5).map((item, idx) => (
                                      <tr key={`${group.network}-${item.bundleKey || item.productId || item.name}-${idx}`}>
                                        <td className="text-soft fw-bold">{idx + 1}</td>
                                        <td>
                                          <div className="fw-semibold">
                                            {item.name}
                                            {viewMode === "bundle" && (item.skuCount || 1) > 1 && (
                                              <Badge color="light" className="text-dark border ms-1">
                                                {item.skuCount} SKUs
                                              </Badge>
                                            )}
                                          </div>
                                          <div className="fs-11px text-soft">
                                            {item.dataType} ·{" "}
                                            <span className="text-capitalize">
                                              {(item.providers || []).join(", ") || item.primaryProvider}
                                            </span>
                                          </div>
                                        </td>
                                        <td className="fw-bold">{item.successCount.toLocaleString()}</td>
                                        <td>{item.shareOfNetworkCountPct}%</td>
                                        <td className={item.profit >= 0 ? "text-success" : "text-danger"}>
                                          {formatter("NGN").format(item.profit)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  )}
                </TabPane>

                {topGroups.map((group) => (
                  <TabPane tabId={group.network} key={group.network}>
                    <div className="table-responsive">
                      <table className="table table-hover mb-0">
                        <thead>
                          <tr className="bg-light">
                            <th>Rank</th>
                            <th>Plan Name</th>
                            <th>Category</th>
                            <th>Provider(s)</th>
                            <th>Catalog</th>
                            <th>Purchases</th>
                            <th>% of {group.label}</th>
                            <th>Unique Buyers</th>
                            <th>Volume (NGN)</th>
                            <th>Profit (NGN)</th>
                            <th>Margin</th>
                            <th>Success</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.products.map((item, idx) => (
                            <tr key={`${group.network}-tab-${item.bundleKey || item.productId || item.name}-${idx}`}>
                              <td className="fw-bold">#{idx + 1}</td>
                              <td>
                                <div className="fw-semibold">
                                  {item.name}
                                  {viewMode === "bundle" && (item.skuCount || 1) > 1 && (
                                    <Badge color="light" className="text-dark border ms-1">
                                      {item.skuCount} SKUs
                                    </Badge>
                                  )}
                                </div>
                                {item.code && <div className="fs-11px text-soft">Code: {item.code}</div>}
                              </td>
                              <td>{item.dataType}</td>
                              <td className="text-capitalize">{(item.providers || []).join(", ") || "-"}</td>
                              <td>
                                {item.isActive === true && <Badge color="success" pill>Active</Badge>}
                                {item.isActive === false && <Badge color="danger" pill>Inactive</Badge>}
                                {item.isActive === null && <Badge color="secondary" pill>Legacy</Badge>}
                              </td>
                              <td className="fw-bold">{item.successCount.toLocaleString()}</td>
                              <td>{item.shareOfNetworkCountPct}%</td>
                              <td>{item.uniqueBuyers.toLocaleString()}</td>
                              <td>{formatter("NGN").format(item.volume)}</td>
                              <td className={item.profit >= 0 ? "text-success fw-semibold" : "text-danger fw-semibold"}>
                                {formatter("NGN").format(item.profit)}
                              </td>
                              <td>{item.profitMargin.toFixed(2)}%</td>
                              <td>{item.successRate.toFixed(1)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </TabPane>
                ))}
              </TabContent>
            </div>
          </Card>
        </Block>

        {/* Full Searchable & Sortable Data Plans Leaderboard */}
        <Block>
          <Card className="card-bordered analytics-card-relative">
            <AnalyticsCardOverlay isFetching={busy} message="Updating product leaderboard..." />
            <div className="card-inner border-bottom">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <h6 className="title mb-0">
                    {viewMode === "bundle" ? "Unified Data Bundles" : "Individual Data SKUs"} Leaderboard (
                    {filteredAndSortedItems.length.toLocaleString()})
                  </h6>
                  <div className="fs-12px text-soft">
                    {viewMode === "bundle"
                      ? "Same-bundle plans & fallback chains are merged together. Click 'SKUs' on any merged bundle to inspect constituent provider plans."
                      : "Showing each individual provider Product SKU separately."}
                  </div>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className={`btn ${viewMode === "bundle" ? "btn-primary" : "btn-outline-light"}`}
                      onClick={() => {
                        setViewMode("bundle");
                        setPage(1);
                      }}
                    >
                      Unified Bundles
                    </button>
                    <button
                      type="button"
                      className={`btn ${viewMode === "sku" ? "btn-primary" : "btn-outline-light"}`}
                      onClick={() => {
                        setViewMode("sku");
                        setPage(1);
                      }}
                    >
                      Individual SKUs
                    </button>
                  </div>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ width: "210px" }}
                    placeholder="Search plan, code, provider..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                  />
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={catalogStatusFilter}
                    onChange={(e) => {
                      setCatalogStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All Catalog Status</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Sort: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="card-inner p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead>
                    <tr className="bg-light">
                      <th>#</th>
                      <th>Plan</th>
                      <th>Network</th>
                      <th>Category</th>
                      <th>Provider(s)</th>
                      <th>Status</th>
                      <th>Purchases</th>
                      <th>Failed</th>
                      <th>Success %</th>
                      <th>Unique Buyers</th>
                      <th>Fallbacks</th>
                      <th>Volume (NGN)</th>
                      <th>Profit (NGN)</th>
                      <th>Net. Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.length === 0 ? (
                      <tr>
                        <td colSpan={14} className="text-center text-soft py-4">
                          No data plans match your current search/filter criteria.
                        </td>
                      </tr>
                    ) : (
                      paginatedItems.map((item, idx) => {
                        const globalRank = (safePage - 1) * pageSize + idx + 1;
                        const rowKey = item.bundleKey || item.productId || `${item.name}-${globalRank}`;
                        const hasVariants = viewMode === "bundle" && (item.variants?.length || 0) > 1;
                        const isExpanded = Boolean(expandedBundleKeys[rowKey]);

                        return (
                          <React.Fragment key={rowKey}>
                            <tr>
                              <td className="text-soft fw-bold">{globalRank}</td>
                              <td>
                                <div className="d-flex align-items-center gap-1 flex-wrap">
                                  <span className="fw-semibold">{item.name}</span>
                                  {hasVariants && (
                                    <button
                                      type="button"
                                      className="btn btn-xs btn-outline-primary py-0 px-1"
                                      onClick={() => toggleExpandBundle(rowKey)}
                                      title="Inspect constituent provider SKUs"
                                    >
                                      {item.variants.length} SKUs {isExpanded ? "▲" : "▼"}
                                    </button>
                                  )}
                                </div>
                                <div className="fs-11px text-soft">
                                  {item.code ? `Code: ${item.code}` : ""}
                                  {item.validity ? `${item.code ? " · " : ""}${item.validity}` : ""}
                                  {item.catalogPrice != null ? ` · ₦${item.catalogPrice}` : ""}
                                </div>
                              </td>
                              <td>
                                <Badge color={NETWORK_META[item.network]?.badgeColor || "secondary"}>
                                  {item.networkLabel}
                                </Badge>
                              </td>
                              <td>{item.dataType}</td>
                              <td className="text-capitalize">{(item.providers || []).join(", ") || "-"}</td>
                              <td>
                                {item.isActive === true && <Badge color="success" pill>Active</Badge>}
                                {item.isActive === false && <Badge color="danger" pill>Inactive</Badge>}
                                {item.isActive === null && <Badge color="secondary" pill>Legacy</Badge>}
                              </td>
                              <td className="fw-bold">{item.successCount.toLocaleString()}</td>
                              <td className="text-soft">{item.failedCount.toLocaleString()}</td>
                              <td>
                                <span className={`fw-semibold text-${item.successRate >= 90 ? "success" : item.successRate >= 70 ? "warning" : "danger"}`}>
                                  {item.successRate.toFixed(1)}%
                                </span>
                              </td>
                              <td>{item.uniqueBuyers.toLocaleString()}</td>
                              <td>
                                {item.fallbackCount > 0 ? `${item.fallbackCount} (${item.fallbackRate.toFixed(1)}%)` : "0"}
                              </td>
                              <td>{formatter("NGN").format(item.volume)}</td>
                              <td className={item.profit >= 0 ? "text-success fw-semibold" : "text-danger fw-semibold"}>
                                {formatter("NGN").format(item.profit)}
                                <div className="fs-11px text-soft">{item.profitMargin.toFixed(2)}%</div>
                              </td>
                              <td>{item.shareOfNetworkCountPct}%</td>
                            </tr>

                            {hasVariants && isExpanded && (
                              <tr className="bg-light">
                                <td></td>
                                <td colSpan={13} className="py-2">
                                  <div className="fs-12px fw-semibold mb-2 text-soft">
                                    Constituent Provider SKUs merged into &ldquo;{item.name}&rdquo;:
                                  </div>
                                  <div className="table-responsive">
                                    <table className="table table-sm table-bordered mb-0 bg-white">
                                      <thead>
                                        <tr>
                                          <th>SKU Name</th>
                                          <th>Code</th>
                                          <th>Provider</th>
                                          <th>Catalog Price</th>
                                          <th>Status</th>
                                          <th>Sales</th>
                                          <th>Failed</th>
                                          <th>Success %</th>
                                          <th>Volume</th>
                                          <th>Profit</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {item.variants.map((v, vIdx) => (
                                          <tr key={`${rowKey}-var-${v.productId || vIdx}`}>
                                            <td className="fw-semibold">{v.name}</td>
                                            <td className="fs-11px">{v.code || "-"}</td>
                                            <td className="text-capitalize">{(v.providers || []).join(", ") || "-"}</td>
                                            <td>{v.catalogPrice != null ? formatter("NGN").format(v.catalogPrice) : "-"}</td>
                                            <td>
                                              {v.isActive === true && <Badge color="success" pill>Active</Badge>}
                                              {v.isActive === false && <Badge color="danger" pill>Inactive</Badge>}
                                              {v.isActive === null && <Badge color="secondary" pill>Legacy</Badge>}
                                            </td>
                                            <td className="fw-bold">{v.successCount.toLocaleString()}</td>
                                            <td>{v.failedCount.toLocaleString()}</td>
                                            <td>{v.successRate.toFixed(1)}%</td>
                                            <td>{formatter("NGN").format(v.volume)}</td>
                                            <td className={v.profit >= 0 ? "text-success" : "text-danger"}>
                                              {formatter("NGN").format(v.profit)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredAndSortedItems.length > 0 && (
              <div className="card-inner border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="fs-12px text-soft">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredAndSortedItems.length)} of{" "}
                  {filteredAndSortedItems.length} {viewMode === "bundle" ? "bundles" : "SKUs"}
                </div>
                <div className="d-flex align-items-center gap-2">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: "auto" }}
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    {[25, 50, 100].map((sz) => (
                      <option key={sz} value={sz}>
                        {sz} / page
                      </option>
                    ))}
                  </select>
                  <div className="btn-group btn-group-sm">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </button>
                    <button type="button" className="btn btn-light" disabled>
                      Page {safePage} / {totalPages}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </Block>
      </Content>
    </React.Fragment>
  );
};

export default DataProductAnalytics;
