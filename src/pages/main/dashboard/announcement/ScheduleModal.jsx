import React, { useEffect, useState } from "react";
import { Badge, Form, Modal, ModalBody } from "reactstrap";
import toast from "react-hot-toast";
import { Button, Col, Icon, RASelect, Row } from "../../../../components/Component";
import BACKEND_URLS from "../../../../api/urls";
import { instance } from "../../../../api/httpConfig";
import {
  useCreateAnnouncementSchedule,
  useUpdateAnnouncementSchedule,
} from "../../../../api/announcement";

const WEEKDAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const TARGET_OPTIONS = [
  { value: "all", label: "All Users" },
  { value: "verified", label: "Verified (BVN)" },
  { value: "phone-verified", label: "Phone Verified" },
  { value: "email-verified", label: "Email Verified" },
  { value: "profile-completed", label: "Profile Completed" },
  { value: "specific", label: "Specific Users" },
];

const CHANNEL_OPTIONS = [
  { value: "push", label: "Push Notification" },
  { value: "in_app", label: "In-App" },
  { value: "email", label: "Email (Standalone)" },
  { value: "sms", label: "SMS (<=160 chars)" },
];

const EXPIRY_OPTIONS = [
  { value: "", label: "Never expire" },
  { value: "1", label: "Stay for 1 Day (24 Hours)" },
  { value: "2", label: "Stay for 2 Days (48 Hours)" },
  { value: "7", label: "Stay for 7 Days (1 Week)" },
  { value: "30", label: "Stay for 30 Days (1 Month)" },
];

const toDateTimeLocalValue = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

const createEmptyMessage = () => ({ title: "", body: "", type: "announcement" });

const buildInitialState = (schedule) => {
  const usersList = Array.isArray(schedule?.users)
    ? schedule.users.map((u) =>
        typeof u === "object"
          ? {
              id: u._id || u.id,
              value: u._id || u.id,
              label: `${u.firstname || u.firstName || ""} ${u.lastname || u.lastName || ""} - ${u.email || ""}`.trim(),
            }
          : { id: u, value: u, label: u },
      )
    : [];

  return {
    name: schedule?.name || "",
    frequency: schedule?.frequency || "daily",
    timeOfDay: schedule?.timeOfDay || "08:00",
    timezone: schedule?.timezone || "Africa/Lagos",
    daysOfWeek: Array.isArray(schedule?.daysOfWeek) ? schedule.daysOfWeek : [1, 3, 5],
    dayOfMonth: schedule?.dayOfMonth || 1,
    rotationMode: schedule?.rotationMode || "sequential",
    currentIndex: typeof schedule?.currentIndex === "number" ? schedule.currentIndex : 0,
    messages:
      Array.isArray(schedule?.messages) && schedule.messages.length > 0
        ? schedule.messages.map((m) => ({
            title: m.title || "",
            body: m.body || "",
            type: m.type || "announcement",
          }))
        : [createEmptyMessage()],
    target: schedule?.target || "all",
    users: usersList,
    channels:
      Array.isArray(schedule?.channels) && schedule.channels.length > 0
        ? schedule.channels
        : ["push", "in_app"],
    isPersonalised: Boolean(schedule?.isPersonalised),
    expiryDays: schedule?.expiryDays ? String(schedule.expiryDays) : "",
    pausedUntil: toDateTimeLocalValue(schedule?.pausedUntil),
    skipDates: Array.isArray(schedule?.skipDates) ? [...schedule.skipDates] : [],
    isActive: schedule?.isActive !== undefined ? schedule.isActive : true,
  };
};

