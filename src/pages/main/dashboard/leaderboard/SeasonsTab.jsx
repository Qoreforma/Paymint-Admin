import React, { useState } from "react";
import {
  Card,
  CardBody,
  Row,
  Col,
  Button,
  Spinner,
  Alert,
  Table,
  Badge,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormGroup,
  Label,
  Input,
  Progress,
} from "reactstrap";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Icon } from "../../../../components/Component";
import {
  useGetSeasons,
  useCreateSeason,
  useUpdateSeasonDetails,
  useUpdateSeasonStatus,
} from "../../../../api/leaderboard";
import RecalculateModal from "./RecalculateModal";
import ReviewCandidatesModal from "./ReviewCandidatesModal";

dayjs.extend(relativeTime);

const statusColorMap = {
  scheduled: "info",
  active: "success",
  closed_pending_review: "warning",
  reviewed: "primary",
  completed: "secondary",
  cancelled: "danger",
};

const formatNaira = (amt) => {
  if (amt === null || amt === undefined) return "₦0";
  return `₦${Number(amt).toLocaleString()}`;
};

const SeasonsTab = ({ onSelectSeasonForConfig }) => {
  const { data: seasons = [], isLoading, error, refetch } = useGetSeasons();
  const { mutate: createSeason, isLoading: isCreating } = useCreateSeason();
  const { mutate: updateDates, isLoading: isUpdatingDates } = useUpdateSeasonDetails();
  const { mutate: updateStatus, isLoading: isUpdatingStatus } = useUpdateSeasonStatus();

  // Create Season Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    seasonId: "",
    startDate: "",
    endDate: "",
  });

  // Edit Dates Modal State
  const [editingSeason, setEditingSeason] = useState(null);
  const [editDatesForm, setEditDatesForm] = useState({
    title: "",
    startDate: "",
    endDate: "",
  });

  // Action Confirmation Modals (Close Early / Cancel)
  const [confirmActionModal, setConfirmActionModal] = useState({
    isOpen: false,
    season: null,
    action: null, // "close_early" | "cancel"
  });

  // Recalculate Modal State
  const [recalcModalState, setRecalcModalState] = useState({
    isOpen: false,
    season: null,
  });

  // Review & Disburse Modal State
  const [reviewModalState, setReviewModalState] = useState({
    isOpen: false,
    season: null,
  });

  // Poll when any season is recalculating
  const hasActiveRecalc = seasons.some((s) => s.recalcStatus === "in_progress");
  React.useEffect(() => {
    if (hasActiveRecalc) {
      const interval = setInterval(() => {
        refetch();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [hasActiveRecalc, refetch]);

  const handleOpenCreate = () => {
    const now = new Date();
    const utcYear = now.getUTCFullYear();
    const utcMonth = now.getUTCMonth();
    const firstDay = new Date(Date.UTC(utcYear, utcMonth, 1));
    const lastDay = new Date(Date.UTC(utcYear, utcMonth + 1, 0, 23, 59, 59));

    setCreateForm({
      title: `${now.toLocaleString("en-US", { month: "long", timeZone: "UTC" })} ${utcYear} Season`,
      seasonId: `season-${utcYear}-${String(utcMonth + 1).padStart(2, "0")}`,
      startDate: firstDay.toISOString().slice(0, 10),
      endDate: lastDay.toISOString().slice(0, 10),
    });
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = () => {
    // Ensure endDate covers the full end day (23:59:59.999Z) rather than midnight 00:00:00.000Z
    const startIso = createForm.startDate.includes("T")
      ? new Date(createForm.startDate).toISOString()
      : `${createForm.startDate}T00:00:00.000Z`;
    const endIso = createForm.endDate.includes("T")
      ? new Date(createForm.endDate).toISOString()
      : `${createForm.endDate}T23:59:59.999Z`;

    createSeason(
      {
        title: createForm.title,
        seasonId: createForm.seasonId || undefined,
        startDate: startIso,
        endDate: endIso,
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
        },
      }
    );
  };

  const handleOpenEditDates = (season) => {
    setEditingSeason(season);
    setEditDatesForm({
      title: season.title || "",
      startDate: season.startDate ? dayjs(season.startDate).format("YYYY-MM-DDTHH:mm") : "",
      endDate: season.endDate ? dayjs(season.endDate).format("YYYY-MM-DDTHH:mm") : "",
    });
  };

  const handleEditDatesSubmit = () => {
    if (!editingSeason) return;
    updateDates(
      {
        seasonId: editingSeason.seasonId,
        title: editDatesForm.title,
        startDate: editDatesForm.startDate ? new Date(editDatesForm.startDate).toISOString() : undefined,
        endDate: editDatesForm.endDate ? new Date(editDatesForm.endDate).toISOString() : undefined,
      },
      {
        onSuccess: () => {
          setEditingSeason(null);
        },
      }
    );
  };

  const handleOpenConfirmAction = (season, action) => {
    setConfirmActionModal({
      isOpen: true,
      season,
      action,
    });
  };

  const handleConfirmActionSubmit = () => {
    const { season, action } = confirmActionModal;
    if (!season || !action) return;

    updateStatus(
      { seasonId: season.seasonId, action },
      {
        onSuccess: () => {
          setConfirmActionModal({ isOpen: false, season: null, action: null });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <Card className="card-bordered p-4 text-center">
        <Spinner color="primary" />
        <div className="fs-13px text-muted mt-2">Loading leaderboard seasons...</div>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert color="danger" className="d-flex align-items-center gap-2">
        <Icon name="alert-circle" className="fs-18px" />
        <div>Failed to load seasons: {error?.message || "Unknown error"}</div>
      </Alert>
    );
  }

  return (
    <div className="seasons-tab-wrapper">
      {/* Tab Header with Actions */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h6 className="mb-0 fs-15px fw-bold">Leaderboard Seasons</h6>
          <p className="fs-12px text-muted mb-0">
            Create, monitor, and recalculate customer leaderboard seasons.
          </p>
        </div>
        <Button color="primary" size="sm" onClick={handleOpenCreate} className="d-flex align-items-center gap-1">
          <Icon name="plus" />
          <span>Create New Season</span>
        </Button>
      </div>

      {/* Empty State */}
      {seasons.length === 0 ? (
        <Card className="card-bordered p-5 text-center">
          <div className="py-4">
            <Icon name="calendar" className="fs-36px text-muted mb-3" />
            <h6>No Seasons Configured</h6>
            <p className="text-muted fs-13px mb-4">
              Get started by creating your first leaderboard season. You can back-date the start to capture
              earlier transactions or schedule future seasons.
            </p>
            <Button color="primary" size="sm" onClick={handleOpenCreate}>
              <Icon name="plus" className="me-1" />
              Create First Season
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="card-bordered">
          <div className="table-responsive">
            <Table className="table-hover table-condensed fs-12px mb-0">
              <thead className="table-light">
                <tr>
                  <th>Season Code & Title</th>
                  <th>Window Period</th>
                  <th>Status</th>
                  <th>Recalc Status</th>
                  <th>Est. Max Liability</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {seasons.map((season) => {
                  const isRecalculating = season.recalcStatus === "in_progress";
                  const canEditDates = season.status === "scheduled" || season.status === "active";
                  const canCloseEarly = season.status === "active" || season.status === "scheduled";
                  const canCancel = season.status !== "completed" && season.status !== "cancelled";

                  return (
                    <tr key={season.seasonId}>
                      <td>
                        <div className="fw-bold fs-13px text-dark">{season.title}</div>
                        <div className="text-muted fs-11px">
                          Code: <code>{season.seasonId}</code> | Config v{season.configVersion || 1}
                        </div>
                      </td>
                      <td>
                        <div>
                          <strong>{dayjs(season.startDate).format("MMM D, YYYY")}</strong> &rarr;{" "}
                          <strong>{dayjs(season.endDate).format("MMM D, YYYY")}</strong>
                        </div>
                        <div className="fs-11px text-muted">
                          {dayjs().isAfter(season.endDate)
                            ? `Ended ${dayjs(season.endDate).fromNow()}`
                            : `Ends in ${dayjs(season.endDate).diff(dayjs(), "day")} days`}
                        </div>
                      </td>
                      <td>
                        <Badge color={statusColorMap[season.status] || "dark"} className="text-capitalize">
                          {season.status?.replace(/_/g, " ")}
                        </Badge>
                        {season.reviewedAt && (
                          <div className="fs-10px text-primary mt-1" title={season.reviewedByAdminEmail}>
                            Reviewed by {season.reviewedByAdminEmail?.split("@")[0]}
                          </div>
                        )}
                        {season.disbursedAt && (
                          <div className="fs-10px text-success mt-1">
                            Disbursed {formatNaira(season.disbursementSummary?.totalCashDisbursed)}
                          </div>
                        )}
                      </td>
                      <td>
                        {isRecalculating ? (
                          <div style={{ minWidth: "140px" }}>
                            <div className="d-flex align-items-center gap-1 text-primary fw-bold fs-11px mb-1">
                              <Spinner size="sm" color="primary" />
                              <span>Pass {season.recalcProgress?.currentPass || 1}/2</span>
                            </div>
                            <Progress
                              animated
                              color="primary"
                              value={season.recalcProgress?.scannedCount > 0 ? 70 : 25}
                              style={{ height: "6px" }}
                            />
                            <div className="fs-10px text-muted mt-1">
                              Scored: {(season.recalcProgress?.scoredCount || 0).toLocaleString()}
                            </div>
                          </div>
                        ) : season.requiresRecalc ? (
                          <span className="badge-recalc d-inline-flex align-items-center gap-1">
                            <Icon name="alert-triangle" />
                            Recalc Required
                          </span>
                        ) : season.recalcStatus === "completed" ? (
                          <Badge color="light" className="text-success border">
                            <Icon name="check" className="me-1" />
                            Up to date
                          </Badge>
                        ) : (
                          <span className="text-muted fs-11px">Idle</span>
                        )}
                      </td>
                      <td>
                        <div className="fw-bold">
                          {formatNaira(season.maxPayoutLiability?.totalEstimatedNairaLiability)}
                        </div>
                        <div className="fs-11px text-muted">
                          Cash: {formatNaira(season.maxPayoutLiability?.cashBonus)} | Spins:{" "}
                          {(season.maxPayoutLiability?.spinTickets || 0).toLocaleString()}
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end align-items-center gap-1">
                          {/* Review & Disburse Action */}
                          {(season.status === "closed_pending_review" ||
                            season.status === "reviewed" ||
                            season.status === "completed") && (
                            <Button
                              color={
                                season.status === "reviewed"
                                  ? "success"
                                  : season.status === "completed"
                                  ? "light"
                                  : "warning"
                              }
                              size="sm"
                              onClick={() => setReviewModalState({ isOpen: true, season })}
                              className="p-1 px-2"
                              title={
                                season.status === "completed"
                                  ? "View disbursement summary"
                                  : "Review candidates & disburse rewards"
                              }
                            >
                              <Icon
                                name={season.status === "completed" ? "eye" : "award"}
                                className="me-1"
                              />
                              <span>
                                {season.status === "completed"
                                  ? "Payout"
                                  : season.status === "reviewed"
                                  ? "Disburse"
                                  : "Review"}
                              </span>
                            </Button>
                          )}

                          {/* Recalculate Button */}
                          <Button
                            color="info"
                            size="sm"
                            outline
                            onClick={() => setRecalcModalState({ isOpen: true, season })}
                            className="p-1 px-2"
                            title="Recalculate season live from transactions"
                          >
                            <Icon name="refresh" className="me-1" />
                            <span>{isRecalculating ? "Progress" : "Recalculate"}</span>
                          </Button>

                          {/* Edit Config in Tab 3 */}
                          {onSelectSeasonForConfig && (
                            <Button
                              color="light"
                              size="sm"
                              onClick={() => onSelectSeasonForConfig(season.seasonId)}
                              className="p-1 px-2"
                              title="Edit season configuration copy"
                            >
                              <Icon name="setting" className="me-1" />
                              <span>Config</span>
                            </Button>
                          )}

                          {/* Edit Dates Modal */}
                          {canEditDates && (
                            <Button
                              color="light"
                              size="sm"
                              onClick={() => handleOpenEditDates(season)}
                              className="p-1 px-2"
                              title="Edit season dates"
                            >
                              <Icon name="calendar" />
                            </Button>
                          )}

                          {/* Close Early Action */}
                          {canCloseEarly && (
                            <Button
                              color="warning"
                              size="sm"
                              outline
                              onClick={() => handleOpenConfirmAction(season, "close_early")}
                              className="p-1 px-2"
                              title="Close season early"
                            >
                              <Icon name="stop" />
                            </Button>
                          )}

                          {/* Cancel Season Action */}
                          {canCancel && (
                            <Button
                              color="danger"
                              size="sm"
                              outline
                              onClick={() => handleOpenConfirmAction(season, "cancel")}
                              className="p-1 px-2"
                              title="Cancel season"
                            >
                              <Icon name="trash" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </Card>
      )}

      {/* CREATE SEASON MODAL */}
      <Modal isOpen={isCreateOpen} toggle={() => setIsCreateOpen(false)} centered>
        <ModalHeader toggle={() => setIsCreateOpen(false)}>Create New Leaderboard Season</ModalHeader>
        <ModalBody>
          <FormGroup className="mb-3">
            <Label className="form-label fs-12px fw-bold">Season Title</Label>
            <Input
              type="text"
              placeholder="e.g. November 2026 Season"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
            />
          </FormGroup>

          <FormGroup className="mb-3">
            <Label className="form-label fs-12px fw-bold">Season Code / ID</Label>
            <Input
              type="text"
              placeholder="e.g. season-2026-11"
              value={createForm.seasonId}
              onChange={(e) => setCreateForm({ ...createForm, seasonId: e.target.value })}
            />
            <span className="fs-11px text-muted">Unique alphanumeric identifier for this season.</span>
          </FormGroup>

          <Row className="g-2 mb-3">
            <Col sm="6">
              <FormGroup>
                <Label className="form-label fs-12px fw-bold">Start Date</Label>
                <Input
                  type="date"
                  value={createForm.startDate}
                  onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                />
                <span className="fs-11px text-muted">Back-dated starts allowed.</span>
              </FormGroup>
            </Col>
            <Col sm="6">
              <FormGroup>
                <Label className="form-label fs-12px fw-bold">End Date</Label>
                <Input
                  type="date"
                  value={createForm.endDate}
                  onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                />
              </FormGroup>
            </Col>
          </Row>

          <div className="bg-light p-2 rounded fs-12px text-muted">
            <Icon name="info" className="me-1 text-primary" />
            The new season will be initialized by copying all rules, leagues, and categories from the
            Global Default Template. You can customize the season's config independently at any time.
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="light" size="sm" onClick={() => setIsCreateOpen(false)}>
            Cancel
          </Button>
          <Button
            color="primary"
            size="sm"
            disabled={!createForm.title || !createForm.startDate || !createForm.endDate || isCreating}
            onClick={handleCreateSubmit}
          >
            {isCreating ? <Spinner size="sm" /> : <Icon name="plus" className="me-1" />}
            Create Season
          </Button>
        </ModalFooter>
      </Modal>

      {/* EDIT DATES MODAL */}
      <Modal isOpen={Boolean(editingSeason)} toggle={() => setEditingSeason(null)} centered>
        <ModalHeader toggle={() => setEditingSeason(null)}>
          Edit Season Dates: {editingSeason?.title}
        </ModalHeader>
        <ModalBody>
          <FormGroup className="mb-3">
            <Label className="form-label fs-12px fw-bold">Season Title</Label>
            <Input
              type="text"
              value={editDatesForm.title}
              onChange={(e) => setEditDatesForm({ ...editDatesForm, title: e.target.value })}
            />
          </FormGroup>

          <Row className="g-2 mb-3">
            <Col sm="6">
              <FormGroup>
                <Label className="form-label fs-12px fw-bold">Start Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={editDatesForm.startDate}
                  onChange={(e) => setEditDatesForm({ ...editDatesForm, startDate: e.target.value })}
                />
              </FormGroup>
            </Col>
            <Col sm="6">
              <FormGroup>
                <Label className="form-label fs-12px fw-bold">End Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={editDatesForm.endDate}
                  onChange={(e) => setEditDatesForm({ ...editDatesForm, endDate: e.target.value })}
                />
              </FormGroup>
            </Col>
          </Row>

          {editingSeason?.status === "active" && (
            <Alert color="warning" className="fs-12px p-2 mb-0">
              <Icon name="alert-triangle" className="me-1" />
              Modifying the start date of an active season will flag the season for recalculation.
            </Alert>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="light" size="sm" onClick={() => setEditingSeason(null)}>
            Cancel
          </Button>
          <Button color="primary" size="sm" disabled={isUpdatingDates} onClick={handleEditDatesSubmit}>
            {isUpdatingDates ? <Spinner size="sm" /> : <Icon name="check" className="me-1" />}
            Save Dates
          </Button>
        </ModalFooter>
      </Modal>

      {/* CONFIRM STATUS ACTION MODAL (Close Early / Cancel) */}
      <Modal isOpen={confirmActionModal.isOpen} toggle={() => setConfirmActionModal({ isOpen: false, season: null, action: null })} centered>
        <ModalHeader toggle={() => setConfirmActionModal({ isOpen: false, season: null, action: null })}>
          {confirmActionModal.action === "close_early" ? "Close Season Early" : "Cancel Season"}
        </ModalHeader>
        <ModalBody>
          {confirmActionModal.action === "close_early" ? (
            <div>
              <p className="fs-13px">
                Are you sure you want to close <strong>{confirmActionModal.season?.title}</strong> early?
              </p>
              <div className="bg-light p-2 rounded fs-12px text-muted mb-0">
                This will set the season's end date to <strong>now</strong> and move the status to{" "}
                <code>closed_pending_review</code>. No new transactions will be scored for this season.
              </div>
            </div>
          ) : (
            <div>
              <p className="fs-13px text-danger">
                Are you sure you want to cancel <strong>{confirmActionModal.season?.title}</strong>?
              </p>
              <div className="bg-light p-2 rounded fs-12px text-muted mb-0">
                The season will be permanently marked as <code>cancelled</code> and removed from user-facing views.
              </div>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            color="light"
            size="sm"
            onClick={() => setConfirmActionModal({ isOpen: false, season: null, action: null })}
          >
            Cancel
          </Button>
          <Button
            color={confirmActionModal.action === "close_early" ? "warning" : "danger"}
            size="sm"
            disabled={isUpdatingStatus}
            onClick={handleConfirmActionSubmit}
          >
            {isUpdatingStatus ? <Spinner size="sm" /> : <Icon name="check" className="me-1" />}
            {confirmActionModal.action === "close_early" ? "Confirm Close Early" : "Confirm Cancel"}
          </Button>
        </ModalFooter>
      </Modal>

      {/* RECALCULATE MODAL */}
      <RecalculateModal
        isOpen={recalcModalState.isOpen}
        toggle={() => setRecalcModalState({ isOpen: false, season: null })}
        season={recalcModalState.season}
        onRecalcStarted={() => {
          refetch();
          setRecalcModalState({ isOpen: false, season: null });
        }}
      />

      {/* REVIEW & DISBURSE MODAL */}
      <ReviewCandidatesModal
        isOpen={reviewModalState.isOpen}
        toggle={() => setReviewModalState({ isOpen: false, season: null })}
        season={reviewModalState.season}
      />
    </div>
  );
};

export default SeasonsTab;
