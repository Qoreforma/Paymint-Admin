import React, { useState, useEffect } from "react";
import { Modal, ModalBody, Spinner, Badge } from "reactstrap";
import {
  useGetSpinTicketsInspector,
  previewExpireSpinTickets,
  useExpireSpinTickets,
} from "../../../../api/spinRewards";
import { Button, Icon } from "../../../../components/Component";
import { usePermission } from "../../../../utils/usePermission";
import { formatDateWithTime } from "../../../../utils/Utils";

const SOURCE_OPTIONS = [
  { value: "", label: "All Spin Sources" },
  { value: "normal_referral", label: "Normal Referral" },
  { value: "funnel_1_welcome", label: "Funnel 1 (Day 1 Welcome)" },
  { value: "funnel_4_comeback", label: "Funnel 4 (Day 45 Comeback)" },
  { value: "monthly_activity", label: "Monthly / Activity Reward" },
  { value: "leaderboard_prize", label: "Leaderboard Prize" },
  { value: "manual_admin", label: "Manual Admin Grant" },
];

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending (Left to Spin)" },
  { value: "claimed", label: "Claimed (Spun)" },
  { value: "expired", label: "Expired" },
  { value: "all", label: "All Statuses" },
];

const SOURCE_BADGE_CLASS = {
  normal_referral: "bg-primary-dim text-primary",
  funnel_1_welcome: "bg-info-dim text-info",
  funnel_4_comeback: "bg-warning-dim text-warning",
  monthly_activity: "bg-purple-dim text-purple",
  leaderboard_prize: "bg-success-dim text-success",
  manual_admin: "bg-light text-dark border",
};

