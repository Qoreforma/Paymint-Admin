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
  Input,
  FormGroup,
  Label,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "reactstrap";
import dayjs from "dayjs";
import { Icon } from "../../../../components/Component";
import { useGetLeaderboardAuditLogs } from "../../../../api/leaderboard";

const targetTypeBadgeMap = {
  global_template: { color: "primary", label: "Template Config" },
  season_config: { color: "info", label: "Season Config" },
  recalculation: { color: "warning", label: "Recalculation" },
  season_lifecycle: { color: "dark", label: "Season Lifecycle" },
};

const AuditLogsTab = () => {
  const [page, setPage] = useState(1);
  const [targetTypeFilter, setTargetTypeFilter] = useState("");
  const [seasonIdFilter, setSeasonIdFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const queryParams = {
    page,
    limit: 20,
    ...(targetTypeFilter ? { targetType: targetTypeFilter } : {}),
    ...(seasonIdFilter ? { seasonId: seasonIdFilter.trim() } : {}),
  };

  const { data: logData, isLoading, error } = useGetLeaderboardAuditLogs(queryParams);

  const logs = logData?.logs || [];
  const pagination = logData?.pagination || { page: 1, pages: 1, total: 0 };

  const formatValue = (val) => {
    if (val === null || val === undefined) return "none";
    if (typeof val === "object") {
      return <pre className="mb-0 fs-11px bg-light p-1 rounded">{JSON.stringify(val, null, 2)}</pre>;
    }
    return String(val);
  };

  return (
    <div className="audit-logs-tab-wrapper">
      {/* Filters Bar */}
      <Card className="card-bordered mb-3">
        <CardBody className="py-2 px-3">
          <Row className="g-2 align-items-center">
            <Col sm="4">
              <FormGroup className="mb-0">
                <Label className="form-label fs-11px text-muted mb-1">Filter by Target Type</Label>
                <Input
                  type="select"
                  bsSize="sm"
                  value={targetTypeFilter}
                  onChange={(e) => {
                    setTargetTypeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Types</option>
                  <option value="global_template">Template Config Changes</option>
                  <option value="season_config">Season Config Changes</option>
                  <option value="recalculation">Recalculation Runs</option>
                  <option value="season_lifecycle">Season Lifecycle (Dates/Status)</option>
                </Input>
              </FormGroup>
            </Col>

            <Col sm="4">
              <FormGroup className="mb-0">
                <Label className="form-label fs-11px text-muted mb-1">Filter by Season ID</Label>
                <Input
                  type="text"
                  bsSize="sm"
                  placeholder="e.g. season-2026-11"
                  value={seasonIdFilter}
                  onChange={(e) => {
                    setSeasonIdFilter(e.target.value);
                    setPage(1);
                  }}
                />
              </FormGroup>
            </Col>

            <Col sm="4" className="d-flex align-items-end justify-content-end">
              <span className="fs-12px text-muted mt-3">
                Total Logs: <strong>{pagination.total || 0}</strong>
              </span>
            </Col>
          </Row>
        </CardBody>
      </Card>

      {/* Logs Table */}
      {isLoading ? (
        <Card className="card-bordered p-4 text-center">
          <Spinner color="primary" />
          <div className="fs-13px text-muted mt-2">Loading audit logs...</div>
        </Card>
      ) : error ? (
        <Alert color="danger" className="d-flex align-items-center gap-2">
          <Icon name="alert-circle" className="fs-18px" />
          <div>Failed to load audit logs: {error?.message || "Unknown error"}</div>
        </Alert>
      ) : logs.length === 0 ? (
        <Card className="card-bordered p-5 text-center">
          <Icon name="file-text" className="fs-36px text-muted mb-2" />
          <h6>No Audit Logs Found</h6>
          <p className="text-muted fs-12px mb-0">
            Audit entries will appear here whenever settings are updated, seasons modified, or recalculations run.
          </p>
        </Card>
      ) : (
        <Card className="card-bordered">
          <div className="table-responsive">
            <Table className="table-hover table-condensed fs-12px mb-0">
              <thead className="table-light">
                <tr>
                  <th>Timestamp</th>
                  <th>Admin</th>
                  <th>Target Type</th>
                  <th>Season</th>
                  <th>Summary</th>
                  <th className="text-end">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const badgeInfo = targetTypeBadgeMap[log.targetType] || {
                    color: "secondary",
                    label: log.targetType,
                  };

                  return (
                    <tr key={log._id}>
                      <td className="text-nowrap">
                        <div className="fw-bold">{dayjs(log.createdAt).format("MMM D, YYYY")}</div>
                        <div className="fs-11px text-muted">{dayjs(log.createdAt).format("HH:mm:ss")}</div>
                      </td>
                      <td>
                        <div className="fw-bold text-dark">{log.adminEmail}</div>
                      </td>
                      <td>
                        <Badge color={badgeInfo.color}>{badgeInfo.label}</Badge>
                      </td>
                      <td>
                        {log.seasonId ? (
                          <code>{log.seasonId}</code>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="text-truncate" style={{ maxWidth: "340px" }}>
                          {log.summary}
                        </div>
                        {log.requiresRecalc && (
                          <span className="badge-recalc me-1">Recalc Triggered</span>
                        )}
                        {log.reassignsLeagues && (
                          <span className="badge bg-warning text-dark fs-10px">Leagues Reassigned</span>
                        )}
                      </td>
                      <td className="text-end">
                        <Button
                          color="light"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                          className="p-1 px-2"
                        >
                          <Icon name="eye" className="me-1" />
                          <span>View Diff</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>

          {/* Pagination Footer */}
          {pagination.pages > 1 && (
            <div className="p-2 border-top d-flex justify-content-between align-items-center">
              <Button
                color="light"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &larr; Previous
              </Button>
              <span className="fs-12px text-muted">
                Page {page} of {pagination.pages}
              </span>
              <Button
                color="light"
                size="sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              >
                Next &rarr;
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* DIFF / DETAILS INSPECTOR MODAL */}
      <Modal isOpen={Boolean(selectedLog)} toggle={() => setSelectedLog(null)} size="lg" centered>
        <ModalHeader toggle={() => setSelectedLog(null)}>
          Audit Log Details: {selectedLog?.summary}
        </ModalHeader>
        <ModalBody>
          <div className="row g-2 mb-3 bg-light p-2 rounded fs-12px">
            <div className="col-sm-6">
              <div><strong>Admin:</strong> {selectedLog?.adminEmail}</div>
              <div><strong>Target:</strong> {selectedLog?.targetType}</div>
            </div>
            <div className="col-sm-6">
              <div><strong>Timestamp:</strong> {dayjs(selectedLog?.createdAt).format("YYYY-MM-DD HH:mm:ss")}</div>
              {selectedLog?.seasonId && <div><strong>Season ID:</strong> {selectedLog.seasonId}</div>}
            </div>
          </div>

          {/* Config Changes Diff Table */}
          {selectedLog?.changes && selectedLog.changes.length > 0 ? (
            <div>
              <h6 className="fs-13px fw-bold mb-2">Configuration Changes Diff:</h6>
              <div className="table-responsive">
                <Table className="table-bordered table-condensed fs-11px">
                  <thead className="table-light">
                    <tr>
                      <th>Field</th>
                      <th>Previous Value</th>
                      <th>New Value</th>
                      <th>Flags</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLog.changes.map((ch, idx) => (
                      <tr key={idx}>
                        <td className="fw-bold">{ch.field}</td>
                        <td style={{ maxWidth: "250px", overflowX: "auto" }}>
                          {formatValue(ch.oldValue)}
                        </td>
                        <td style={{ maxWidth: "250px", overflowX: "auto" }}>
                          {formatValue(ch.newValue)}
                        </td>
                        <td>
                          {ch.requiresRecalc && (
                            <span className="badge-recalc d-block mb-1">Recalc</span>
                          )}
                          {ch.reassignsLeagues && (
                            <span className="badge bg-warning text-dark d-block">Reassign Leagues</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          ) : selectedLog?.metadata ? (
            <div>
              <h6 className="fs-13px fw-bold mb-2">Operation Metadata / Summary:</h6>
              <pre className="bg-light p-3 rounded fs-12px mb-0 border">
                {JSON.stringify(selectedLog.metadata, null, 2)}
              </pre>
            </div>
          ) : (
            <div className="text-muted fs-12px">No structured diff recorded for this operation.</div>
          )}

          {selectedLog?.ipAddress && (
            <div className="fs-11px text-muted mt-3">
              Recorded from IP: <code>{selectedLog.ipAddress}</code>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="light" size="sm" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export default AuditLogsTab;
