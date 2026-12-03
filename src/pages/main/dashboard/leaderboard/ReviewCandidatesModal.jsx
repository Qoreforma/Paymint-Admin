import React, { useState } from "react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  FormGroup,
  Label,
  Alert,
  Spinner,
  Table,
  Badge,
  Nav,
  NavItem,
  NavLink,
  Card,
  CardBody,
  Row,
  Col,
} from "reactstrap";
import classnames from "classnames";
import dayjs from "dayjs";
import { Icon } from "../../../../components/Component";
import {
  useGetSeasons,
  useGetSeasonCandidates,
  useToggleDisqualification,
  useMarkSeasonReviewed,
  useDisburseSeasonRewards,
} from "../../../../api/leaderboard";

const formatNaira = (amt) => {
  if (amt === null || amt === undefined) return "₦0";
  return `₦${Number(amt).toLocaleString()}`;
};

const ReviewCandidatesModal = ({ isOpen, toggle, season }) => {
  const seasonId = season?.seasonId;
  const { data: seasons = [] } = useGetSeasons();
  const liveSeason = seasons.find((s) => s.seasonId === seasonId) || season;

  const {
    data: snapshot,
    isLoading,
    error,
    refetch,
  } = useGetSeasonCandidates(seasonId, isOpen);

  const { mutate: toggleDisqualify, isLoading: isDisqualifying } =
    useToggleDisqualification(seasonId);
  const { mutate: markReviewed, isLoading: isMarkingReviewed } =
    useMarkSeasonReviewed(seasonId);
  const { mutate: disburseRewards, isLoading: isDisbursing } =
    useDisburseSeasonRewards(seasonId);

  // Active view tab: "overview" | "leagues" | "categories" | "disqualified"
  const [activeTab, setActiveTab] = useState("overview");

  // Selected sub-filter for leagues / categories
  const [selectedLeagueKey, setSelectedLeagueKey] = useState("");
  const [selectedCategoryKey, setSelectedCategoryKey] = useState("");

  // Disqualification Prompt Modal State
  const [disqualifyPrompt, setDisqualifyPrompt] = useState({
    isOpen: false,
    candidate: null,
    reason: "",
  });

  // Disbursement Confirmation Modal State
  const [disburseConfirmModal, setDisburseConfirmModal] = useState({
    isOpen: false,
    inputSeasonId: "",
  });

  // Set default selection when snapshot loads
  React.useEffect(() => {
    if (snapshot?.leagues?.length > 0 && !selectedLeagueKey) {
      setSelectedLeagueKey(snapshot.leagues[0].leagueKey);
    }
    if (snapshot?.categories?.length > 0 && !selectedCategoryKey) {
      setSelectedCategoryKey(snapshot.categories[0].categoryKey);
    }
  }, [snapshot, selectedLeagueKey, selectedCategoryKey]);

  const handleOpenDisqualify = (candidate) => {
    setDisqualifyPrompt({
      isOpen: true,
      candidate,
      reason: candidate.disqualificationReason || "",
    });
  };

  const handleConfirmDisqualify = (isDisqualified) => {
    if (!disqualifyPrompt.candidate) return;
    toggleDisqualify(
      {
        userId: disqualifyPrompt.candidate.userId,
        isDisqualified,
        reason: isDisqualified ? disqualifyPrompt.reason : undefined,
      },
      {
        onSuccess: () => {
          setDisqualifyPrompt({ isOpen: false, candidate: null, reason: "" });
          refetch();
        },
      }
    );
  };

  const handleMarkReviewed = () => {
    markReviewed(undefined, {
      onSuccess: () => {
        refetch();
      },
    });
  };

  const handleConfirmDisburse = () => {
    disburseRewards(
      {
        confirmationSeasonId: disburseConfirmModal.inputSeasonId.trim(),
        expectedTotalCash: snapshot?.totalCashPayout || 0,
        expectedTotalSpins: snapshot?.totalSpinTicketsPayout || 0,
        expectedWinnerCount: snapshot?.totalUniqueWinners || 0,
      },
      {
        onSuccess: () => {
          setDisburseConfirmModal({ isOpen: false, inputSeasonId: "" });
          refetch();
        },
      }
    );
  };

  const effectiveStatus = snapshot?.status || liveSeason?.status;
  const effectivePayoutStatus = snapshot?.payoutStatus || liveSeason?.payoutStatus;
  const canDisqualify =
    effectiveStatus === "closed_pending_review" || effectiveStatus === "reviewed";
  const canMarkReviewed = effectiveStatus === "closed_pending_review";
  const canDisburse = effectiveStatus === "reviewed" && effectivePayoutStatus !== "completed";
  const isCompleted = effectiveStatus === "completed" || effectivePayoutStatus === "completed";

  return (
    <>
      <Modal isOpen={isOpen} toggle={toggle} size="xl" className="modal-dialog-centered">
        <ModalHeader toggle={toggle} className="border-bottom">
          <div className="d-flex align-items-center gap-2">
            <Icon name="award" className="text-primary fs-20px" />
            <div>
              <div className="fw-bold fs-15px">Season Review & Manual Disbursement</div>
              <div className="fs-12px text-muted font-monospace">
                {season?.title} ({season?.seasonId})
              </div>
            </div>
          </div>
        </ModalHeader>

        <ModalBody className="p-4" style={{ maxHeight: "75vh", overflowY: "auto" }}>
          {isLoading ? (
            <div className="text-center py-5">
              <Spinner color="primary" />
              <div className="mt-2 text-muted fs-13px">
                Evaluating candidate standings, quorums, caps, and tie-breakers...
              </div>
            </div>
          ) : error ? (
            <Alert color="danger" className="d-flex align-items-center gap-2">
              <Icon name="alert-circle" className="fs-18px" />
              <div>
                Failed to evaluate season candidates:{" "}
                {error?.response?.data?.message || error?.message || "Unknown error"}
              </div>
            </Alert>
          ) : !snapshot ? (
            <div className="text-center py-5 text-muted">No candidate data available.</div>
          ) : (
            <div>
              {/* Status & KPI Banners */}
              <Row className="g-3 mb-4">
                <Col md="3">
                  <Card className="border bg-light">
                    <CardBody className="p-3">
                      <div className="fs-11px text-muted text-uppercase fw-bold">Total Cash Payout</div>
                      <div className="fs-18px fw-bold text-success">
                        {formatNaira(snapshot.totalCashPayout)}
                      </div>
                      <div className="fs-11px text-muted">Estimated budget impact</div>
                    </CardBody>
                  </Card>
                </Col>
                <Col md="3">
                  <Card className="border bg-light">
                    <CardBody className="p-3">
                      <div className="fs-11px text-muted text-uppercase fw-bold">Total Spin Tickets</div>
                      <div className="fs-18px fw-bold text-info">
                        {(snapshot.totalSpinTicketsPayout || 0).toLocaleString()}
                      </div>
                      <div className="fs-11px text-muted">Wheel spin credits</div>
                    </CardBody>
                  </Card>
                </Col>
                <Col md="3">
                  <Card className="border bg-light">
                    <CardBody className="p-3">
                      <div className="fs-11px text-muted text-uppercase fw-bold">Eligible Winners</div>
                      <div className="fs-18px fw-bold text-dark">
                        {snapshot.totalUniqueWinners || 0}
                      </div>
                      <div className="fs-11px text-muted">Unique winning users</div>
                    </CardBody>
                  </Card>
                </Col>
                <Col md="3">
                  <Card className="border bg-light">
                    <CardBody className="p-3">
                      <div className="fs-11px text-muted text-uppercase fw-bold">Season Status</div>
                      <div className="mt-1">
                        <Badge
                          color={
                            effectiveStatus === "completed"
                              ? "success"
                              : effectiveStatus === "reviewed"
                              ? "primary"
                              : "warning"
                          }
                          className="fs-12px text-capitalize"
                        >
                          {effectiveStatus?.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <div className="fs-11px text-muted mt-1">
                        Payout: <strong>{effectivePayoutStatus || "pending"}</strong>
                      </div>
                    </CardBody>
                  </Card>
                </Col>
              </Row>

              {/* Status Workflow Alert */}
              {canMarkReviewed && (
                <Alert color="warning" className="d-flex align-items-center justify-content-between p-3 mb-4">
                  <div className="d-flex align-items-center gap-2">
                    <Icon name="alert-triangle" className="fs-20px" />
                    <div>
                      <div className="fw-bold fs-13px">Season is Closed & Pending Admin Review</div>
                      <div className="fs-12px">
                        Review the ranked candidates below. You can disqualify fraudulent or bot accounts
                        (which automatically rolls down prizes to the next eligible user). When satisfied, mark the
                        season as reviewed to unlock disbursement.
                      </div>
                    </div>
                  </div>
                  <Button
                    color="primary"
                    size="sm"
                    disabled={isMarkingReviewed}
                    onClick={handleMarkReviewed}
                    className="text-nowrap ms-3"
                  >
                    {isMarkingReviewed ? <Spinner size="sm" /> : <Icon name="check-circle" className="me-1" />}
                    Mark as Reviewed
                  </Button>
                </Alert>
              )}

              {canDisburse && (
                <Alert color="info" className="d-flex align-items-center justify-content-between p-3 mb-4">
                  <div className="d-flex align-items-center gap-2">
                    <Icon name="shield-check" className="fs-20px text-primary" />
                    <div>
                      <div className="fw-bold fs-13px text-primary">Season Reviewed & Payout Ready</div>
                      <div className="fs-12px">
                        This season was reviewed and approved. Disbursement will idempotently credit user bonus
                        wallets and mint spin tickets for all {snapshot.totalUniqueWinners} winners.
                      </div>
                    </div>
                  </div>
                  <Button
                    color="success"
                    size="sm"
                    onClick={() => setDisburseConfirmModal({ isOpen: true, inputSeasonId: "" })}
                    className="text-nowrap ms-3"
                  >
                    <Icon name="wallet" className="me-1" />
                    Disburse Rewards
                  </Button>
                </Alert>
              )}

              {isCompleted && (
                <Alert color="success" className="d-flex align-items-center gap-2 p-3 mb-4">
                  <Icon name="check-circle" className="fs-20px" />
                  <div>
                    <div className="fw-bold fs-13px">Season Rewards Successfully Disbursed</div>
                    <div className="fs-12px">
                      Disbursed on{" "}
                      <strong>
                        {liveSeason?.disbursedAt
                          ? dayjs(liveSeason.disbursedAt).format("MMM D, YYYY h:mm A")
                          : "N/A"}
                      </strong>{" "}
                      by <strong>{liveSeason?.disbursedByAdminEmail || "Admin"}</strong>. Total paid:{" "}
                      <strong>{formatNaira(liveSeason?.disbursementSummary?.totalCashDisbursed)}</strong> across{" "}
                      <strong>{liveSeason?.disbursementSummary?.totalWinnersPaid}</strong> winners.
                    </div>
                  </div>
                </Alert>
              )}

              {/* View Navigation Tabs */}
              <Nav tabs className="mb-3">
                <NavItem>
                  <NavLink
                    className={classnames({ active: activeTab === "overview" })}
                    onClick={() => setActiveTab("overview")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="users" className="me-1" />
                    All Candidates ({snapshot.allWinners?.length || 0})
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={classnames({ active: activeTab === "leagues" })}
                    onClick={() => setActiveTab("leagues")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="layers" className="me-1" />
                    By League ({snapshot.leagues?.length || 0})
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={classnames({ active: activeTab === "categories" })}
                    onClick={() => setActiveTab("categories")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="grid" className="me-1" />
                    By Category ({snapshot.categories?.length || 0})
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    className={classnames({ active: activeTab === "disqualified" })}
                    onClick={() => setActiveTab("disqualified")}
                    style={{ cursor: "pointer" }}
                  >
                    <Icon name="user-cross" className="me-1" />
                    Disqualified ({liveSeason?.disqualifiedUsers?.length || 0})
                  </NavLink>
                </NavItem>
              </Nav>

              {/* TAB 1: OVERVIEW / ALL WINNERS */}
              {activeTab === "overview" && (
                <div>
                  {snapshot.allWinners?.length === 0 ? (
                    <div className="text-center py-4 text-muted border rounded">
                      No eligible winning candidates found for this season.
                    </div>
                  ) : (
                    <div className="table-responsive border rounded">
                      <Table className="table-hover table-condensed fs-12px mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>User Details</th>
                            <th>Tier / League</th>
                            <th>Total Activity</th>
                            <th>Winnings Breakdown</th>
                            <th>Payable Prize</th>
                            {canDisqualify && <th className="text-end">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {snapshot.allWinners.map((cand) => (
                            <tr key={cand.userId}>
                              <td>
                                <div className="fw-bold fs-13px text-dark">
                                  {cand.user?.fullName}
                                </div>
                                <div className="text-muted fs-11px">{cand.user?.email}</div>
                                <div className="d-flex align-items-center gap-1 mt-1">
                                  {cand.user?.phone && (
                                    <span className="text-muted fs-10px">{cand.user.phone}</span>
                                  )}
                                  {cand.user?.bvnVerified ? (
                                    <Badge color="success" className="fs-10px px-1">
                                      BVN Verified
                                    </Badge>
                                  ) : (
                                    <Badge color="light" className="text-muted fs-10px px-1 border">
                                      Unverified
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td>
                                <Badge color="secondary" className="text-uppercase fs-11px">
                                  {cand.leagueKey}
                                </Badge>
                              </td>
                              <td>
                                <div>
                                  <strong>{formatNaira(cand.totalVolume)}</strong>
                                </div>
                                <div className="text-muted fs-11px">
                                  {(cand.totalPoints || 0).toLocaleString()} pts
                                </div>
                              </td>
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  {cand.awards.map((award, aIdx) => (
                                    <div key={aIdx} className="fs-11px text-muted">
                                      <span className="fw-bold text-dark">#{award.rank}</span> in{" "}
                                      <span>{award.scopeTitle}</span>:{" "}
                                      <span className="text-success fw-bold">
                                        {formatNaira(award.cashBonus)}
                                      </span>
                                      {award.spinTickets > 0 && (
                                        <span> + {award.spinTickets} spins</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </td>
                              <td>
                                <div className="fw-bold text-success fs-13px">
                                  {formatNaira(cand.netCashBonus)}
                                </div>
                                <div className="text-info fs-11px">
                                  {cand.netSpinTickets > 0
                                    ? `+ ${cand.netSpinTickets} Spin Tickets`
                                    : "No spins"}
                                </div>
                                {cand.isCapped && (
                                  <Badge color="warning" className="fs-10px mt-1">
                                    Capped by Policy
                                  </Badge>
                                )}
                              </td>
                              {canDisqualify && (
                                <td className="text-end">
                                  <Button
                                    color="danger"
                                    size="sm"
                                    outline
                                    onClick={() => handleOpenDisqualify(cand)}
                                    title="Disqualify user"
                                    className="p-1 px-2"
                                  >
                                    <Icon name="user-cross" className="me-1" />
                                    Disqualify
                                  </Button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: BY LEAGUE */}
              {activeTab === "leagues" && (
                <div>
                  <div className="d-flex gap-2 mb-3">
                    {snapshot.leagues.map((l) => (
                      <Button
                        key={l.leagueKey}
                        color={selectedLeagueKey === l.leagueKey ? "primary" : "light"}
                        size="sm"
                        onClick={() => setSelectedLeagueKey(l.leagueKey)}
                      >
                        {l.displayName}{" "}
                        <span className="ms-1 badge bg-dark bg-opacity-25">
                          {l.totalParticipants} users
                        </span>
                      </Button>
                    ))}
                  </div>

                  {(() => {
                    const group = snapshot.leagues.find((l) => l.leagueKey === selectedLeagueKey);
                    if (!group) return null;

                    return (
                      <Card className="border">
                        <CardBody className="p-3">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <div>
                              <h6 className="mb-0 fw-bold">{group.displayName} Leaderboard</h6>
                              <div className="fs-12px text-muted">
                                Spend Bracket: {formatNaira(group.minVolume)} -{" "}
                                {group.maxVolume ? formatNaira(group.maxVolume) : "Unlimited"} | Min Quorum:{" "}
                                {group.minParticipants} participants
                              </div>
                            </div>
                            <div>
                              {group.hasQuorum ? (
                                <Badge color="success">
                                  <Icon name="check" className="me-1" />
                                  Quorum Met ({group.totalParticipants}/{group.minParticipants})
                                </Badge>
                              ) : (
                                <Badge color="warning">
                                  <Icon name="alert-circle" className="me-1" />
                                  Quorum Not Met (Prizes ₦0)
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="table-responsive border rounded">
                            <Table className="table-hover table-condensed fs-12px mb-0">
                              <thead className="table-light">
                                <tr>
                                  <th>Rank</th>
                                  <th>User Details</th>
                                  <th>Total Activity</th>
                                  <th>League Prize</th>
                                  {canDisqualify && <th className="text-end">Actions</th>}
                                </tr>
                              </thead>
                              <tbody>
                                {group.candidates.length === 0 ? (
                                  <tr>
                                    <td colSpan={canDisqualify ? 5 : 4} className="text-center py-3 text-muted">
                                      No eligible candidates in this league.
                                    </td>
                                  </tr>
                                ) : (
                                  group.candidates.map((cand) => {
                                    const lAward = cand.awards.find(
                                      (a) => a.awardScope === "league" && a.scopeKey === group.leagueKey
                                    );
                                    return (
                                      <tr key={cand.userId}>
                                        <td className="fw-bold fs-13px">#{lAward?.rank || "-"}</td>
                                        <td>
                                          <div className="fw-bold">{cand.user?.fullName}</div>
                                          <div className="text-muted fs-11px">{cand.user?.email}</div>
                                        </td>
                                        <td>
                                          <div>{formatNaira(cand.totalVolume)}</div>
                                          <div className="text-muted fs-11px">
                                            {(cand.totalPoints || 0).toLocaleString()} pts
                                          </div>
                                        </td>
                                        <td>
                                          <div className="text-success fw-bold">
                                            {formatNaira(lAward?.cashBonus)}
                                          </div>
                                          <div className="text-info fs-11px">
                                            {lAward?.spinTickets > 0
                                              ? `+ ${lAward.spinTickets} spins`
                                              : "0 spins"}
                                          </div>
                                        </td>
                                        {canDisqualify && (
                                          <td className="text-end">
                                            <Button
                                              color="danger"
                                              size="sm"
                                              outline
                                              onClick={() => handleOpenDisqualify(cand)}
                                              className="p-1 px-2"
                                            >
                                              Disqualify
                                            </Button>
                                          </td>
                                        )}
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </Table>
                          </div>
                        </CardBody>
                      </Card>
                    );
                  })()}
                </div>
              )}

              {/* TAB 3: BY CATEGORY */}
              {activeTab === "categories" && (
                <div>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {snapshot.categories.map((c) => (
                      <Button
                        key={c.categoryKey}
                        color={selectedCategoryKey === c.categoryKey ? "primary" : "light"}
                        size="sm"
                        onClick={() => setSelectedCategoryKey(c.categoryKey)}
                      >
                        {c.displayName}{" "}
                        <span className="ms-1 badge bg-dark bg-opacity-25">
                          {c.totalParticipants} users
                        </span>
                      </Button>
                    ))}
                  </div>

                  {(() => {
                    const catGroup = snapshot.categories.find(
                      (c) => c.categoryKey === selectedCategoryKey
                    );
                    if (!catGroup) return null;

                    return (
                      <Card className="border">
                        <CardBody className="p-3">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <div>
                              <h6 className="mb-0 fw-bold">{catGroup.displayName} Winners</h6>
                              <div className="fs-12px text-muted">
                                Scope: <code>{catGroup.rewardScope}</code> | Rank By:{" "}
                                <code>{catGroup.rankBy}</code> | Min Quorum: {catGroup.minParticipants}
                              </div>
                            </div>
                            <div>
                              {catGroup.hasQuorum ? (
                                <Badge color="success">Quorum Met</Badge>
                              ) : (
                                <Badge color="warning">Quorum Not Met (Prizes ₦0)</Badge>
                              )}
                            </div>
                          </div>

                          <div className="table-responsive border rounded">
                            <Table className="table-hover table-condensed fs-12px mb-0">
                              <thead className="table-light">
                                <tr>
                                  <th>Rank</th>
                                  <th>User Details</th>
                                  <th>Category Prize</th>
                                  {canDisqualify && <th className="text-end">Actions</th>}
                                </tr>
                              </thead>
                              <tbody>
                                {catGroup.candidates.length === 0 ? (
                                  <tr>
                                    <td colSpan={canDisqualify ? 4 : 3} className="text-center py-3 text-muted">
                                      No eligible candidates in this category.
                                    </td>
                                  </tr>
                                ) : (
                                  catGroup.candidates.map((cand) => {
                                    const cAward = cand.awards.find(
                                      (a) =>
                                        a.awardScope === "category" &&
                                        a.scopeKey.startsWith(catGroup.categoryKey)
                                    );
                                    return (
                                      <tr key={cand.userId}>
                                        <td className="fw-bold fs-13px">#{cAward?.rank || "-"}</td>
                                        <td>
                                          <div className="fw-bold">{cand.user?.fullName}</div>
                                          <div className="text-muted fs-11px">{cand.user?.email}</div>
                                        </td>
                                        <td>
                                          <div className="text-success fw-bold">
                                            {formatNaira(cAward?.cashBonus)}
                                          </div>
                                          <div className="text-info fs-11px">
                                            {cAward?.spinTickets > 0
                                              ? `+ ${cAward.spinTickets} spins`
                                              : "0 spins"}
                                          </div>
                                        </td>
                                        {canDisqualify && (
                                          <td className="text-end">
                                            <Button
                                              color="danger"
                                              size="sm"
                                              outline
                                              onClick={() => handleOpenDisqualify(cand)}
                                              className="p-1 px-2"
                                            >
                                              Disqualify
                                            </Button>
                                          </td>
                                        )}
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </Table>
                          </div>
                        </CardBody>
                      </Card>
                    );
                  })()}
                </div>
              )}

              {/* TAB 4: DISQUALIFIED USERS */}
              {activeTab === "disqualified" && (
                <div>
                  {(liveSeason?.disqualifiedUsers || []).length === 0 ? (
                    <div className="text-center py-4 text-muted border rounded">
                      No participants have been disqualified in this season.
                    </div>
                  ) : (
                    <div className="table-responsive border rounded">
                      <Table className="table-hover table-condensed fs-12px mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>User ID</th>
                            <th>Disqualification Reason</th>
                            <th>Disqualified By</th>
                            <th>Date</th>
                            {canDisqualify && <th className="text-end">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {(liveSeason?.disqualifiedUsers || []).map((dq, idx) => (
                            <tr key={idx}>
                              <td>
                                <code>{dq.userId}</code>
                              </td>
                              <td className="text-danger fw-bold">{dq.reason || "Fraud investigation"}</td>
                              <td>{dq.disqualifiedByAdminEmail || "Admin"}</td>
                              <td>{dayjs(dq.disqualifiedAt).format("MMM D, YYYY h:mm A")}</td>
                              {canDisqualify && (
                                <td className="text-end">
                                  <Button
                                    color="success"
                                    size="sm"
                                    outline
                                    disabled={isDisqualifying}
                                    onClick={() => {
                                      toggleDisqualify(
                                        {
                                          userId: dq.userId,
                                          isDisqualified: false,
                                        },
                                        { onSuccess: () => refetch() }
                                      );
                                    }}
                                    className="p-1 px-2"
                                  >
                                    Reinstate User
                                  </Button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </ModalBody>

        <ModalFooter className="border-top d-flex justify-content-between">
          <Button color="light" size="sm" onClick={toggle}>
            Close
          </Button>

          <div className="d-flex align-items-center gap-2">
            {canMarkReviewed && (
              <Button
                color="primary"
                size="sm"
                disabled={isMarkingReviewed || isLoading}
                onClick={handleMarkReviewed}
              >
                {isMarkingReviewed ? <Spinner size="sm" className="me-1" /> : <Icon name="check" className="me-1" />}
                Mark as Reviewed
              </Button>
            )}

            {canDisburse && (
              <Button
                color="success"
                size="sm"
                disabled={isLoading}
                onClick={() => setDisburseConfirmModal({ isOpen: true, inputSeasonId: "" })}
              >
                <Icon name="wallet" className="me-1" />
                Disburse Rewards
              </Button>
            )}
          </div>
        </ModalFooter>
      </Modal>

      {/* Disqualification Prompt Modal */}
      <Modal
        isOpen={disqualifyPrompt.isOpen}
        toggle={() => setDisqualifyPrompt({ isOpen: false, candidate: null, reason: "" })}
        size="md"
        className="modal-dialog-centered"
      >
        <ModalHeader
          toggle={() => setDisqualifyPrompt({ isOpen: false, candidate: null, reason: "" })}
        >
          Disqualify Candidate
        </ModalHeader>
        <ModalBody>
          <p className="fs-13px text-muted mb-3">
            Disqualifying this candidate will remove them from all leaderboard prize pools for this season.
            Prizes will automatically roll down to the next ranked eligible user.
          </p>

          <div className="p-3 bg-light rounded mb-3">
            <div className="fw-bold">{disqualifyPrompt.candidate?.user?.fullName}</div>
            <div className="text-muted fs-12px">{disqualifyPrompt.candidate?.user?.email}</div>
            <div className="fs-12px mt-1">
              Current Prize:{" "}
              <strong className="text-success">
                {formatNaira(disqualifyPrompt.candidate?.netCashBonus)}
              </strong>{" "}
              + {disqualifyPrompt.candidate?.netSpinTickets} spins
            </div>
          </div>

          <FormGroup>
            <Label className="fs-12px fw-bold">Reason for Disqualification</Label>
            <Input
              type="textarea"
              rows="3"
              placeholder="e.g. Terms of service violation, automated botting, fraudulent chargeback history..."
              value={disqualifyPrompt.reason}
              onChange={(e) =>
                setDisqualifyPrompt((prev) => ({ ...prev, reason: e.target.value }))
              }
            />
          </FormGroup>
        </ModalBody>
        <ModalFooter>
          <Button
            color="light"
            size="sm"
            onClick={() => setDisqualifyPrompt({ isOpen: false, candidate: null, reason: "" })}
          >
            Cancel
          </Button>
          <Button
            color="danger"
            size="sm"
            disabled={!disqualifyPrompt.reason.trim() || isDisqualifying}
            onClick={() => handleConfirmDisqualify(true)}
          >
            {isDisqualifying ? <Spinner size="sm" /> : "Confirm Disqualification"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Typing Confirmation Modal for Disbursement */}
      <Modal
        isOpen={disburseConfirmModal.isOpen}
        toggle={() => setDisburseConfirmModal({ isOpen: false, inputSeasonId: "" })}
        size="md"
        className="modal-dialog-centered"
      >
        <ModalHeader toggle={() => setDisburseConfirmModal({ isOpen: false, inputSeasonId: "" })}>
          <span className="text-danger">Confirm Final Reward Disbursement</span>
        </ModalHeader>
        <ModalBody>
          <Alert color="danger" className="fs-12px mb-3">
            <div className="fw-bold mb-1">WARNING: Real Financial Payout</div>
            This action will credit user bonus wallets and grant spin tickets for all eligible winners.
            The ledger ensures idempotency so prizes are never double-credited, but executed payouts cannot be automatically reversed.
          </Alert>

          <div className="bg-light p-3 rounded mb-3 fs-13px">
            <div className="d-flex justify-content-between mb-1">
              <span className="text-muted">Total Cash to Credit:</span>
              <strong className="text-success">{formatNaira(snapshot?.totalCashPayout)}</strong>
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-muted">Total Spin Tickets:</span>
              <strong className="text-info">{snapshot?.totalSpinTicketsPayout || 0} tickets</strong>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Eligible Winners:</span>
              <strong>{snapshot?.totalUniqueWinners || 0} users</strong>
            </div>
          </div>

          <p className="fs-13px text-muted mb-2">
            To confirm this payout, please type the season code <code>{season?.seasonId}</code> below:
          </p>

          <Input
            type="text"
            placeholder={season?.seasonId}
            value={disburseConfirmModal.inputSeasonId}
            onChange={(e) =>
              setDisburseConfirmModal((prev) => ({
                ...prev,
                inputSeasonId: e.target.value,
              }))
            }
          />
        </ModalBody>
        <ModalFooter>
          <Button
            color="light"
            size="sm"
            onClick={() => setDisburseConfirmModal({ isOpen: false, inputSeasonId: "" })}
          >
            Cancel
          </Button>
          <Button
            color="danger"
            size="sm"
            disabled={
              disburseConfirmModal.inputSeasonId.trim() !== season?.seasonId || isDisbursing
            }
            onClick={handleConfirmDisburse}
          >
            {isDisbursing ? <Spinner size="sm" className="me-1" /> : <Icon name="check" className="me-1" />}
            Confirm & Execute Disbursement
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

export default ReviewCandidatesModal;
