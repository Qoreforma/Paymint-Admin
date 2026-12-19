import React, { useEffect, useState } from "react";
import { Form, Modal, ModalBody } from "reactstrap";
import toast from "react-hot-toast";
import { Button, Col, Icon, Row } from "../../../../components/Component";
import {
  useGetAnnouncementGuardrails,
  useUpdateAnnouncementGuardrails,
} from "../../../../api/announcement";

const DEFAULT_STATE = {
  enabled: true,
  timezone: "Africa/Lagos",
  maxPushesPerDay: 3,
  minGapMinutes: 180,
  quietHoursStart: "21:30",
  quietHoursEnd: "07:30",
  enforceWindowUniqueness: true,
  suppressRecurringOnSpecialAlertWindow: true,
  suppressRecurringOnSpecialAlertDay: false,
  windows: [
    { key: "morning", label: "Morning", startTime: "08:00", endTime: "11:30" },
    { key: "afternoon", label: "Afternoon", startTime: "12:00", endTime: "16:30" },
    { key: "evening", label: "Evening", startTime: "18:00", endTime: "21:00" },
  ],
};

const GuardrailsModal = ({ modal, closeModal, canEdit = true }) => {
  const { data: guardrails, isLoading } = useGetAnnouncementGuardrails();
  const { mutateAsync: saveGuardrails, isLoading: isSaving } =
    useUpdateAnnouncementGuardrails();
  const [form, setForm] = useState(DEFAULT_STATE);

  useEffect(() => {
    if (modal && guardrails) {
      setForm({
        ...DEFAULT_STATE,
        ...guardrails,
        windows:
          Array.isArray(guardrails.windows) && guardrails.windows.length > 0
            ? guardrails.windows.map((w) => ({ ...w }))
            : DEFAULT_STATE.windows.map((w) => ({ ...w })),
      });
    }
  }, [modal, guardrails]);

  const updateWindow = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      windows: prev.windows.map((w, i) => (i === idx ? { ...w, [field]: value } : w)),
    }));
  };

  const addWindow = () => {
    setForm((prev) => ({
      ...prev,
      windows: [
        ...prev.windows,
        {
          key: `window_${prev.windows.length + 1}`,
          label: `Window ${prev.windows.length + 1}`,
          startTime: "12:00",
          endTime: "14:00",
        },
      ],
    }));
  };

  const removeWindow = (idx) => {
    if (form.windows.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      windows: prev.windows.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;

    for (const w of form.windows) {
      if (!w.label.trim() || !w.startTime || !w.endTime) {
        toast.error("All delivery windows need a label, start time, and end time");
        return;
      }
      if (w.startTime >= w.endTime) {
        toast.error(`Window "${w.label}": start time must be earlier than end time`);
        return;
      }
    }

    await saveGuardrails({
      enabled: Boolean(form.enabled),
      timezone: form.timezone.trim() || "Africa/Lagos",
      maxPushesPerDay: Number(form.maxPushesPerDay) || 0,
      minGapMinutes: Number(form.minGapMinutes) || 0,
      quietHoursStart: form.quietHoursStart,
      quietHoursEnd: form.quietHoursEnd,
      enforceWindowUniqueness: Boolean(form.enforceWindowUniqueness),
      suppressRecurringOnSpecialAlertWindow: Boolean(
        form.suppressRecurringOnSpecialAlertWindow
      ),
      suppressRecurringOnSpecialAlertDay: Boolean(form.suppressRecurringOnSpecialAlertDay),
      windows: form.windows.map((w, idx) => ({
        key:
          (w.key && w.key.trim()) ||
          w.label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_") ||
          `window_${idx + 1}`,
        label: w.label.trim(),
        startTime: w.startTime,
        endTime: w.endTime,
      })),
    });
    closeModal();
  };

  return (
    <Modal isOpen={modal} toggle={closeModal} size="lg" className="modal-dialog-centered">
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
          <div className="d-flex justify-content-between align-items-center mb-1">
            <h5 className="title mb-0">Push Clash Guard &amp; Daily Limits</h5>
          </div>
          <p className="text-muted small mb-3">
            Protect users from notification fatigue by capping daily push announcements,
            enforcing minimum spacing, and automatically pausing recurring promos when a
            special campaign push runs in the same window.
          </p>

          {isLoading ? (
            <div className="text-center py-4 text-muted">Loading settings...</div>
          ) : (
            <Form onSubmit={handleSubmit}>
              <Row className="gy-3">
                <Col md="12">
                  <div className="border rounded p-3 bg-light d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold">Enable Push Clash Guardrails</div>
                      <small className="text-muted">
                        Enforces daily caps, cooldowns, quiet hours, and recurring promo
                        suppression.
                      </small>
                    </div>
                    <div className="custom-control custom-switch">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="guardrail-enabled"
                        disabled={!canEdit}
                        checked={Boolean(form.enabled)}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, enabled: e.target.checked }))
                        }
                      />
                      <label className="custom-control-label" htmlFor="guardrail-enabled" />
                    </div>
                  </div>
                </Col>

                <Col md="4">
                  <div className="form-group">
                    <label className="form-label">Max Pushes Per Day</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      disabled={!canEdit}
                      className="form-control"
                      value={form.maxPushesPerDay}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, maxPushesPerDay: e.target.value }))
                      }
                    />
                    <small className="text-muted">Set 0 for unlimited. Default: 3.</small>
                  </div>
                </Col>

                <Col md="4">
                  <div className="form-group">
                    <label className="form-label">Min Gap Between Pushes (mins)</label>
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      disabled={!canEdit}
                      className="form-control"
                      value={form.minGapMinutes}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, minGapMinutes: e.target.value }))
                      }
                    />
                    <small className="text-muted">180 mins = 3 hours. 0 disables gap check.</small>
                  </div>
                </Col>

                <Col md="4">
                  <div className="form-group">
                    <label className="form-label">Timezone</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      className="form-control"
                      value={form.timezone}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, timezone: e.target.value }))
                      }
                    />
                    <small className="text-muted">IANA timezone (e.g. Africa/Lagos).</small>
                  </div>
                </Col>

                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">Quiet Hours Start</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      className="form-control"
                      value={form.quietHoursStart}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, quietHoursStart: e.target.value }))
                      }
                    />
                  </div>
                </Col>

                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">Quiet Hours End</label>
                    <input
                      type="time"
                      disabled={!canEdit}
                      className="form-control"
                      value={form.quietHoursEnd}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, quietHoursEnd: e.target.value }))
                      }
                    />
                  </div>
                </Col>

                <Col md="12">
                  <div className="border rounded p-3 d-flex flex-column gap-2">
                    <div className="custom-control custom-switch">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="guardrail-window-uniq"
                        disabled={!canEdit}
                        checked={Boolean(form.enforceWindowUniqueness)}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            enforceWindowUniqueness: e.target.checked,
                          }))
                        }
                      />
                      <label className="custom-control-label" htmlFor="guardrail-window-uniq">
                        Max 1 push per delivery window (Morning / Afternoon / Evening)
                      </label>
                    </div>

                    <div className="custom-control custom-switch">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="guardrail-suppress-win"
                        disabled={!canEdit}
                        checked={Boolean(form.suppressRecurringOnSpecialAlertWindow)}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            suppressRecurringOnSpecialAlertWindow: e.target.checked,
                          }))
                        }
                      />
                      <label className="custom-control-label" htmlFor="guardrail-suppress-win">
                        Auto-skip recurring schedule when a special announcement shares its
                        window
                      </label>
                    </div>

                    <div className="custom-control custom-switch">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="guardrail-suppress-day"
                        disabled={!canEdit}
                        checked={Boolean(form.suppressRecurringOnSpecialAlertDay)}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            suppressRecurringOnSpecialAlertDay: e.target.checked,
                          }))
                        }
                      />
                      <label className="custom-control-label" htmlFor="guardrail-suppress-day">
                        Auto-skip all recurring schedules for the entire day when a special
                        announcement is scheduled
                      </label>
                    </div>
                  </div>
                </Col>

                <Col md="12">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <label className="form-label mb-0">Daily Delivery Windows</label>
                    {canEdit && (
                      <Button
                        type="button"
                        size="sm"
                        color="primary"
                        outline
                        onClick={addWindow}
                      >
                        <Icon name="plus" />
                        <span>Add Window</span>
                      </Button>
                    )}
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {form.windows.map((w, idx) => (
                      <div
                        key={idx}
                        className="border rounded p-2 d-flex flex-wrap align-items-center gap-2"
                      >
                        <input
                          type="text"
                          disabled={!canEdit}
                          className="form-control form-control-sm"
                          style={{ maxWidth: "160px" }}
                          placeholder="Label"
                          value={w.label}
                          onChange={(e) => updateWindow(idx, "label", e.target.value)}
                        />
                        <input
                          type="time"
                          disabled={!canEdit}
                          className="form-control form-control-sm"
                          style={{ maxWidth: "130px" }}
                          value={w.startTime}
                          onChange={(e) => updateWindow(idx, "startTime", e.target.value)}
                        />
                        <span className="text-muted small">to</span>
                        <input
                          type="time"
                          disabled={!canEdit}
                          className="form-control form-control-sm"
                          style={{ maxWidth: "130px" }}
                          value={w.endTime}
                          onChange={(e) => updateWindow(idx, "endTime", e.target.value)}
                        />
                        {canEdit && form.windows.length > 1 && (
                          <Button
                            type="button"
                            size="sm"
                            color="danger"
                            outline
                            onClick={() => removeWindow(idx)}
                          >
                            <Icon name="trash" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </Col>
              </Row>

              <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <Button type="button" color="light" onClick={closeModal}>
                  Close
                </Button>
                {canEdit && (
                  <Button type="submit" color="primary" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save Guardrails"}
                  </Button>
                )}
              </div>
            </Form>
          )}
        </div>
      </ModalBody>
    </Modal>
  );
};

export default GuardrailsModal;
