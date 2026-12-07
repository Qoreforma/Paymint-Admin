import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Modal, ModalBody, ModalHeader, ModalFooter } from "reactstrap";

import {
  Block,
  Button,
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  UserAvatar,
} from "../../../../../components/Component";
import {
  findUpper,
  capitalizeFirstLetter,
  truncateText,
  formatDateWithHyphen,
  formatter,
} from "../../../../../utils/Utils";
import LoadingSpinner from "../../../../components/spinner";
import {
  useClawbackPaidInfluencerBonus,
  usePreviewInfluencerBatchRelease,
  useReleaseInfluencerBatch,
  useReviewInfluencerBonus,
  useReviewRegularMilestoneBonus,
} from "../../../../../api/users/user";

const RULE_LABELS = {
  accountCompletion: "Account",
  firstBillPayment: "1st Bill",
  transactionVolume1: "TH1",
  transactionVolume2: "TH2",
  transactionVolume3: "TH3",
  kycCompletion: "KYC",
};

const BONUS_STATUS_COLORS = {
  earned: "warning",
  pending_review: "warning",
  approved: "info",
  flagged: "danger",
  rejected: "secondary",
  paid: "success",
  clawed_back: "dark",
};

const OUTCOME_BADGE = {
  release: { color: "success", label: "Will Release" },
  reject: { color: "danger", label: "Failed (Reject)" },
  flag: { color: "warning", label: "Failed (Flag)" },
  hold_flagged: { color: "secondary", label: "Held (Flagged)" },
};