const ScheduleModal = ({ modal, closeModal, schedule = null, isEdit = false }) => {
  const { mutateAsync: createSchedule, isLoading: isCreating } = useCreateAnnouncementSchedule();
  const { mutateAsync: updateSchedule, isLoading: isUpdating } = useUpdateAnnouncementSchedule(
    schedule?._id,
  );

  const [form, setForm] = useState(() => buildInitialState(schedule));
  const [newSkipDate, setNewSkipDate] = useState("");

  useEffect(() => {
    if (modal) {
      setForm(buildInitialState(schedule));
      setNewSkipDate("");
    }
  }, [modal, schedule]);

  const loadUserOptions = async (search) => {
    try {
      const searchTerm = search ? `&search=${encodeURIComponent(search)}` : "";
      const res = await instance.get(
        `${BACKEND_URLS.users}?page=1&per_page=10${searchTerm}`,
      );
      const list = res?.data?.data;

      return Array.isArray(list)
        ? list.map((item) => ({
            id: item?._id || item?.id,
            value: item?._id || item?.id,
            label: `${item?.firstname || item?.firstName || ""} ${item?.lastname || item?.lastName || ""} - ${item?.email || ""}`,
          }))
        : [];
    } catch {
      return [];
    }
  };

  const toggleChannel = (channel) => {
    setForm((prev) => {
      const exists = prev.channels.includes(channel);
      if (exists) {
        return { ...prev, channels: prev.channels.filter((c) => c !== channel) };
      }
      if (channel === "email") {
        return { ...prev, channels: ["email"] };
      }
      return {
        ...prev,
        channels: [...prev.channels.filter((c) => c !== "email"), channel],
      };
    });
  };

  const toggleWeekday = (day) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);
      return {
        ...prev,
        daysOfWeek: exists
          ? prev.daysOfWeek.filter((d) => d !== day)
          : [...prev.daysOfWeek, day].sort((a, b) => a - b),
      };
    });
  };

  const updateMessage = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      messages: prev.messages.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    }));
  };

  const moveMessage = (index, direction) => {
    setForm((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.messages.length) return prev;
      const copy = [...prev.messages];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return { ...prev, messages: copy };
    });
  };

  const removeMessage = (index) => {
    if (form.messages.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      messages: prev.messages.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Schedule name is required");
      return;
    }

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.timeOfDay)) {
      toast.error("Please select a valid time of day");
      return;
    }

    if (form.frequency === "weekly" && form.daysOfWeek.length === 0) {
      toast.error("Select at least one day of the week");
      return;
    }

    if (form.frequency === "monthly" && (Number(form.dayOfMonth) < 1 || Number(form.dayOfMonth) > 31)) {
      toast.error("Day of month must be between 1 and 31");
      return;
    }

    if (form.channels.length === 0) {
      toast.error("Select at least one delivery channel");
      return;
    }

    if (form.target === "specific" && form.users.length === 0) {
      toast.error("Select at least one specific user");
      return;
    }

    for (let i = 0; i < form.messages.length; i++) {
      const m = form.messages[i];
      if (!m.title.trim() || !m.body.trim()) {
        toast.error(`Message #${i + 1} requires both a title and body`);
        return;
      }
      if (form.channels.includes("sms") && m.body.trim().length > 160) {
        toast.error(`Message #${i + 1} exceeds 160 characters (required for SMS)`);
        return;
      }
    }

    const payload = {
      name: form.name.trim(),
      isActive: form.isActive,
      frequency: form.frequency,
      timeOfDay: form.timeOfDay,
      timezone: form.timezone || "Africa/Lagos",
      daysOfWeek: form.frequency === "weekly" ? form.daysOfWeek : [],
      dayOfMonth: form.frequency === "monthly" ? Number(form.dayOfMonth) : null,
      rotationMode: form.rotationMode,
      ...(isEdit ? { currentIndex: Number(form.currentIndex) || 0 } : {}),
      messages: form.messages.map((m) => ({
        title: m.title.trim(),
        body: m.body.trim(),
        type: m.type || "announcement",
      })),
      target: form.target,
      users:
        form.target === "specific"
          ? form.users.map((u) => u.id || u.value)
          : [],
      channels: form.channels,
      isPersonalised: form.isPersonalised,
      expiryDays:
        form.channels.includes("in_app") && form.expiryDays
          ? Number(form.expiryDays)
          : null,
      pausedUntil: form.pausedUntil ? new Date(form.pausedUntil).toISOString() : null,
      skipDates: form.skipDates,
    };

    try {
      if (isEdit) {
        await updateSchedule(payload);
      } else {
        await createSchedule(payload);
      }
      closeModal();
    } catch {
      // Handled by toast.promise
    }
  };

  const isBusy = isCreating || isUpdating;
  const hasSms = form.channels.includes("sms");
  const hasInApp = form.channels.includes("in_app");

  return (
    <Modal isOpen={modal} toggle={closeModal} className="modal-dialog-centered" size="xl">
      <ModalBody>
        <a
          href="#cancel"
          onClick={(ev) => {
            ev.preventDefault();
            closeModal();
          }}
          className="close"
        >
          <Icon name="cross-sm" />
        </a>

        <div className="p-2">
          <h5 className="title mb-1">
            {isEdit ? "Edit Automated Announcement Schedule" : "Create Automated Announcement Schedule"}
          </h5>
          <p className="text-muted small mb-4">
            Set a recurring time and a pool of messages to rotate through automatically (Africa/Lagos WAT).
          </p>

          <Form noValidate onSubmit={handleSubmit}>
            <Row className="gy-3">
              <Col md="6">
                <div className="form-group">
                  <label className="form-label">
                    Schedule Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Morning Bill Reminder Loop or New Month Greeting"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
              </Col>

              <Col md="3">
                <div className="form-group">
                  <label className="form-label">Frequency</label>
                  <select
                    className="form-select"
                    value={form.frequency}
                    onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
                  >
                    <option value="daily">Every Day (Daily)</option>
                    <option value="weekly">Selected Days (Weekly)</option>
                    <option value="monthly">Day of Month (Monthly)</option>
                  </select>
                </div>
              </Col>

              <Col md="3">
                <div className="form-group">
                  <label className="form-label">Time (WAT / Lagos)</label>
                  <input
                    type="time"
                    className="form-control"
                    value={form.timeOfDay}
                    onChange={(e) => setForm((p) => ({ ...p, timeOfDay: e.target.value }))}
                  />
                </div>
              </Col>

              {form.frequency === "weekly" && (
                <Col md="12">
                  <label className="form-label">Days of Week</label>
                  <div className="d-flex flex-wrap gap-2">
                    {WEEKDAYS.map((d) => {
                      const active = form.daysOfWeek.includes(d.value);
                      return (
                        <Button
                          key={d.value}
                          type="button"
                          size="sm"
                          color={active ? "primary" : "light"}
                          onClick={() => toggleWeekday(d.value)}
                        >
                          {d.label}
                        </Button>
                      );
                    })}
                  </div>
                </Col>
              )}

              {form.frequency === "monthly" && (
                <Col md="4">
                  <div className="form-group">
                    <label className="form-label">Day of Month (1–31)</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      className="form-control"
                      value={form.dayOfMonth}
                      onChange={(e) => setForm((p) => ({ ...p, dayOfMonth: e.target.value }))}
                    />
                    <small className="text-muted">
                      Use 1 for the 1st of every month. 29–31 clamps safely on shorter months.
                    </small>
                  </div>
                </Col>
              )}

              <Col md="4">
                <div className="form-group">
                  <label className="form-label">Message Rotation</label>
                  <select
                    className="form-select"
                    value={form.rotationMode}
                    onChange={(e) => setForm((p) => ({ ...p, rotationMode: e.target.value }))}
                  >
                    <option value="sequential">Sequential Loop (1 → 2 → 3 → 1)</option>
                    <option value="random">Random (No immediate repeat)</option>
                  </select>
                </div>
              </Col>

              <Col md="4">
                <div className="form-group">
                  <label className="form-label">Target Audience</label>
                  <select
                    className="form-select"
                    value={form.target}
                    onChange={(e) => setForm((p) => ({ ...p, target: e.target.value }))}
                  >
                    {TARGET_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </Col>

              {form.target === "specific" && (
                <Col md="12">
                  <div className="form-group">
                    <label className="form-label">Select Users</label>
                    <RASelect
                      isMulti
                      loadOptions={loadUserOptions}
                      value={form.users}
                      onChange={(selected) => setForm((p) => ({ ...p, users: selected || [] }))}
                      placeholder="Search users by name or email..."
                    />
                  </div>
                </Col>
              )}

              <Col md="8">
                <label className="form-label">Delivery Channels</label>
                <div className="d-flex flex-wrap gap-2">
                  {CHANNEL_OPTIONS.map((ch) => {
                    const checked = form.channels.includes(ch.value);
                    return (
                      <label
                        key={ch.value}
                        className={`border rounded px-3 py-2 d-flex align-items-center gap-2 ${
                          checked ? "border-primary bg-light text-primary fw-medium" : ""
                        }`}
                        style={{ cursor: "pointer" }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChannel(ch.value)}
                        />
                        <span>{ch.label}</span>
                      </label>
                    );
                  })}
                </div>
                <small className="text-muted">
                  Email cannot be combined with Push / In-App / SMS.
                </small>
              </Col>

              {hasInApp && (
                <Col md="4">
                  <div className="form-group">
                    <label className="form-label">In-App Auto-Expiry</label>
                    <select
                      className="form-select"
                      value={form.expiryDays}
                      onChange={(e) => setForm((p) => ({ ...p, expiryDays: e.target.value }))}
                    >
                      {EXPIRY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </Col>
              )}

              <Col md="6" className="d-flex align-items-center gap-4 pt-2">
                <div className="custom-control custom-switch">
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="sched-personalised"
                    checked={form.isPersonalised}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isPersonalised: e.target.checked }))
                    }
                  />
                  <label className="custom-control-label" htmlFor="sched-personalised">
                    Personalise greeting (prepends &ldquo;Hi FirstName, &rdquo;)
                  </label>
                </div>

                <div className="custom-control custom-switch">
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="sched-active"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  />
                  <label className="custom-control-label" htmlFor="sched-active">
                    Schedule Active
                  </label>
                </div>
              </Col>

              <Col md="6">
                <div className="form-group">
                  <label className="form-label">Pause Until (Optional)</label>
                  <div className="d-flex gap-2">
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.pausedUntil}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, pausedUntil: e.target.value }))
                      }
                    />
                    {form.pausedUntil && (
                      <Button
                        type="button"
                        size="sm"
                        color="light"
                        onClick={() => setForm((p) => ({ ...p, pausedUntil: "" }))}
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                  <small className="text-muted">
                    Temporarily holds dispatches until this date/time while staying Active.
                  </small>
                </div>
              </Col>

              <Col md="6">
                <div className="form-group">
                  <label className="form-label">Skip Specific Dates (Blackout Dates)</label>
                  <div className="d-flex gap-2 mb-2">
                    <input
                      type="date"
                      className="form-control"
                      value={newSkipDate}
                      onChange={(e) => setNewSkipDate(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      color="primary"
                      outline
                      onClick={() => {
                        if (!newSkipDate) return;
                        setForm((p) => ({
                          ...p,
                          skipDates: p.skipDates.includes(newSkipDate)
                            ? p.skipDates
                            : [...p.skipDates, newSkipDate].sort(),
                        }));
                        setNewSkipDate("");
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  {form.skipDates.length > 0 && (
                    <div className="d-flex flex-wrap gap-1">
                      {form.skipDates.map((d) => (
                        <Badge
                          key={d}
                          color="light"
                          className="text-dark border d-inline-flex align-items-center gap-1"
                        >
                          <span>{d}</span>
                          <a
                            href="#remove-skip"
                            className="text-danger ms-1"
                            onClick={(ev) => {
                              ev.preventDefault();
                              setForm((p) => ({
                                ...p,
                                skipDates: p.skipDates.filter((x) => x !== d),
                              }));
                            }}
                          >
                            &times;
                          </a>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </Col>

              {isEdit && form.rotationMode === "sequential" && form.messages.length > 1 && (
                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">Next Message in Rotation</label>
                    <select
                      className="form-select"
                      value={form.currentIndex % form.messages.length}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, currentIndex: Number(e.target.value) }))
                      }
                    >
                      {form.messages.map((m, idx) => (
                        <option key={idx} value={idx}>
                          Message #{idx + 1}: {m.title || "(Untitled)"}
                        </option>
                      ))}
                    </select>
                  </div>
                </Col>
              )}

              {/* MESSAGE POOL */}
              <Col md="12" className="mt-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div>
                    <label className="form-label mb-0">
                      Message Pool ({form.messages.length}){" "}
                      <span className="text-danger">*</span>
                    </label>
                    <small className="text-muted d-block">
                      Add multiple messages to rotate through on each scheduled run (e.g., A today, B tomorrow, C next).
                    </small>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    color="primary"
                    outline
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        messages: [...p.messages, createEmptyMessage()],
                      }))
                    }
                  >
                    <Icon name="plus" className="me-1" />
                    Add Message
                  </Button>
                </div>

                <div className="d-flex flex-column gap-3">
                  {form.messages.map((msg, idx) => {
                    const smsTooLong = hasSms && msg.body.length > 160;
                    return (
                      <div key={idx} className="border rounded p-3 bg-light">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <Badge color="primary" pill>
                            Message #{idx + 1}
                          </Badge>
                          <div className="d-flex align-items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              color="light"
                              disabled={idx === 0}
                              onClick={() => moveMessage(idx, -1)}
                              title="Move up"
                            >
                              <Icon name="arrow-up" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              color="light"
                              disabled={idx === form.messages.length - 1}
                              onClick={() => moveMessage(idx, 1)}
                              title="Move down"
                            >
                              <Icon name="arrow-down" />
                            </Button>
                            {form.messages.length > 1 && (
                              <Button
                                type="button"
                                size="sm"
                                color="danger"
                                outline
                                onClick={() => removeMessage(idx)}
                                title="Remove message"
                              >
                                <Icon name="trash" />
                              </Button>
                            )}
                          </div>
                        </div>

                        <Row className="gy-2">
                          <Col md="12">
                            <input
                              type="text"
                              className="form-control"
                              placeholder={`Title for Message #${idx + 1} (e.g. Good morning!)`}
                              value={msg.title}
                              onChange={(e) => updateMessage(idx, "title", e.target.value)}
                            />
                          </Col>
                          <Col md="12">
                            <textarea
                              rows={2}
                              className={`form-control ${smsTooLong ? "is-invalid" : ""}`}
                              placeholder="Message body..."
                              value={msg.body}
                              onChange={(e) => updateMessage(idx, "body", e.target.value)}
                            />
                            {hasSms && (
                              <small className={smsTooLong ? "text-danger" : "text-muted"}>
                                {msg.body.length}/160 characters (SMS limit)
                              </small>
                            )}
                          </Col>
                        </Row>
                      </div>
                    );
                  })}
                </div>
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <Button type="button" color="light" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" color="primary" disabled={isBusy}>
                {isBusy
                  ? "Saving..."
                  : isEdit
                  ? "Save Schedule"
                  : "Create Schedule"}
              </Button>
            </div>
          </Form>
        </div>
      </ModalBody>
    </Modal>
  );
};

export default ScheduleModal;
