import React, { useEffect, useMemo, useState } from "react";
import { Modal, ModalBody, ModalHeader, Alert, Form, FormGroup, Label, Input, Spinner } from "reactstrap";
import { Button, Icon, RSelect } from "../../../../components/Component";
import {
  useClearInAppNotificationsByType,
  usePreviewClearInAppNotifications,
} from "../../../../api/inAppNotifications";
import toast from "react-hot-toast";

const TYPE_LABELS = {
  all: "All Notification Types",
  announcement: "Announcements & Broadcasts",
  alert: "System Alerts",
  lifecycle_reengagement: "Lifecycle & Re-engagement",
  spin_rewards_update: "Spin & Rewards",
  transaction: "Transaction Notifications",
  referral: "Referral Notifications",
  system: "System Notices",
  kyc_approved: "KYC Approved",
  kyc_rejected: "KYC Rejected",
  bvn_verified: "BVN Verified",
};

const formatTypeLabel = (type) => {
  if (!type) return "General";
  if (TYPE_LABELS[type]) return TYPE_LABELS[type];
  return String(type)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const AGE_OPTIONS = [
  { value: 0, label: "All dates (Regardless of age)" },
  { value: 7, label: "Older than 7 days (1 week)" },
  { value: 14, label: "Older than 14 days (2 weeks)" },
  { value: 30, label: "Older than 1 month (30 days)" },
  { value: 60, label: "Older than 2 months (60 days)" },
  { value: 90, label: "Older than 3 months (90 days)" },
  { value: "custom", label: "Custom age (days)..." },
];

const ClearByTypeModal = ({ isOpen, toggle, availableTypes = [] }) => {
  const typeOptions = useMemo(() => {
    const merged = Array.from(
      new Set([
        "announcement",
        "lifecycle_reengagement",
        "alert",
        "spin_rewards_update",
        "system",
        "transaction",
        "referral",
        ...availableTypes.filter(Boolean),
      ]),
    );
    return [
      { value: "all", label: TYPE_LABELS.all },
      ...merged.map((t) => ({ value: t, label: formatTypeLabel(t) })),
    ];
  }, [availableTypes]);

  const [selectedType, setSelectedType] = useState(typeOptions[1] || typeOptions[0]);
  const [selectedAge, setSelectedAge] = useState(AGE_OPTIONS[3]); // Default: Older than 1 month (30 days)
  const [customDays, setCustomDays] = useState("30");
  const [onlyWithoutExpiry, setOnlyWithoutExpiry] = useState(false);
  const [onlyRead, setOnlyRead] = useState(false);
  const [hardDelete, setHardDelete] = useState(false);

  const { mutate: clearByType, isLoading } = useClearInAppNotificationsByType();
  const {
    mutate: previewClear,
    data: previewRes,
    isLoading: isPreviewing,
  } = usePreviewClearInAppNotifications();

  const resolvedOlderThanDays = useMemo(() => {
    if (selectedAge?.value === "custom") {
      const n = Number(customDays);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
    }
    return Number(selectedAge?.value) > 0 ? Number(selectedAge.value) : undefined;
  }, [selectedAge, customDays]);

  useEffect(() => {
    if (!isOpen || !selectedType?.value) return;
    const timer = setTimeout(() => {
      previewClear({
        type: selectedType.value,
        olderThanDays: resolvedOlderThanDays,
        onlyWithoutExpiry,
        onlyRead,
        hardDelete,
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [
    isOpen,
    selectedType,
    resolvedOlderThanDays,
    onlyWithoutExpiry,
    onlyRead,
    hardDelete,
    previewClear,
  ]);

  const matchedCount = previewRes?.data?.matchedCount ?? previewRes?.data?.affectedCount;

  const handleClear = (e) => {
    e.preventDefault();
    if (!selectedType?.value) {
      toast.error("Please select a notification type");
      return;
    }
    if (selectedAge?.value === "custom" && !resolvedOlderThanDays) {
      toast.error("Enter a valid number of days greater than 0");
      return;
    }

    clearByType(
      {
        type: selectedType.value,
        olderThanDays: resolvedOlderThanDays,
        onlyWithoutExpiry,
        onlyRead,
        hardDelete,
      },
      {
        onSuccess: () => {
          toggle();
        },
      },
    );
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} className="modal-dialog-centered">
      <ModalHeader toggle={toggle} className="border-bottom">
        <div className="d-flex align-items-center text-danger">
          <Icon name="trash" className="fs-4 me-2" />
          <span>Clear In-App Notifications</span>
        </div>
      </ModalHeader>
      <ModalBody>
        <Alert color="danger" className="small mb-3">
          <Icon name="alert-fill" className="me-2" />
          <strong>Bulk In-App Clearance: </strong>
          Clears matching notifications across all user accounts. Use the age and expiry filters below to target old or permanent items safely.
        </Alert>

        <Form onSubmit={handleClear}>
          <FormGroup className="mb-3">
            <Label className="form-label fw-bold">
              Notification Category / Type <span className="text-danger">*</span>
            </Label>
            <RSelect
              options={typeOptions}
              value={selectedType}
              onChange={(val) => setSelectedType(val)}
              isSearchable={true}
            />
          </FormGroup>

          <FormGroup className="mb-3">
            <Label className="form-label fw-bold">Age Filter</Label>
            <RSelect
              options={AGE_OPTIONS}
              value={selectedAge}
              onChange={(val) => setSelectedAge(val)}
              isSearchable={false}
            />
            {selectedAge?.value === "custom" && (
              <div className="mt-2">
                <Input
                  type="number"
                  min={1}
                  placeholder="Enter days (e.g. 30 for 1 month)"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                />
              </div>
            )}
            <span className="text-muted small mt-1 d-block">
              Choose whether to clear all matching notifications or only ones older than a threshold (e.g. 1 month).
            </span>
          </FormGroup>

          <div className="p-3 bg-light rounded border mb-3 d-flex flex-column gap-2">
            <div className="custom-control custom-checkbox">
              <input
                type="checkbox"
                className="custom-control-input"
                id="clearOnlyNoExpiry"
                checked={onlyWithoutExpiry}
                onChange={(e) => setOnlyWithoutExpiry(e.target.checked)}
              />
              <label className="custom-control-label cursor-pointer fw-medium" htmlFor="clearOnlyNoExpiry">
                Only permanent notifications (no expiry set)
              </label>
            </div>
            <div className="custom-control custom-checkbox">
              <input
                type="checkbox"
                className="custom-control-input"
                id="clearOnlyRead"
                checked={onlyRead}
                onChange={(e) => setOnlyRead(e.target.checked)}
              />
              <label className="custom-control-label cursor-pointer fw-medium" htmlFor="clearOnlyRead">
                Only already-read notifications
              </label>
            </div>
            <hr className="my-1" />
            <div className="custom-control custom-checkbox">
              <input
                type="checkbox"
                className="custom-control-input"
                id="clearHardDelete"
                checked={hardDelete}
                onChange={(e) => setHardDelete(e.target.checked)}
              />
              <label className="custom-control-label fw-bold text-danger cursor-pointer" htmlFor="clearHardDelete">
                Permanent Hard Purge
              </label>
            </div>
            <span className="text-muted small ps-4 d-block">
              Unchecked (Recommended): Soft-deletes so records disappear from user apps immediately while preserving audit logs.
            </span>
          </div>

          <div className="p-2 px-3 rounded border bg-white mb-4 d-flex align-items-center justify-content-between">
            <span className="small text-muted fw-medium">Matching notifications to clear:</span>
            {isPreviewing ? (
              <span className="small text-muted">
                <Spinner size="sm" className="me-1" /> Counting...
              </span>
            ) : (
              <span className={`fw-bold ${matchedCount > 0 ? "text-danger" : "text-muted"}`}>
                {typeof matchedCount === "number" ? matchedCount.toLocaleString() : "—"}
              </span>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2 pt-2 border-top">
            <Button color="secondary" type="button" onClick={toggle} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              color="danger"
              type="submit"
              disabled={isLoading || isPreviewing || matchedCount === 0}
            >
              {isLoading ? "Clearing..." : `Clear ${selectedType?.label || "Notifications"}`}
            </Button>
          </div>
        </Form>
      </ModalBody>
    </Modal>
  );
};

export default ClearByTypeModal;