const ReferralUserList = ({
  list,
  referralsData,
  userId,
  userType,
  hasUpdatePermission,
  isLoading,
}) => {
  const isInfluencer = userType === "influencer" || userType === "micro-influencer";
  const summary = referralsData?.influencerSummary;
  const regularSummary = referralsData?.regularSummary;
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [reconfirmWarning, setReconfirmWarning] = useState(null);

  const { mutate: reviewBonus, isLoading: isReviewing } = useReviewInfluencerBonus(userId);
  const { mutate: reviewRegularMilestone, isLoading: isReviewingRegular } =
    useReviewRegularMilestoneBonus(userId);
  const { mutate: clawbackPaid, isLoading: isClawingBack } = useClawbackPaidInfluencerBonus(userId);
  const {
    data: previewResponse,
    isFetching: isPreviewLoading,
    refetch: refetchPreview,
  } = usePreviewInfluencerBatchRelease(userId, releaseModalOpen);
  const { mutate: releaseBatch, isLoading: isReleasing } = useReleaseInfluencerBatch(userId);

  const previewData = previewResponse?.data;

  const statusColor = useCallback((status) => {
    switch (status) {
      case "active":
        return "success";
      case "inactive":
        return "warning";
      case "suspended":
      case "blocked":
      case "fraudulent":
        return "danger";
      default:
        return "secondary";
    }
  }, []);

  const handleReview = (referralId, ruleType, action) => {
    let reason = "";
    if (action === "reject") {
      reason =
        window.prompt(
          "Reason for rejecting / clawing back this unreleased bonus:",
          "Flagged during review",
        ) ?? "";
    }
    reviewBonus({ referralId, ruleType, action, reason });
  };

  const handleReviewRegular = (referralId, bonusConfigId, action) => {
    let reason = "";
    if (action === "reject") {
      reason =
        window.prompt(
          "Reason for rejecting this regular referral milestone:",
          "Flagged by anti-abuse guard",
        ) ?? "";
    }
    reviewRegularMilestone({ referralId, bonusConfigId, action, reason });
  };

  const handleClawbackPaid = (referralId, ruleType) => {
    const reason = window.prompt(
      "Enter reason for post-payout clawback (will record owed amount & flag influencer without debiting main balance):",
      "Fraudulent or reversed referral detected post-payout",
    );
    if (!reason || reason.trim().length < 3) return;
    clawbackPaid({ referralId, ruleType, reason: reason.trim() });
  };

  const openReleasePreview = () => {
    setReconfirmWarning(null);
    setReleaseModalOpen(true);
    setTimeout(() => refetchPreview(), 0);
  };

  const handleConfirmRelease = () => {
    setReconfirmWarning(null);
    releaseBatch(
      {
        expectedRecheckedTotal: previewData?.totals?.recheckedTotal,
        expectedPassingCount: previewData?.totals?.passingCount,
        expectedWeekLabel: previewData?.weekLabel,
      },
      {
        onSuccess: (res) => {
          if (res?.data?.requiresReconfirmation) {
            setReconfirmWarning(
              res?.data?.message ||
                "Rechecked release total changed since preview. Please review the updated numbers and confirm again.",
            );
            return;
          }
          setReleaseModalOpen(false);
        },
      },
    );
  };

  return (
    <React.Fragment>
      {!isInfluencer && regularSummary && (
        <div className="row g-2 mb-3">
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Pending Payout
              </div>
              <div className="fw-bold text-warning" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(regularSummary.pending ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Flagged (Held)
              </div>
              <div className="fw-bold text-danger" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(regularSummary.flagged ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Total Paid
              </div>
              <div className="fw-bold text-success" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(regularSummary.paid ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Rejected
              </div>
              <div className="fw-bold text-muted" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(regularSummary.rejected ?? 0)}
              </div>
            </div>
          </div>
        </div>
      )}

      {isInfluencer && summary && (
        <div className="row g-2 mb-3">
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Escrow Balance (Locked)
              </div>
              <div className="fw-bold text-warning" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(summary.lockedReferralRewards ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Flagged / Held
              </div>
              <div className="fw-bold text-danger" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(summary.flagged ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Total Paid (Released)
              </div>
              <div className="fw-bold text-success" style={{ fontSize: "15px" }}>
                {formatter("NGN").format(summary.paid ?? 0)}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="p-2 border rounded bg-light">
              <div className="text-soft" style={{ fontSize: "11px" }}>
                Clawback Owed
              </div>
              <div
                className={`fw-bold ${(summary.clawbackOwedBalance ?? 0) > 0 ? "text-danger" : "text-muted"}`}
                style={{ fontSize: "15px" }}
              >
                {formatter("NGN").format(summary.clawbackOwedBalance ?? 0)}
              </div>
            </div>
          </div>
        </div>
      )}

      <Block>
        <DataTable className="card-stretch">
          <div className="card-inner position-relative card-tools-toggle">
            <div className="card-title-group">
              <h5 className="title">All Referred Users</h5>
              {isInfluencer && hasUpdatePermission && (
                <Button size="sm" color="primary" onClick={openReleasePreview}>
                  <Icon name="shield-check" className="me-1" />
                  <span>Review &amp; Release</span>
                </Button>
              )}
            </div>
          </div>
          {isLoading ? (
            <LoadingSpinner />
          ) : list?.length > 0 ? (
            <DataTableBody compact>
              <DataTableHead>
                <DataTableRow>
                  <span className="tb-tnx-head bg-white text-secondary">S/N</span>
                </DataTableRow>
                <DataTableRow>
                  <span className="tb-tnx-head bg-white text-secondary">User</span>
                </DataTableRow>
                <DataTableRow size="lg">
                  <span className="tb-tnx-head bg-white text-secondary">Username</span>
                </DataTableRow>
                <DataTableRow size="sm">
                  <span className="tb-tnx-head bg-white text-secondary">Date Joined</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="tb-tnx-head bg-white text-secondary">Device / Abuse</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="tb-tnx-head bg-white text-secondary">
                    {isInfluencer ? "Earned Rules & Review" : "Milestones & Review"}
                  </span>
                </DataTableRow>
                <DataTableRow size="sm">
                  <span className="tb-tnx-head bg-white text-secondary">App Version</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="tb-tnx-head bg-white text-secondary">Status</span>
                </DataTableRow>
              </DataTableHead>

              {list?.map((item, idx) => {
                const referred = item?.referredId;
                const infBonuses = item?.influencerBonuses || [];
                const regularMilestones = item?.bonusMilestones || [];
                const flaggedEntry = infBonuses.find((b) => b.status === "flagged" || b.flagReason);
                const flaggedMilestone = regularMilestones.find(
                  (m) => m.status === "flagged" || m.flagReason,
                );
                const activeFlagReason = isInfluencer
                  ? flaggedEntry?.flagReason
                  : flaggedMilestone?.flagReason;
                const deviceId =
                  referred?.registrationDeviceId ||
                  referred?.deviceHistory?.[0] ||
                  infBonuses.find((b) => b.deviceIdSnapshot)?.deviceIdSnapshot ||
                  regularMilestones.find((m) => m.deviceIdSnapshot)?.deviceIdSnapshot;

                return (
                  <DataTableItem className="text-secondary" key={item?._id || idx}>
                    <DataTableRow>
                      <span>{idx + 1}</span>
                    </DataTableRow>
                    <DataTableRow>
                      <Link to={`/user-details/${referred?._id}`}>
                        <div className="user-card">
                          <UserAvatar
                            theme={referred?.avatar}
                            className="xs"
                            text={findUpper(
                              `${capitalizeFirstLetter(referred?.firstname ?? "")} ${capitalizeFirstLetter(
                                referred?.lastname ?? "",
                              )}`,
                            )}
                            image={referred?.avatar}
                          />
                          <div className="user-name">
                            <span className="tb-lead ccap">
                              {truncateText(`${referred?.firstname ?? ""} ${referred?.lastname ?? ""}`, 20)}{" "}
                            </span>
                            <p className="text-primary fw-normal">{truncateText(referred?.email ?? "", 20)}</p>
                          </div>
                        </div>
                      </Link>
                    </DataTableRow>

                    <DataTableRow size="lg">
                      <span className="ccap">
                        {referred?.username ? truncateText(referred.username, 15) : "Not set"}
                      </span>
                    </DataTableRow>

                    <DataTableRow size="sm">
                      <span style={{ whiteSpace: "nowrap" }}>
                        {referred?.createdAt ? formatDateWithHyphen(referred.createdAt) : "—"}
                      </span>
                    </DataTableRow>

                    <DataTableRow size="md">
                      <div style={{ fontSize: "11px", maxWidth: "185px" }}>
                        {!referred?.emailVerifiedAt ? (
                          <Badge color="warning" className="badge-sm badge-dim mb-1">
                            Email Unverified
                          </Badge>
                        ) : activeFlagReason ? (
                          <Badge color="danger" className="badge-sm badge-dim mb-1">
                            {activeFlagReason}
                          </Badge>
                        ) : (
                          <Badge color="success" className="badge-sm badge-dim mb-1">
                            Verified &amp; Clean
                          </Badge>
                        )}
                        {deviceId && (
                          <div className="text-soft text-truncate" title={deviceId}>
                            Dev: {truncateText(deviceId, 14)}
                          </div>
                        )}
                      </div>
                    </DataTableRow>

                    <DataTableRow size="md">
                      {isInfluencer ? (
                        infBonuses.length === 0 ? (
                          <span className="text-soft" style={{ fontSize: "12px" }}>
                            No rule earned yet
                          </span>
                        ) : (
                          <div className="d-flex flex-column gap-1">
                            {infBonuses.map((bonus) => (
                              <div
                                key={bonus.ruleType}
                                className="d-flex align-items-center gap-1 flex-wrap"
                                style={{ fontSize: "11px" }}
                              >
                                <Badge
                                  color={BONUS_STATUS_COLORS[bonus.status] || "secondary"}
                                  className="badge-sm badge-dim"
                                >
                                  {RULE_LABELS[bonus.ruleType] || bonus.ruleType}: ₦
                                  {Number(bonus.recheckedAmount ?? bonus.amount ?? 0).toLocaleString()} ({bonus.status})
                                </Badge>
                                {hasUpdatePermission &&
                                  bonus.status !== "paid" &&
                                  bonus.status !== "clawed_back" && (
                                    <>
                                      {bonus.status !== "approved" && (
                                        <button
                                          type="button"
                                          disabled={isReviewing}
                                          className="btn btn-xs btn-outline-success py-0 px-1"
                                          onClick={() => handleReview(item._id, bonus.ruleType, "approve")}
                                        >
                                          Approve
                                        </button>
                                      )}
                                      {bonus.status !== "rejected" && (
                                        <button
                                          type="button"
                                          disabled={isReviewing}
                                          className="btn btn-xs btn-outline-danger py-0 px-1"
                                          onClick={() => handleReview(item._id, bonus.ruleType, "reject")}
                                        >
                                          Reject
                                        </button>
                                      )}
                                    </>
                                  )}
                                {hasUpdatePermission && bonus.status === "paid" && (
                                  <button
                                    type="button"
                                    disabled={isClawingBack}
                                    className="btn btn-xs btn-outline-dark py-0 px-1"
                                    onClick={() => handleClawbackPaid(item._id, bonus.ruleType)}
                                  >
                                    Clawback
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )
                      ) : regularMilestones.length === 0 ? (
                        <span className="text-soft" style={{ fontSize: "12px" }}>
                          No milestone earned yet
                        </span>
                      ) : (
                        <div className="d-flex flex-column gap-1">
                          {regularMilestones.map((ms) => (
                            <div
                              key={ms._id || ms.bonusConfigId}
                              className="d-flex align-items-center gap-1 flex-wrap"
                              style={{ fontSize: "11px" }}
                            >
                              <Badge
                                color={BONUS_STATUS_COLORS[ms.status] || "secondary"}
                                className="badge-sm badge-dim"
                              >
                                ₦{Number(ms.bonusAmount ?? 0).toLocaleString()} ({ms.status})
                              </Badge>
                              {ms.flagReason && (
                                <span className="text-danger" style={{ fontSize: "10px" }}>
                                  {ms.flagReason}
                                </span>
                              )}
                              {ms.rejectionReason && ms.status === "rejected" && (
                                <span className="text-soft" style={{ fontSize: "10px" }}>
                                  ({ms.rejectionReason})
                                </span>
                              )}
                              {hasUpdatePermission && ms.status !== "paid" && (
                                <>
                                  {ms.status !== "approved" && (
                                    <button
                                      type="button"
                                      disabled={isReviewingRegular}
                                      className="btn btn-xs btn-outline-success py-0 px-1"
                                      onClick={() =>
                                        handleReviewRegular(item._id, ms.bonusConfigId, "approve")
                                      }
                                    >
                                      Approve
                                    </button>
                                  )}
                                  {ms.status !== "rejected" && (
                                    <button
                                      type="button"
                                      disabled={isReviewingRegular}
                                      className="btn btn-xs btn-outline-danger py-0 px-1"
                                      onClick={() =>
                                        handleReviewRegular(item._id, ms.bonusConfigId, "reject")
                                      }
                                    >
                                      Reject
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </DataTableRow>

                    <DataTableRow size="sm">
                      {referred?.appVersion ? (
                        <Badge className="badge-sm badge-dim" color="info">
                          v{referred.appVersion}
                        </Badge>
                      ) : (
                        <span className="text-muted" style={{ fontSize: "12px" }}>
                          No Version
                        </span>
                      )}
                    </DataTableRow>

                    <DataTableRow size="md">
                      <span className={`dot bg-${statusColor(referred?.status)} d-sm-none`}></span>
                      <Badge
                        className="badge-sm badge-dot has-bg d-none d-sm-inline-flex"
                        color={statusColor(referred?.status)}
                      >
                        <span className="ccap">{referred?.status ?? "—"}</span>
                      </Badge>
                    </DataTableRow>
                  </DataTableItem>
                );
              })}
            </DataTableBody>
          ) : (
            <div className="text-center" style={{ paddingBlock: "1rem" }}>
              <span className="text-silent">No referrals.</span>
            </div>
          )}
        </DataTable>
      </Block>

      {/* ── Closed-Week Batch Review & Release Preview Modal ── */}
      <Modal
        isOpen={releaseModalOpen}
        toggle={() => !isReleasing && setReleaseModalOpen(false)}
        size="xl"
        className="modal-dialog-centered"
      >
        <ModalHeader toggle={() => !isReleasing && setReleaseModalOpen(false)}>
          Review &amp; Release Closed-Week Batch
        </ModalHeader>
        <ModalBody>
          {isPreviewLoading ? (
            <LoadingSpinner />
          ) : !previewData ? (
            <div className="text-danger">Unable to load release preview.</div>
          ) : (
            <>
              {reconfirmWarning && (
                <div className="alert alert-warning mb-3" style={{ fontSize: "13px" }}>
                  <strong>Re-confirmation Required:</strong> {reconfirmWarning}
                </div>
              )}
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                <div style={{ fontSize: "13px" }}>
                  <strong>Batch Window:</strong> {previewData.weekLabel}{" "}
                  <span className="text-soft">
                    (Cutoff: {new Date(previewData.cutoffDate).toLocaleString()} — Saturday 00:00 WAT)
                  </span>
                </div>
                {previewData.hasPendingRulesToPromote && (
                  <Badge color="warning" className="badge-dim">
                    Pending rules will be promoted to active upon release
                  </Badge>
                )}
              </div>

              <div className="row g-2 mb-3">
                <div className="col-6 col-md-3">
                  <div className="p-2 border rounded bg-light">
                    <div className="text-soft" style={{ fontSize: "11px" }}>
                      Original Earned
                    </div>
                    <div className="fw-bold">
                      {formatter("NGN").format(previewData.totals?.originalTotal ?? 0)}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2 border rounded bg-light">
                    <div className="text-soft" style={{ fontSize: "11px" }}>
                      Rechecked Release Total
                    </div>
                    <div className="fw-bold text-success">
                      {formatter("NGN").format(previewData.totals?.recheckedTotal ?? 0)}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2 border rounded bg-light">
                    <div className="text-soft" style={{ fontSize: "11px" }}>
                      Difference
                    </div>
                    <div
                      className={`fw-bold ${(previewData.totals?.difference ?? 0) < 0 ? "text-danger" : "text-muted"}`}
                    >
                      {formatter("NGN").format(previewData.totals?.difference ?? 0)}
                    </div>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2 border rounded bg-light">
                    <div className="text-soft" style={{ fontSize: "11px" }}>
                      Held (Flagged)
                    </div>
                    <div className="fw-bold text-warning">
                      {previewData.totals?.heldFlaggedCount ?? 0} (
                      {formatter("NGN").format(previewData.totals?.heldFlaggedAmount ?? 0)})
                    </div>
                  </div>
                </div>
              </div>

              {previewData.entries?.length === 0 ? (
                <div className="alert alert-info mb-0">
                  No closed-week unreleased entries found.
                  {previewData.hasPendingRulesToPromote &&
                    " Confirming release will promote the queued pending rules for next week."}
                </div>
              ) : (
                <div className="table-responsive" style={{ maxHeight: "420px", overflowY: "auto" }}>
                  <table className="table table-sm table-bordered mb-0" style={{ fontSize: "12px" }}>
                    <thead className="table-light">
                      <tr>
                        <th>Referred User</th>
                        <th>Rule</th>
                        <th>Original</th>
                        <th>Rechecked</th>
                        <th>Diff</th>
                        <th>Outcome / Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.entries.map((row) => {
                        const badge = OUTCOME_BADGE[row.outcome] || {
                          color: "secondary",
                          label: row.outcome,
                        };
                        return (
                          <tr key={`${row.referralId}-${row.ruleType}`}>
                            <td>
                              <div className="fw-semibold">{row.referredName}</div>
                              <div className="text-soft" style={{ fontSize: "11px" }}>
                                {row.referredEmail}
                              </div>
                            </td>
                            <td>{RULE_LABELS[row.ruleType] || row.ruleType}</td>
                            <td>{formatter("NGN").format(row.originalAmount)}</td>
                            <td className="fw-bold">
                              {formatter("NGN").format(row.recheckedAmount)}
                            </td>
                            <td className={row.difference < 0 ? "text-danger" : ""}>
                              {formatter("NGN").format(row.difference)}
                            </td>
                            <td>
                              <Badge color={badge.color} className="badge-sm badge-dim me-1">
                                {badge.label}
                              </Badge>
                              {row.reason && (
                                <div className="text-soft mt-1" style={{ fontSize: "11px" }}>
                                  {row.reason}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            color="light"
            disabled={isReleasing}
            onClick={() => setReleaseModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            color="primary"
            disabled={
              isPreviewLoading ||
              isReleasing ||
              !previewData ||
              ((previewData.totals?.passingCount ?? 0) === 0 &&
                (previewData.totals?.failingCount ?? 0) === 0 &&
                !previewData.hasPendingRulesToPromote)
            }
            onClick={handleConfirmRelease}
          >
            {isReleasing ? "Releasing..." : "Confirm & Release to Main Balance"}
          </Button>
        </ModalFooter>
      </Modal>
    </React.Fragment>
  );
};

export default ReferralUserList;