const SpinTicketsModal = ({
  isOpen,
  toggle,
  tiers = [],
  months = [],
  initialTierId = "",
  initialSource = "",
  initialMonth = "",
}) => {
  const { hasPermission } = usePermission();
  const canManage = hasPermission("spin_rewards.manage_tiers");

  const [tierId, setTierId] = useState(initialTierId);
  const [source, setSource] = useState(initialSource);
  const [month, setMonth] = useState(initialMonth);
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Expire / Invalidate controls
  const [expireMode, setExpireMode] = useState("expire_now");
  const [expiresInHours, setExpiresInHours] = useState(48);
  const [expireReason, setExpireReason] = useState("");
  const [previewInfo, setPreviewInfo] = useState(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTierId(initialTierId || "");
      setSource(initialSource || "");
      setMonth(initialMonth || "");
      setStatus("pending");
      setSearch("");
      setExpireReason("");
      setPage(1);
      setPreviewInfo(null);
    }
  }, [isOpen, initialTierId, initialSource, initialMonth]);

  const { data, isLoading, isFetching } = useGetSpinTicketsInspector(
    { tierId, source, month, status, search, page, limit: 15 },
    isOpen
  );

  const { mutate: expireTickets, isLoading: isExpiring } = useExpireSpinTickets();

  const tickets = data?.tickets || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  const hasBulkFilter = Boolean(tierId || source || month || search.trim());

  const handlePreviewBulk = async () => {
    if (!hasBulkFilter) return;
    setIsPreviewing(true);
    try {
      const res = await previewExpireSpinTickets({
        mode: expireMode,
        expiresInHours: expireMode === "set_expiry" ? Number(expiresInHours) : undefined,
        tierId: tierId || undefined,
        source: source || undefined,
        month: month || undefined,
        search: search.trim() || undefined,
      });
      setPreviewInfo(res);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmBulk = () => {
    if (!hasBulkFilter) return;
    expireTickets(
      {
        mode: expireMode,
        expiresInHours: expireMode === "set_expiry" ? Number(expiresInHours) : undefined,
        reason: expireReason.trim() || undefined,
        tierId: tierId || undefined,
        source: source || undefined,
        month: month || undefined,
        search: search.trim() || undefined,
      },
      {
        onSuccess: () => {
          setPreviewInfo(null);
          setPage(1);
        },
      }
    );
  };

  const handleExpireSingle = (ticket) => {
    const userLabel = ticket.user?.email || "this user";
    if (
      !window.confirm(
        `Expire this "${ticket.sourceLabel}" spin ticket for ${userLabel}? Once expired, the user will no longer see it in their app.`
      )
    ) {
      return;
    }
    expireTickets({
      mode: "expire_now",
      ticketIds: [ticket._id],
      reason: expireReason.trim() || "Expired by administrator",
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      toggle={toggle}
      className="modal-dialog-centered"
      size="xl"
      style={{ maxWidth: "1100px" }}
    >
      <ModalBody className="p-0">
        {/* Header */}
        <div className="p-4 border-bottom bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h5 className="mb-1 fw-bold text-dark d-flex align-items-center gap-2">
              <Icon name="ticket" className="text-primary" />
              <span>Spin Tickets Inspector &amp; Expiry Control</span>
            </h5>
            <p className="text-muted fs-12px mb-0">
              Inspect spin tickets by round, source (Normal, Funnel 1, Funnel 4, Monthly, Leaderboard), or month — and expire unused tickets if needed.
            </p>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={toggle}
          />
        </div>

        <div className="p-4 bg-lighter">
          {/* Filters */}
          <div className="bg-white p-3 rounded border shadow-xs mb-3">
            <div className="row g-2 align-items-end">
              <div className="col-12 col-md-3">
                <label className="form-label fs-11px fw-bold text-muted mb-1">Round / Tier</label>
                <select
                  className="form-select form-select-sm"
                  value={tierId}
                  onChange={(e) => {
                    setTierId(e.target.value);
                    setPage(1);
                    setPreviewInfo(null);
                  }}
                >
                  <option value="">All Rounds</option>
                  {tiers.map((t) => (
                    <option key={t.tierId} value={t.tierId}>
                      {t.tierName} {t.isActive ? "(Live)" : "(Inactive)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label className="form-label fs-11px fw-bold text-muted mb-1">Spin Source</label>
                <select
                  className="form-select form-select-sm"
                  value={source}
                  onChange={(e) => {
                    setSource(e.target.value);
                    setPage(1);
                    setPreviewInfo(null);
                  }}
                >
                  {SOURCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-2">
                <label className="form-label fs-11px fw-bold text-muted mb-1">Month</label>
                <select
                  className="form-select form-select-sm"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    setPage(1);
                    setPreviewInfo(null);
                  }}
                >
                  <option value="">All Months</option>
                  {months.map((m) => (
                    <option key={m.monthKey} value={m.monthKey}>
                      {m.monthLabel} ({m.pending} left)
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-2">
                <label className="form-label fs-11px fw-bold text-muted mb-1">Status</label>
                <select
                  className="form-select form-select-sm"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                    setPreviewInfo(null);
                  }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-2">
                <label className="form-label fs-11px fw-bold text-muted mb-1">User / Note</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Email or reason..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                    setPreviewInfo(null);
                  }}
                />
              </div>
            </div>
          </div>

          {/* Bulk Invalidate / Expire Bar */}
          {canManage && status === "pending" && (
            <div className="bg-white p-3 rounded border border-warning mb-3">
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
                <div className="d-flex flex-wrap align-items-end gap-2">
                  <div>
                    <label className="form-label fs-11px fw-bold text-muted mb-1">
                      Bulk Action on Filtered Pending Tickets
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={expireMode}
                      onChange={(e) => {
                        setExpireMode(e.target.value);
                        setPreviewInfo(null);
                      }}
                    >
                      <option value="expire_now">Expire Immediately (Remove from App)</option>
                      <option value="set_expiry">Set Expiry Deadline (Hours from Now)</option>
                    </select>
                  </div>

                  {expireMode === "set_expiry" && (
                    <div style={{ width: "130px" }}>
                      <label className="form-label fs-11px fw-bold text-muted mb-1">
                        Expires in (hrs)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="8760"
                        className="form-control form-control-sm"
                        value={expiresInHours}
                        onChange={(e) => {
                          setExpiresInHours(e.target.value);
                          setPreviewInfo(null);
                        }}
                      />
                    </div>
                  )}

                  <div style={{ minWidth: "220px" }}>
                    <label className="form-label fs-11px fw-bold text-muted mb-1">
                      Audit Reason (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Unused Nov monthly spin cleanup"
                      value={expireReason}
                      onChange={(e) => setExpireReason(e.target.value)}
                    />
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <Button
                    color="warning"
                    size="sm"
                    outline
                    disabled={!hasBulkFilter || isPreviewing || isExpiring}
                    onClick={handlePreviewBulk}
                    title={
                      !hasBulkFilter
                        ? "Select at least one filter (Round, Source, Month, or Search) first"
                        : "Check how many pending tickets match"
                    }
                  >
                    {isPreviewing ? "Checking..." : "Preview Matching"}
                  </Button>
                </div>
              </div>

              {!hasBulkFilter && (
                <div className="text-muted fs-11px mt-2">
                  Select at least one filter (Round, Source, Month, or User search) to bulk-expire matching pending tickets.
                </div>
              )}

              {previewInfo && (
                <div className="alert alert-warning mt-2 mb-0 p-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span className="fs-12px">
                    <strong>{previewInfo.matchedCount}</strong> pending ticket(s) across{" "}
                    <strong>{previewInfo.affectedUsersCount}</strong> user(s) will be{" "}
                    {previewInfo.mode === "expire_now"
                      ? "expired immediately (removed from their app)."
                      : `scheduled to expire at ${formatDateWithTime(previewInfo.expiresAt)}.`}
                  </span>
                  {previewInfo.matchedCount > 0 && (
                    <Button
                      color="danger"
                      size="sm"
                      disabled={isExpiring}
                      onClick={handleConfirmBulk}
                    >
                      {isExpiring ? "Applying..." : "Confirm & Apply"}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tickets Table */}
          <div className="bg-white rounded border shadow-xs overflow-hidden">
            <div className="table-responsive" style={{ maxHeight: "46vh" }}>
              <table className="table table-tranx mb-0">
                <thead className="table-light">
                  <tr className="tb-tnx-head fs-11px">
                    <th>User</th>
                    <th>Round / Tier</th>
                    <th>Source &amp; Reason</th>
                    <th>Earned</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    {canManage && <th className="text-end">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={canManage ? 7 : 6} className="text-center py-4">
                        <Spinner size="sm" color="primary" className="me-2" />
                        <span>Loading tickets...</span>
                      </td>
                    </tr>
                  ) : tickets.length === 0 ? (
                    <tr>
                      <td colSpan={canManage ? 7 : 6} className="text-center py-4 text-muted">
                        No spin tickets match your filters.
                      </td>
                    </tr>
                  ) : (
                    tickets.map((ticket) => {
                      const userName = ticket.user
                        ? `${ticket.user.firstname || ""} ${ticket.user.lastname || ""}`.trim() ||
                          ticket.user.username ||
                          "User"
                        : "Unknown User";
                      const badgeCls =
                        SOURCE_BADGE_CLASS[ticket.source] || "bg-light text-dark border";

                      return (
                        <tr key={ticket._id} className="tb-tnx-item fs-12px">
                          <td>
                            <span className="fw-bold d-block text-dark">{userName}</span>
                            <span className="text-muted fs-11px">{ticket.user?.email || "—"}</span>
                          </td>
                          <td>
                            <span className="fw-bold d-block">
                              {ticket.tier?.name || "Unknown"}
                            </span>
                            <span
                              className={`fs-10px ${
                                ticket.tier?.isActive ? "text-success" : "text-muted"
                              }`}
                            >
                              {ticket.tier?.isActive ? "Active Round" : "Inactive Round"}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${badgeCls} fs-11px mb-1`}>
                              {ticket.sourceLabel}
                            </span>
                            {ticket.grantReason && (
                              <span className="text-muted fs-11px d-block">
                                {ticket.grantReason}
                              </span>
                            )}
                            {ticket.invalidationReason && (
                              <span className="text-danger fs-11px d-block">
                                Note: {ticket.invalidationReason}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="text-muted fs-11px">
                              {ticket.earnedAt ? formatDateWithTime(ticket.earnedAt) : "—"}
                            </span>
                          </td>
                          <td>
                            <span className="text-muted fs-11px">
                              {ticket.expiresAt ? formatDateWithTime(ticket.expiresAt) : "No expiry"}
                            </span>
                          </td>
                          <td>
                            {ticket.effectiveStatus === "pending" ? (
                              <Badge color="warning" className="text-dark fs-11px">
                                Pending
                              </Badge>
                            ) : ticket.effectiveStatus === "claimed" ? (
                              <Badge color="success" className="fs-11px">
                                Claimed
                              </Badge>
                            ) : (
                              <Badge color="danger" className="fs-11px">
                                Expired
                              </Badge>
                            )}
                          </td>
                          {canManage && (
                            <td className="text-end">
                              {ticket.effectiveStatus === "pending" ? (
                                <Button
                                  color="danger"
                                  size="xs"
                                  outline
                                  disabled={isExpiring}
                                  onClick={() => handleExpireSingle(ticket)}
                                >
                                  Expire Now
                                </Button>
                              ) : (
                                <span className="text-muted fs-11px">—</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-2 px-3 border-top bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="text-muted fs-12px">
                Total: <strong>{total.toLocaleString()}</strong> ticket(s){" "}
                {isFetching && !isLoading ? "(Updating...)" : ""}
              </span>
              {totalPages > 1 && (
                <div className="d-flex align-items-center gap-1">
                  <Button
                    color="light"
                    size="xs"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span className="fs-12px px-2">
                    Page {page} / {totalPages}
                  </span>
                  <Button
                    color="light"
                    size="xs"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-3 border-top bg-white d-flex justify-content-end">
          <Button color="primary" size="sm" onClick={toggle}>
            Close
          </Button>
        </div>
      </ModalBody>
    </Modal>
  );
};

export default SpinTicketsModal;
