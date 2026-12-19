import React, { useState } from "react";
import {
  Badge,
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  UncontrolledDropdown,
} from "reactstrap";
import {
  Button,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
} from "../../../../components/Component";
import {
  useDeleteAnnouncementSchedule,
  useGetAnnouncementSchedules,
  useToggleAnnouncementSchedule,
  useTriggerAnnouncementSchedule,
} from "../../../../api/announcement";
import { formatDateWithTime } from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import ScheduleModal from "./ScheduleModal";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const formatRecurrenceLabel = (item) => {
  if (item.frequency === "daily") {
    return `Daily at ${item.timeOfDay} WAT`;
  }
  if (item.frequency === "weekly") {
    const days = (item.daysOfWeek || []).map((d) => DAY_NAMES[d] ?? d).join(", ");
    return `Weekly (${days || "—"}) at ${item.timeOfDay} WAT`;
  }
  return `Monthly (Day ${item.dayOfMonth || 1}) at ${item.timeOfDay} WAT`;
};

const SchedulesTab = ({ hasPermission, createModalOpen, onCloseCreateModal }) => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [frequencyFilter, setFrequencyFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const [editingSchedule, setEditingSchedule] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [triggerTarget, setTriggerTarget] = useState(null);

  const { data, isLoading } = useGetAnnouncementSchedules({
    page,
    limit: 20,
    search,
    frequency: frequencyFilter,
    isActive: activeFilter,
  });

  const { mutate: toggleSchedule } = useToggleAnnouncementSchedule();
  const { mutate: deleteSchedule } = useDeleteAnnouncementSchedule();
  const { mutate: triggerSchedule } = useTriggerAnnouncementSchedule();

  const schedules = data?.data || [];
  const totalItems = data?.pagination?.total || schedules.length;

  return (
    <>
      <Card>
        <div className="card-inner border-bottom">
          <div className="card-title-group flex-wrap gap-2">
            <div className="card-title">
              <h5 className="title">Automated Announcement Schedules</h5>
            </div>

            <div className="card-tools d-flex flex-wrap align-items-center gap-2">
              <input
                type="text"
                className="form-control form-control-sm"
                style={{ width: "200px" }}
                placeholder="Search schedule or title..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className="form-select form-select-sm"
                style={{ width: "auto" }}
                value={frequencyFilter}
                onChange={(e) => {
                  setFrequencyFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Frequencies</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>

              <select
                className="form-select form-select-sm"
                style={{ width: "auto" }}
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All States</option>
                <option value="true">Active</option>
                <option value="false">Paused</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card-inner-group">
          <div className="card-inner p-0">
            {isLoading ? (
              <LoadingSpinner />
            ) : schedules.length > 0 ? (
              <>
                <DataTableBody className="is-compact">
                  <DataTableHead className="tb-tnx-head bg-white fw-bold text-secondary">
                    <DataTableRow>
                      <span className="tb-tnx-head bg-white text-secondary">Schedule</span>
                    </DataTableRow>
                    <DataTableRow size="md">
                      <span className="tb-tnx-head bg-white text-secondary">Message Pool & Next</span>
                    </DataTableRow>
                    <DataTableRow size="md">
                      <span className="tb-tnx-head bg-white text-secondary">Channels & Target</span>
                    </DataTableRow>
                    <DataTableRow size="lg">
                      <span className="tb-tnx-head bg-white text-secondary">Runs & Timing</span>
                    </DataTableRow>
                    <DataTableRow>
                      <span className="tb-tnx-head bg-white text-secondary">Status</span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools">
                      <span className="tb-tnx-head bg-white text-secondary">Actions</span>
                    </DataTableRow>
                  </DataTableHead>

                  {schedules.map((item) => {
                    const count = item.messages?.length || 0;
                    const nextNum = (item.nextMessageIndex ?? 0) + 1;

                    return (
                      <DataTableItem key={item._id} className="text-secondary">
                        <DataTableRow>
                          <div className="fw-semibold text-dark">{item.name}</div>
                          <div className="small text-muted">{formatRecurrenceLabel(item)}</div>
                          <div className="d-flex flex-wrap gap-1 mt-1">
                            <Badge color="light" className="text-dark" pill>
                              {item.rotationMode === "random" ? "Random Pool" : "Sequential Loop"}
                            </Badge>
                            {item.pausedUntil && new Date(item.pausedUntil) > new Date() && (
                              <Badge color="warning" pill>
                                Paused until {formatDateWithTime(item.pausedUntil)}
                              </Badge>
                            )}
                            {Array.isArray(item.skipDates) && item.skipDates.length > 0 && (
                              <Badge color="secondary" pill>
                                {item.skipDates.length} skip date
                                {item.skipDates.length > 1 ? "s" : ""}
                              </Badge>
                            )}
                          </div>
                        </DataTableRow>

                        <DataTableRow size="md">
                          <div className="small">
                            <div>
                              <strong>{count}</strong> {count === 1 ? "message" : "messages"} in pool
                            </div>
                            {item.nextMessagePreview && (
                              <div
                                className="text-primary text-truncate"
                                style={{ maxWidth: "240px" }}
                                title={item.nextMessagePreview.title}
                              >
                                Next (#{nextNum}): {item.nextMessagePreview.title}
                              </div>
                            )}
                          </div>
                        </DataTableRow>

                        <DataTableRow size="md">
                          <div className="d-flex flex-wrap gap-1 mb-1">
                            {(item.channels || []).map((ch) => (
                              <Badge key={ch} color="info" pill className="text-uppercase">
                                {ch.replace("_", " ")}
                              </Badge>
                            ))}
                          </div>
                          <div className="small text-muted text-capitalize">{item.target}</div>
                        </DataTableRow>

                        <DataTableRow size="lg">
                          <div className="small">
                            <div>
                              <strong>Next:</strong>{" "}
                              {item.isActive && item.nextRunAt
                                ? formatDateWithTime(item.nextRunAt)
                                : "Paused"}
                            </div>
                            <div className="text-muted">
                              <strong>Last:</strong>{" "}
                              {item.lastRunAt ? formatDateWithTime(item.lastRunAt) : "Never"} (
                              {item.totalRuns || 0} runs)
                              {item.lastAlertId?.status && (
                                <Badge
                                  color={
                                    item.lastAlertId.status === "sent"
                                      ? "success"
                                      : item.lastAlertId.status === "failed"
                                      ? "danger"
                                      : "info"
                                  }
                                  className="ms-1 text-uppercase"
                                  pill
                                >
                                  {item.lastAlertId.status}
                                </Badge>
                              )}
                            </div>
                            {item.lastError && (
                              <div className="text-danger small text-truncate" style={{ maxWidth: "240px" }}>
                                {item.lastError}
                              </div>
                            )}
                          </div>
                        </DataTableRow>

                        <DataTableRow>
                          <div className="custom-control-sm custom-switch">
                            <input
                              disabled={!hasPermission("alerts.update")}
                              type="checkbox"
                              className="custom-control-input"
                              id={`sched-switch-${item._id}`}
                              checked={Boolean(item.isActive)}
                              onChange={() =>
                                toggleSchedule({ id: item._id, isActive: !item.isActive })
                              }
                            />
                            <label
                              className="custom-control-label"
                              htmlFor={`sched-switch-${item._id}`}
                            >
                              <span className={item.isActive ? "text-success fw-medium" : "text-muted"}>
                                {item.isActive ? "Active" : "Paused"}
                              </span>
                            </label>
                          </div>
                        </DataTableRow>

                        <DataTableRow className="nk-tb-col-tools">
                          <ul className="nk-tb-actions gx-1 my-n1">
                            <li className="me-n1">
                              <UncontrolledDropdown>
                                <DropdownToggle
                                  tag="a"
                                  href="#more"
                                  onClick={(ev) => ev.preventDefault()}
                                  className="dropdown-toggle btn btn-icon btn-trigger"
                                >
                                  <Icon name="more-h" />
                                </DropdownToggle>
                                <DropdownMenu end>
                                  <ul className="link-list-opt no-bdr">
                                    {hasPermission("alerts.update") && (
                                      <>
                                        <li>
                                          <DropdownItem
                                            href="#edit"
                                            onClick={(e) => {
                                              e.preventDefault();
                                              setEditingSchedule(item);
                                            }}
                                          >
                                            <Icon name="edit" />
                                            <span>Edit</span>
                                          </DropdownItem>
                                        </li>
                                        <li>
                                          <DropdownItem
                                            href="#trigger"
                                            onClick={(e) => {
                                              e.preventDefault();
                                              setTriggerTarget(item);
                                            }}
                                          >
                                            <Icon name="send" className="text-primary" />
                                            <span>Send Next Now</span>
                                          </DropdownItem>
                                        </li>
                                      </>
                                    )}
                                    {hasPermission("alerts.delete") && (
                                      <li>
                                        <DropdownItem
                                          href="#delete"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            setDeleteTarget(item);
                                          }}
                                        >
                                          <Icon name="trash" className="text-danger" />
                                          <span className="text-danger">Delete</span>
                                        </DropdownItem>
                                      </li>
                                    )}
                                  </ul>
                                </DropdownMenu>
                              </UncontrolledDropdown>
                            </li>
                          </ul>
                        </DataTableRow>
                      </DataTableItem>
                    );
                  })}
                </DataTableBody>

                <div className="card-inner">
                  <PaginationComponent
                    itemPerPage={20}
                    totalItems={totalItems}
                    paginate={setPage}
                    currentPage={page}
                  />
                </div>
              </>
            ) : (
              <div className="text-center py-5 text-muted">
                No automated schedules configured yet.
              </div>
            )}
          </div>
        </div>
      </Card>

      <ScheduleModal
        modal={createModalOpen}
        closeModal={onCloseCreateModal}
      />

      <ScheduleModal
        modal={Boolean(editingSchedule)}
        closeModal={() => setEditingSchedule(null)}
        schedule={editingSchedule}
        isEdit
      />

      <Modal isOpen={Boolean(triggerTarget)} toggle={() => setTriggerTarget(null)} centered>
        <ModalHeader toggle={() => setTriggerTarget(null)}>Send Next Message Now</ModalHeader>
        <ModalBody>
          <p className="mb-1">
            Dispatch the next message in <strong>{triggerTarget?.name}</strong> immediately?
          </p>
          {triggerTarget?.nextMessagePreview && (
            <div className="border rounded p-2 bg-light small mt-2">
              <div className="fw-semibold">{triggerTarget.nextMessagePreview.title}</div>
              <div className="text-muted">{triggerTarget.nextMessagePreview.body}</div>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="light" onClick={() => setTriggerTarget(null)}>
            Cancel
          </Button>
          <Button
            color="primary"
            onClick={() => {
              if (triggerTarget?._id) triggerSchedule(triggerTarget._id);
              setTriggerTarget(null);
            }}
          >
            Send Now
          </Button>
        </ModalFooter>
      </Modal>

      <Modal isOpen={Boolean(deleteTarget)} toggle={() => setDeleteTarget(null)} centered>
        <ModalHeader toggle={() => setDeleteTarget(null)}>Delete Schedule</ModalHeader>
        <ModalBody>
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? Future automated runs will stop.
        </ModalBody>
        <ModalFooter>
          <Button color="light" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            color="danger"
            onClick={() => {
              if (deleteTarget?._id) {
                deleteSchedule(deleteTarget._id);
                if (schedules.length === 1 && page > 1) {
                  setPage(page - 1);
                }
              }
              setDeleteTarget(null);
            }}
          >
            Delete
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

export default SchedulesTab;
