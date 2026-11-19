import React, { useState, useEffect } from "react";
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
  Progress,
  Badge,
  Nav,
  NavItem,
  NavLink,
} from "reactstrap";
import classnames from "classnames";
import { Icon } from "../../../../components/Component";
import {
  usePreviewRecalculation,
  useExecuteRecalculation,
  useCancelRecalculation,
} from "../../../../api/leaderboard";

const RecalculateModal = ({ isOpen, toggle, season, onRecalcStarted }) => {
  const [confirmationInput, setConfirmationInput] = useState("");
  const [selectedPreviewLeague, setSelectedPreviewLeague] = useState("");
  const REQUIRED_TEXT = "RECALCULATE";
  const isMatch = confirmationInput.trim() === REQUIRED_TEXT;

  const {
    mutate: previewRecalc,
    data: previewData,
    isLoading: isPreviewLoading,
    reset: resetPreview,
  } = usePreviewRecalculation();

  const { mutate: executeRecalc, isLoading: isExecuting } = useExecuteRecalculation();
  const { mutate: cancelRecalc, isLoading: isCancelling } = useCancelRecalculation();

  const seasonId = season?.seasonId;
  const isRecalculating = season?.recalcStatus === "in_progress";
  const recalcProgress = season?.recalcProgress || {};

  useEffect(() => {
    if (isOpen && seasonId && !isRecalculating) {
      previewRecalc(seasonId);
    }
  }, [isOpen, seasonId, isRecalculating]);

  useEffect(() => {
    if (previewData?.topTenPreview && previewData.topTenPreview.length > 0) {
      setSelectedPreviewLeague(previewData.topTenPreview[0].leagueKey);
    }
  }, [previewData]);

  const handleClose = () => {
    setConfirmationInput("");
    resetPreview();
    toggle();
  };

  const handleConfirm = () => {
    if (isMatch && seasonId) {
      executeRecalc(seasonId, {
        onSuccess: () => {
          setConfirmationInput("");
          if (onRecalcStarted) onRecalcStarted();
        },
      });
    }
  };

  const handleCancelRebuild = () => {
    if (seasonId) {
      cancelRecalc(seasonId);
    }
  };

  return (
    <Modal isOpen={isOpen} toggle={handleClose} size="xl" centered className="modal-dialog-centered">
      <ModalHeader toggle={handleClose} className={isRecalculating ? "bg-info-dim" : "bg-danger-dim"}>
        <span className="d-flex align-items-center gap-2">
          <Icon
            name={isRecalculating ? "loader" : "alert-triangle"}
            className={`fs-18px ${isRecalculating ? "text-info" : "text-danger"}`}
          />
          <span className="fw-bold">
            {isRecalculating
              ? `Recalculation in Progress: ${season?.title || seasonId}`
              : `Recalculate Season: ${season?.title || seasonId}`}
          </span>
        </span>
      </ModalHeader>
      <ModalBody>
        {isRecalculating ? (
          <div>
            <Alert color="info" className="d-flex align-items-center gap-2 mb-3">
              <Spinner size="sm" color="info" />
              <div>
                <strong>Background recalculation is currently executing...</strong>
                <div className="fs-12px text-muted mt-1">
                  Transactions are being processed in batches with sleep pacing to protect primary database throughput.
                </div>
              </div>
            </Alert>

            <div className="border rounded p-3 bg-light mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold fs-13px">
                  Current Pass: Pass {recalcProgress.currentPass || 1} of 2 (
                  {recalcProgress.currentPass === 2 ? "Live Catch-up" : "Historical Transactions"})
                </span>
                <Badge color="primary">Active Build</Badge>
              </div>
              <Progress
                animated
                color="primary"
                value={recalcProgress.scannedCount > 0 ? 65 : 20}
                className="mb-3"
              />
              <div className="row text-center">
                <div className="col-6">
                  <div className="fs-18px fw-bold text-dark">
                    {(recalcProgress.scannedCount || 0).toLocaleString()}
                  </div>
                  <div className="fs-11px text-muted">Transactions Scanned</div>
                </div>
                <div className="col-6">
                  <div className="fs-18px fw-bold text-success">
                    {(recalcProgress.scoredCount || 0).toLocaleString()}
                  </div>
                  <div className="fs-11px text-muted">Points Scored</div>
                </div>
              </div>
            </div>

            <div className="text-center pt-2">
              <Button
                color="danger"
                outline
                size="sm"
                onClick={handleCancelRebuild}
                disabled={isCancelling}
              >
                {isCancelling ? <Spinner size="sm" /> : <Icon name="cross-circle" className="me-1" />}
                Cancel rebuild
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Alert color="warning" className="d-flex align-items-start gap-2 mb-3">
              <Icon name="alert-circle" className="fs-18px mt-1 flex-shrink-0" />
              <div>
                <strong>Authoritative Dry-Run Preview</strong>
                <p className="mb-0 fs-12px mt-1">
                  Recalculation executes a 2-pass rebuild from the primary Transaction collection up to now.
                  Live points recording continues uninterrupted during Pass 1 and is reconciled in Pass 2.
                </p>
              </div>
            </Alert>

            {isPreviewLoading ? (
              <div className="text-center py-4">
                <Spinner color="primary" />
                <div className="fs-12px text-muted mt-2">Computing dry-run transaction statistics...</div>
              </div>
            ) : previewData ? (
              <div className="mb-3">
                <div className="row g-2 mb-3">
                  <div className="col-md-3">
                    <div className="border rounded p-2 text-center bg-light">
                      <div className="fs-18px fw-bold text-primary">
                        {(previewData.rowsScanned ?? previewData.totalTransactionsInWindow ?? 0).toLocaleString()}
                      </div>
                      <div className="fs-11px text-muted">Window Transactions</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="border rounded p-2 text-center bg-light">
                      <div className="fs-18px fw-bold text-success">
                        {(previewData.totalEligibleTransactions ?? previewData.eligibleToScoreCount ?? 0).toLocaleString()}
                      </div>
                      <div className="fs-11px text-muted">Eligible To Score</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="border rounded p-2 text-center bg-light">
                      <div className="fs-18px fw-bold text-info">
                        {(previewData.totalUniqueUsers ?? 0).toLocaleString()}
                      </div>
                      <div className="fs-11px text-muted">Unique Users</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="border rounded p-2 text-center bg-light">
                      <div className="fs-18px fw-bold text-dark">
                        {previewData.pointsDelta !== undefined
                          ? (previewData.pointsDelta >= 0 ? `+${previewData.pointsDelta.toLocaleString()}` : previewData.pointsDelta.toLocaleString())
                          : (previewData.durationMs ? `${Math.ceil(previewData.durationMs / 1000)}s` : "< 10s")}
                      </div>
                      <div className="fs-11px text-muted">
                        {previewData.pointsDelta !== undefined ? "Points Delta" : "Est. Runtime"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Authoritative Per-Type Breakdown Table */}
                {previewData.typesSummary && Object.keys(previewData.typesSummary).length > 0 && (
                  <div className="border rounded p-3 mb-3 bg-white">
                    <div className="fw-bold fs-13px mb-2 text-dark">
                      Authoritative Types Audit (Scanned, Scored & Skipped Breakdown):
                    </div>
                    <div className="table-responsive" style={{ maxHeight: "200px" }}>
                      <Table className="table-bordered table-condensed fs-12px mb-0 text-center">
                        <thead className="table-light">
                          <tr>
                            <th className="text-start">Utility Type</th>
                            <th>Scanned</th>
                            <th>Scored</th>
                            <th>Not Whitelisted</th>
                            <th>Not Debit</th>
                            <th>Not Success</th>
                            <th>Below Min (₦)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(previewData.typesSummary).map(([typeName, tAudit]) => (
                            <tr key={typeName}>
                              <td className="fw-bold text-start text-capitalize">{typeName.replace(/_/g, " ")}</td>
                              <td>{(tAudit.scanned || 0).toLocaleString()}</td>
                              <td className="text-success fw-bold">{(tAudit.scored || 0).toLocaleString()}</td>
                              <td className={tAudit.skippedNotWhitelisted > 0 ? "text-danger" : "text-muted"}>
                                {(tAudit.skippedNotWhitelisted || 0).toLocaleString()}
                              </td>
                              <td className={tAudit.skippedNotDebit > 0 ? "text-danger" : "text-muted"}>
                                {(tAudit.skippedNotDebit || 0).toLocaleString()}
                              </td>
                              <td className={tAudit.skippedNotSuccess > 0 ? "text-danger" : "text-muted"}>
                                {(tAudit.skippedNotSuccess || 0).toLocaleString()}
                              </td>
                              <td className={tAudit.skippedBelowMinAmount > 0 ? "text-warning" : "text-muted"}>
                                {(tAudit.skippedBelowMinAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </div>
                )}

                {/* Before vs After Top 10 Projection by League */}
                {previewData.topTenPreview && previewData.topTenPreview.length > 0 && (
                  <div className="border rounded p-3 mb-3 bg-white">
                    <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                      <div className="fw-bold fs-13px text-dark">
                        Before vs After Top 10 Projection (by League):
                      </div>
                      <Nav pills className="nav-pills-sm">
                        {previewData.topTenPreview.map((item) => (
                          <NavItem key={item.leagueKey}>
                            <NavLink
                              className={classnames(
                                { active: (selectedPreviewLeague || previewData.topTenPreview[0].leagueKey) === item.leagueKey },
                                "py-1 px-2 fs-11px text-capitalize"
                              )}
                              onClick={() => setSelectedPreviewLeague(item.leagueKey)}
                              style={{ cursor: "pointer" }}
                            >
                              {item.leagueKey}
                            </NavLink>
                          </NavItem>
                        ))}
                      </Nav>
                    </div>

                    {(() => {
                      const activeLeagueData =
                        previewData.topTenPreview.find(
                          (item) => item.leagueKey === (selectedPreviewLeague || previewData.topTenPreview[0].leagueKey)
                        ) || previewData.topTenPreview[0];
                      const maxRows = Math.max(
                        activeLeagueData?.before?.length || 0,
                        activeLeagueData?.after?.length || 0
                      );

                      return (
                        <div className="table-responsive" style={{ maxHeight: "250px" }}>
                          <Table className="table-bordered table-condensed fs-11px mb-0 text-center">
                            <thead className="table-light">
                              <tr>
                                <th rowSpan="2" style={{ verticalAlign: "middle", width: "45px" }}>Rank</th>
                                <th colSpan="3" className="border-end bg-light-dim text-muted">Current Live Active</th>
                                <th colSpan="3" className="bg-primary-dim text-primary">Projected Recalculated</th>
                              </tr>
                              <tr>
                                <th>User ID</th>
                                <th>Points</th>
                                <th className="border-end">Volume</th>
                                <th>User ID</th>
                                <th>Points</th>
                                <th>Volume</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Array.from({ length: Math.min(maxRows, 10) }).map((_, rankIdx) => {
                                const beforeRow = activeLeagueData?.before?.[rankIdx];
                                const afterRow = activeLeagueData?.after?.[rankIdx];
                                if (!beforeRow && !afterRow) return null;
                                return (
                                  <tr key={rankIdx}>
                                    <td className="fw-bold">#{rankIdx + 1}</td>
                                    <td className="font-monospace text-muted">{beforeRow ? String(beforeRow.userId).slice(-6) : "-"}</td>
                                    <td className="fw-bold">{beforeRow ? (beforeRow.points || 0).toLocaleString() : "-"}</td>
                                    <td className="border-end text-muted">{beforeRow ? `₦${(beforeRow.volume || 0).toLocaleString()}` : "-"}</td>
                                    <td className="font-monospace text-primary">{afterRow ? String(afterRow.userId).slice(-6) : "-"}</td>
                                    <td className="fw-bold text-success">{afterRow ? (afterRow.points || 0).toLocaleString() : "-"}</td>
                                    <td className="text-dark">{afterRow ? `₦${(afterRow.volume || 0).toLocaleString()}` : "-"}</td>
                                  </tr>
                                );
                              })}
                              {maxRows === 0 && (
                                <tr>
                                  <td colSpan="7" className="text-muted py-3">No participants in this league yet.</td>
                                </tr>
                              )}
                            </tbody>
                          </Table>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            ) : (
              <div className="fs-12px text-muted mb-3">Preview data unavailable.</div>
            )}

            <div className="border-top pt-3">
              <p className="fs-13px text-muted mb-2">
                To confirm this operation, type <code>{REQUIRED_TEXT}</code> in the box below:
              </p>
              <FormGroup>
                <Label className="form-label fs-12px text-muted">Type confirmation text</Label>
                <Input
                  type="text"
                  placeholder={REQUIRED_TEXT}
                  value={confirmationInput}
                  onChange={(e) => setConfirmationInput(e.target.value)}
                  autoFocus
                />
              </FormGroup>
            </div>
          </div>
        )}
      </ModalBody>
      <ModalFooter className="d-flex justify-content-between">
        <Button color="light" size="sm" onClick={handleClose}>
          {isRecalculating ? "Close" : "Cancel"}
        </Button>
        {!isRecalculating && (
          <Button
            color="danger"
            size="sm"
            disabled={!isMatch || isExecuting || isPreviewLoading}
            onClick={handleConfirm}
          >
            {isExecuting ? <Spinner size="sm" /> : <Icon name="play-circle" className="me-1" />}
            Confirm & Start Recalculation
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
};

export default RecalculateModal;
