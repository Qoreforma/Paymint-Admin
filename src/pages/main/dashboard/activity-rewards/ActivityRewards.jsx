import React, { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  Button,
  Badge,
  Spinner,
  Table,
  Input,
} from "reactstrap";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import {
  Block,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  BlockDes,
  BlockBetween,
  Icon,
} from "../../../../components/Component";
import {
  useGetActivityRewardPeriods,
  useGetActivityLeaderboard,
  useRecalculateActivityLeaderboard,
} from "../../../../api/activityRewards";
import DisburseRewardsModal from "./DisburseRewardsModal";
import "./activity-rewards.css";

const ActivityRewardsPage = () => {
  const [periodType, setPeriodType] = useState("monthly"); // "monthly" | "weekly" | "overall"
  const [selectedKey, setSelectedKey] = useState("");
  const [activeTab, setActiveTab] = useState("winners"); // "winners" | "categories"
  const [isDisburseOpen, setIsDisburseOpen] = useState(false);

  const { data: periodData } = useGetActivityRewardPeriods();
  const {
    data: leaderboard,
    isLoading,
    isRefetching,
  } = useGetActivityLeaderboard(periodType, selectedKey);

  const { mutate: recalculate, isLoading: isRecalculating } =
    useRecalculateActivityLeaderboard();

  useEffect(() => {
    if (!periodData) return;
    const isWeekKey = typeof selectedKey === "string" && selectedKey.includes("-W");
    const isMonthKey =
      typeof selectedKey === "string" && /^\d{4}-\d{2}$/.test(selectedKey);

    if (periodType === "monthly" && (!selectedKey || !isMonthKey)) {
      setSelectedKey(periodData.months?.[0]?.key || "");
    } else if (periodType === "weekly" && (!selectedKey || !isWeekKey)) {
      setSelectedKey(periodData.weeks?.[0]?.key || "");
    } else if (periodType === "overall" && selectedKey !== "overall") {
      setSelectedKey("overall");
    }
  }, [periodData, periodType, selectedKey]);

  const handlePeriodChange = (type) => {
    setPeriodType(type);
    if (type === "monthly") {
      setSelectedKey(periodData?.months?.[0]?.key || "");
    } else if (type === "weekly") {
      setSelectedKey(periodData?.weeks?.[0]?.key || "");
    } else {
      setSelectedKey("overall");
    }
  };

  const handleRecalculate = () => {
    recalculate({ period: periodType, key: selectedKey || leaderboard?.periodKey });
  };

  const {
    periodLabel = "Activity Rewards",
    periodKey = "",
    status = "calculated",
    calculatedAt,
    calculatedByAdminName = "System",
    summary = {},
    categories = [],
    winners = [],
  } = leaderboard || {};

  const totalVolume = summary.totalPlatformVolume || 0;
  const totalTxCount = summary.totalTransactionCount || 0;
  const uniqueUsers = summary.uniqueActiveUsers || 0;
  const totalDisbursedCash = summary.totalDisbursedBonusAmount || 0;
  const totalDisbursedSpins = summary.totalDisbursedSpins || 0;

  return (
    <React.Fragment>
      <Head title="User Activity Rewards"></Head>
      <Content>
        <div className="activity-rewards-container">
          {/* Page Header */}
          <BlockHead size="sm">
            <BlockBetween>
              <BlockHeadContent>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-primary-dim text-primary fs-12px p-2 rounded">
                    <Icon name="award-fill" className="fs-18px" />
                  </span>
                  <div>
                    <BlockTitle tag="h4">User Activity Rewards</BlockTitle>
                    <BlockDes className="text-muted fs-12px">
                      Track top customers across transactions, volume, bills, and data, and disburse bonus rewards.
                    </BlockDes>
                  </div>
                </div>
              </BlockHeadContent>

              <BlockHeadContent>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <Button
                    color="outline-primary"
                    size="sm"
                    onClick={handleRecalculate}
                    disabled={isRecalculating || isLoading}
                  >
                    {isRecalculating ? (
                      <>
                        <Spinner size="sm" className="me-1" />
                        Recalculating...
                      </>
                    ) : (
                      <>
                        <Icon name="reload" className="me-1" />
                        Recalculate
                      </>
                    )}
                  </Button>

                  <Button
                    color="primary"
                    size="sm"
                    onClick={() => setIsDisburseOpen(true)}
                    disabled={isLoading || winners.length === 0}
                  >
                    <Icon name="gift" className="me-1" />
                    <span>Disburse Rewards</span>
                  </Button>
                </div>
              </BlockHeadContent>
            </BlockBetween>
          </BlockHead>

          {/* Filter Bar: Period Type Switcher + Period Selector + Last Calculated Badge */}
          <Block className="mb-3">
            <Card className="card-bordered p-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                {/* Period Pills */}
                <div className="btn-group btn-group-sm">
                  <Button
                    color={periodType === "monthly" ? "primary" : "outline-light"}
                    onClick={() => handlePeriodChange("monthly")}
                  >
                    <Icon name="calendar" className="me-1" />
                    Monthly
                  </Button>
                  <Button
                    color={periodType === "weekly" ? "primary" : "outline-light"}
                    onClick={() => handlePeriodChange("weekly")}
                  >
                    <Icon name="calendar-booking" className="me-1" />
                    Weekly
                  </Button>
                  <Button
                    color={periodType === "overall" ? "primary" : "outline-light"}
                    onClick={() => handlePeriodChange("overall")}
                  >
                    <Icon name="globe" className="me-1" />
                    All-Time Overall
                  </Button>
                </div>

                {/* Dropdown for specific month/week if not overall */}
                {periodType !== "overall" && (
                  <div style={{ minWidth: "260px" }}>
                    <Input
                      bsSize="sm"
                      type="select"
                      value={selectedKey || periodKey}
                      onChange={(e) => setSelectedKey(e.target.value)}
                    >
                      {periodType === "monthly"
                        ? (periodData?.months || []).map((m) => (
                            <option key={m.key} value={m.key}>
                              {m.label}
                            </option>
                          ))
                        : (periodData?.weeks || []).map((w) => (
                            <option key={w.key} value={w.key}>
                              {w.label}
                            </option>
                          ))}
                    </Input>
                  </div>
                )}

                {/* Status & Last Calculated Badge */}
                <div className="d-flex align-items-center gap-2 fs-12px ms-auto">
                  <Badge
                    color={status === "disbursed" ? "success" : "light"}
                    className="border"
                  >
                    {status === "disbursed" ? "Rewards Disbursed" : "Calculated (Preview)"}
                  </Badge>

                  {calculatedAt && (
                    <span className="text-muted d-flex align-items-center gap-1">
                      <Icon name="clock" />
                      Last calculated:{" "}
                      <strong className="text-dark">
                        {new Date(calculatedAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </strong>{" "}
                      ({calculatedByAdminName})
                    </span>
                  )}
                </div>
              </div>
            </Card>
          </Block>

          {/* KPI Summary Cards */}
          <Block className="mb-4">
            <Row className="g-2">
              <Col md="3" sm="6" xs="12">
                <Card className="card-bordered p-3 activity-stat-card">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-muted fs-11px text-uppercase fw-bold">
                        Platform Volume
                      </span>
                      <h5 className="mb-0 fw-bold text-dark mt-1">
                        ₦{totalVolume.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                      </h5>
                    </div>
                    <span className="badge bg-success-dim text-success p-2 rounded-circle">
                      <Icon name="money" className="fs-18px" />
                    </span>
                  </div>
                </Card>
              </Col>

              <Col md="3" sm="6" xs="12">
                <Card className="card-bordered p-3 activity-stat-card">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-muted fs-11px text-uppercase fw-bold">
                        Transactions Count
                      </span>
                      <h5 className="mb-0 fw-bold text-dark mt-1">
                        {totalTxCount.toLocaleString()}
                      </h5>
                    </div>
                    <span className="badge bg-info-dim text-info p-2 rounded-circle">
                      <Icon name="swap" className="fs-18px" />
                    </span>
                  </div>
                </Card>
              </Col>

              <Col md="3" sm="6" xs="12">
                <Card className="card-bordered p-3 activity-stat-card">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-muted fs-11px text-uppercase fw-bold">
                        Active Transacting Users
                      </span>
                      <h5 className="mb-0 fw-bold text-dark mt-1">
                        {uniqueUsers.toLocaleString()}
                      </h5>
                    </div>
                    <span className="badge bg-primary-dim text-primary p-2 rounded-circle">
                      <Icon name="users" className="fs-18px" />
                    </span>
                  </div>
                </Card>
              </Col>

              <Col md="3" sm="6" xs="12">
                <Card className="card-bordered p-3 activity-stat-card">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-muted fs-11px text-uppercase fw-bold">
                        Total Bonus Disbursed
                      </span>
                      <h5 className="mb-0 fw-bold text-success mt-1">
                        ₦{totalDisbursedCash.toLocaleString()}{" "}
                        {totalDisbursedSpins > 0 && (
                          <small className="fs-11px text-primary">
                            + {totalDisbursedSpins} spins
                          </small>
                        )}
                      </h5>
                    </div>
                    <span className="badge bg-warning-dim text-warning p-2 rounded-circle">
                      <Icon name="gift" className="fs-18px" />
                    </span>
                  </div>
                </Card>
              </Col>
            </Row>
          </Block>

          {/* Main Navigation Tabs */}
          <Nav tabs className="mb-3">
            <NavItem>
              <NavLink
                className={activeTab === "winners" ? "active" : ""}
                onClick={() => setActiveTab("winners")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="award" className="me-1" />
                <span>🏆 Master Awardees Roster ({winners.length})</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                className={activeTab === "categories" ? "active" : ""}
                onClick={() => setActiveTab("categories")}
                style={{ cursor: "pointer" }}
              >
                <Icon name="grid" className="me-1" />
                <span>📊 All 12 Activity Categories ({categories.length})</span>
              </NavLink>
            </NavItem>
          </Nav>

          {/* Content Loading State */}
          {isLoading ? (
            <div className="text-center py-5">
              <Spinner color="primary" />
              <p className="text-muted mt-2">Loading activity rankings...</p>
            </div>
          ) : (
            <TabContent activeTab={activeTab}>
              {/* ── TAB 1: MASTER WINNERS ROSTER ─────────────────────────── */}
              <TabPane tabId="winners">
                <Card className="card-bordered">
                  <div className="card-inner p-0">
                    <div className="table-responsive">
                      <Table className="table-hover mb-0 fs-13px">
                        <thead className="table-light">
                          <tr>
                            <th style={{ width: "50px" }}>#</th>
                            <th>Winner Profile</th>
                            <th>Contact</th>
                            <th>Categories Won</th>
                            <th>Honorable Mentions</th>
                            <th>Suggested Spins</th>
                            <th>Disbursement Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {winners.length === 0 ? (
                            <tr>
                              <td colSpan="7" className="text-center py-5 text-muted">
                                No winners recorded for this period yet. Click
                                <strong> "Recalculate"</strong> to evaluate candidates.
                              </td>
                            </tr>
                          ) : (
                            winners.map((w, idx) => (
                              <tr key={w.userId || idx} className="candidate-row">
                                <td className="fw-bold text-muted">{idx + 1}</td>
                                <td>
                                  <div className="fw-bold text-dark">{w.fullName}</div>
                                  <div className="text-muted fs-11px">{w.email}</div>
                                </td>
                                <td>
                                  <div>{w.phone || "—"}</div>
                                  {w.username && (
                                    <div className="text-muted fs-11px">@{w.username}</div>
                                  )}
                                </td>
                                <td>
                                  <div className="d-flex flex-wrap gap-1">
                                    {(w.awards || []).map((a, aIdx) => (
                                      <span
                                        key={aIdx}
                                        className={`badge ${
                                          a.slotRank === 1
                                            ? "bg-warning text-dark"
                                            : "bg-secondary text-white"
                                        }`}
                                      >
                                        #{a.slotRank} {a.categoryTitle}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td>
                                  {w.cappedMentions && w.cappedMentions.length > 0 ? (
                                    <div className="d-flex flex-wrap gap-1">
                                      {w.cappedMentions.map((m, mIdx) => (
                                        <span
                                          key={mIdx}
                                          className="badge bg-light text-muted border"
                                        >
                                          {m}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-muted">—</span>
                                  )}
                                </td>
                                <td>
                                  <span className="badge bg-primary-dim text-primary fw-bold fs-12px">
                                    {w.totalSpinsSuggested || 0} Spin(s)
                                  </span>
                                </td>
                                <td>
                                  {w.disbursement?.status === "completed" ? (
                                    <div>
                                      <span className="badge bg-success">
                                        Rewarded (₦
                                        {(w.disbursement.bonusAmount || 0).toLocaleString()}
                                        {w.disbursement.spinsGranted > 0 &&
                                          ` + ${w.disbursement.spinsGranted} spins`}
                                        )
                                      </span>
                                      {w.disbursement.transactionReference && (
                                        <div className="text-muted fs-10px">
                                          Ref: {w.disbursement.transactionReference}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="badge bg-warning-dim text-warning">
                                      Pending
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </div>
                </Card>
              </TabPane>

              {/* ── TAB 2: ALL 12 CATEGORIES GRID ────────────────────────── */}
              <TabPane tabId="categories">
                <Row className="g-3">
                  {categories.map((cat) => (
                    <Col lg="6" md="12" key={cat.key}>
                      <Card className="card-bordered category-card h-100">
                        <div className="p-3 category-header bg-light d-flex align-items-center justify-content-between">
                          <div className="d-flex align-items-center gap-2">
                            <span className="fs-20px">{cat.display?.emoji || "🏆"}</span>
                            <div>
                              <h6 className="mb-0 fw-bold">{cat.title}</h6>
                              <span className="text-muted fs-11px">
                                {cat.display?.tagline || ""}
                              </span>
                            </div>
                          </div>
                          <span className="badge bg-white text-dark border fs-11px">
                            Top {cat.awardCount} Rewarded
                          </span>
                        </div>

                        <div className="p-0">
                          <Table className="table-sm table-hover mb-0 fs-12px">
                            <thead className="table-light">
                              <tr>
                                <th style={{ width: "40px" }}>Rank</th>
                                <th>User</th>
                                <th className="text-end">Metric / Volume</th>
                                <th className="text-end" style={{ width: "110px" }}>
                                  Outcome
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {!cat.candidates || cat.candidates.length === 0 ? (
                                <tr>
                                  <td colSpan="4" className="text-center py-3 text-muted">
                                    No qualifying transactions.
                                  </td>
                                </tr>
                              ) : (
                                cat.candidates.slice(0, 8).map((cand) => (
                                  <tr key={cand.rank} className="candidate-row">
                                    <td>
                                      <span
                                        className={`badge rounded-circle p-1 ${
                                          cand.rank === 1
                                            ? "rank-badge-1"
                                            : cand.rank === 2
                                            ? "rank-badge-2"
                                            : "rank-badge-other"
                                        }`}
                                        style={{ width: "22px", height: "22px" }}
                                      >
                                        {cand.rank}
                                      </span>
                                    </td>
                                    <td>
                                      <div className="fw-bold">{cand.fullName}</div>
                                      <div className="text-muted fs-10px">{cand.email}</div>
                                    </td>
                                    <td className="text-end fw-bold text-dark">
                                      {cand.formattedMetric}
                                    </td>
                                    <td className="text-end">
                                      {cand.isWinner ? (
                                        <span className="badge bg-success-dim text-success">
                                          {cand.isRollDown
                                            ? `Won (Rolled down)`
                                            : `Winner #${cand.slotRank}`}
                                        </span>
                                      ) : cand.isCapped ? (
                                        <span className="badge bg-warning-dim text-warning">
                                          Capped (Mention)
                                        </span>
                                      ) : (
                                        <span className="text-muted fs-11px">Placed</span>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </Table>
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </TabPane>
            </TabContent>
          )}

          {/* Disburse Modal */}
          {isDisburseOpen && (
            <DisburseRewardsModal
              isOpen={isDisburseOpen}
              toggle={() => setIsDisburseOpen(false)}
              period={periodType}
              periodKey={selectedKey || periodKey}
              periodLabel={periodLabel}
            />
          )}
        </div>
      </Content>
    </React.Fragment>
  );
};

export default ActivityRewardsPage;

