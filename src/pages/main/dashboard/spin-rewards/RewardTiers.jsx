import React, { useState } from "react";
import { Modal, ModalBody } from "reactstrap";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Col,
  Icon,
  RSelect,
  Row,
} from "../../../../components/Component";
import {
  useGetRewardTiers,
  useGetQualificationRules,
  useCreateRewardTier,
  useEditRewardTier,
  useDeleteRewardTier,
  useGetWheelConfigs,
  useSeedReferrals,
  useCleanupDummyData,
  useGrantManualSpin,
} from "../../../../api/spinRewards";
import { usePermission } from "../../../../utils/usePermission";
import { formatDateWithTime } from "../../../../utils/Utils";
import WheelEditor from "./WheelEditor";

const formatForDateTimeLocal = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const REPEAT_MODE_OPTIONS = [
  { value: "one-time", label: "One-Time (Default)" },
  { value: "repeatable", label: "Repeatable (Unlimited)" },
  { value: "max-N", label: "Max N Times per User" },
];

const RewardTiers = () => {
  const { hasPermission } = usePermission();
  const { data: tiersData, isLoading: tiersLoading } = useGetRewardTiers();
  const { data: rulesData } = useGetQualificationRules();
  const { data: wheelsData } = useGetWheelConfigs();
  const { mutate: createTier, isLoading: isCreating } = useCreateRewardTier();
  const { mutate: editTier, isLoading: isEditing } = useEditRewardTier();
  const { mutate: deleteTier } = useDeleteRewardTier();
  const { mutate: grantSpin, isLoading: isGranting } = useGrantManualSpin();

  const { mutate: seedReferrals, isLoading: isSeeding } = useSeedReferrals();
  const { mutate: cleanupDummyData, isLoading: isCleaning } = useCleanupDummyData();

  const [modal, setModal] = useState({ add: false, edit: false });
  const [editedId, setEditedId] = useState(null);
  const [wheelModal, setWheelModal] = useState({ open: false, tier: null });
  
  const [grantModal, setGrantModal] = useState({
    open: false,
    tierId: "",
    emails: "",
    spinsCount: 1,
    expiresInHours: "",
    reason: "Goodwill compensation for balance adjustment",
  });

  const [debugEmail, setDebugEmail] = useState("");
  const [debugCount, setDebugCount] = useState(5);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    referralThreshold: 5,
    qualificationRuleId: "",
    repeatMode: "one-time",
    maxRepeatCount: 3,
    perUserCap: "",
    globalBudgetCap: "",
    timeWindowCapHours: "",
    validFrom: "",
    validUntil: "",
    displayCountdown: false,
    displaySpinsLeft: false,
    autoRegeneratePool: true,
    isActive: true,
  });

  const tiers = tiersData?.data || [];
  const rules = rulesData?.data || [];
  const wheels = wheelsData?.data || [];

  const ruleOptions = rules.map((r) => ({
    value: r._id,
    label: `${r.name} (${r.type})`,
  }));

  const handleOpenAdd = () => {
    setFormData({
      name: "",
      description: "",
      referralThreshold: 5,
      qualificationRuleId: rules[0]?._id || "",
      repeatMode: "one-time",
      maxRepeatCount: 3,
      perUserCap: "",
      globalBudgetCap: "",
      timeWindowCapHours: "",
      validFrom: "",
      validUntil: "",
      displayCountdown: false,
      displaySpinsLeft: false,
      autoRegeneratePool: true,
      isActive: true,
    });
    setModal({ add: true, edit: false });
  };

  const handleOpenEdit = (tier) => {
    setEditedId(tier._id);
    setFormData({
      name: tier.name || "",
      description: tier.description || "",
      referralThreshold: tier.referralThreshold || 1,
      qualificationRuleId:
        typeof tier.qualificationRuleId === "object"
          ? tier.qualificationRuleId?._id
          : tier.qualificationRuleId || "",
      repeatMode: tier.repeatMode || "one-time",
      maxRepeatCount: tier.maxRepeatCount || 3,
      perUserCap: tier.perUserCap || "",
      globalBudgetCap: tier.globalBudgetCap || "",
      timeWindowCapHours: tier.timeWindowCapHours || "",
      validFrom: formatForDateTimeLocal(tier.validFrom),
      validUntil: formatForDateTimeLocal(tier.validUntil),
      displayCountdown: Boolean(tier.displayCountdown),
      displaySpinsLeft: Boolean(tier.displaySpinsLeft),
      autoRegeneratePool: tier.autoRegeneratePool ?? true,
      isActive: tier.isActive ?? true,
    });
    setModal({ add: false, edit: true });
  };

  const closeModal = () => {
    setModal({ add: false, edit: false });
    setEditedId(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.validFrom && formData.validUntil) {
      if (new Date(formData.validUntil) <= new Date(formData.validFrom)) {
        alert("Campaign End date must be after Campaign Start date");
        return;
      }
    }

    if (formData.displayCountdown) {
      if (!formData.validUntil) {
        alert("Campaign End date is required to enable Countdown Display");
        return;
      }
      if (new Date(formData.validUntil) <= new Date()) {
        alert("Campaign End date must be in the future to enable Countdown Display");
        return;
      }
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      referralThreshold: Number(formData.referralThreshold),
      qualificationRuleId: formData.qualificationRuleId,
      repeatMode: formData.repeatMode,
      displayCountdown: Boolean(formData.displayCountdown),
      displaySpinsLeft: Boolean(formData.displaySpinsLeft),
      autoRegeneratePool: Boolean(formData.autoRegeneratePool),
      ...(formData.repeatMode === "max-N" && formData.maxRepeatCount
        ? { maxRepeatCount: Number(formData.maxRepeatCount) }
        : {}),
      ...(formData.perUserCap
        ? { perUserCap: Number(formData.perUserCap) }
        : (modal.edit ? { perUserCap: null } : {})),
      ...(formData.globalBudgetCap
        ? { globalBudgetCap: Number(formData.globalBudgetCap) }
        : (modal.edit ? { globalBudgetCap: null } : {})),
      ...(formData.timeWindowCapHours
        ? { timeWindowCapHours: Number(formData.timeWindowCapHours) }
        : (modal.edit ? { timeWindowCapHours: null } : {})),
      ...(formData.validFrom
        ? { validFrom: new Date(formData.validFrom).toISOString() }
        : (modal.edit ? { validFrom: null } : {})),
      ...(formData.validUntil
        ? { validUntil: new Date(formData.validUntil).toISOString() }
        : (modal.edit ? { validUntil: null } : {})),
      isActive: Boolean(formData.isActive),
    };

    if (modal.add) {
      createTier(payload, { onSuccess: closeModal });
    } else {
      editTier(
        { id: editedId, ...payload },
        { onSuccess: closeModal }
      );
    }
  };

  const handleDelete = (id, name) => {
    if (window.confirm(`Are you sure you want to delete reward tier "${name}"?`)) {
      deleteTier(id);
    }
  };

  const tierOptionsWithWheels = tiers
    .filter((t) => wheels.some((w) => w.tierId === t._id || w.tierId?._id === t._id))
    .map((t) => ({
      value: t._id,
      label: `${t.name} (Threshold: ${t.referralThreshold} refs)`,
    }));

  const handleOpenGrantModal = (tier = null) => {
    const defaultTierId =
      tier?._id ||
      tierOptionsWithWheels[0]?.value ||
      tiers[0]?._id ||
      "";

    setGrantModal({
      open: true,
      tierId: defaultTierId,
      emails: "",
      spinsCount: 1,
      expiresInHours: "",
      reason: "Goodwill compensation for balance adjustment",
    });
  };

  const handleGrantSubmit = (e) => {
    e.preventDefault();
    if (!grantModal.tierId) {
      alert("Please select a target reward tier");
      return;
    }
    if (!grantModal.emails.trim()) {
      alert("Please enter at least one user email");
      return;
    }

    grantSpin(
      {
        tierId: grantModal.tierId,
        emails: grantModal.emails,
        spinsCount: Number(grantModal.spinsCount) || 1,
        ...(grantModal.expiresInHours
          ? { expiresInHours: Number(grantModal.expiresInHours) }
          : {}),
        reason: grantModal.reason.trim(),
      },
      {
        onSuccess: () => {
          setGrantModal({
            open: false,
            tierId: "",
            emails: "",
            spinsCount: 1,
            expiresInHours: "",
            reason: "Goodwill compensation for balance adjustment",
          });
        },
      }
    );
  };

  return (
    <React.Fragment>
      <BlockHead size="sm">
        <BlockBetween className="h-auto">
          <BlockHeadContent>
            <BlockTitle tag="h5">Reward Tiers & Wheels</BlockTitle>
            <BlockDes>
              <p>Configure referral milestones and attach customized spin wheels to each tier.</p>
            </BlockDes>
          </BlockHeadContent>
          <BlockHeadContent>
            {hasPermission("spin_rewards.manage_tiers") && (
              <div className="d-flex align-items-center gap-2">
                <Button
                  color="success"
                  className="btn-dim"
                  onClick={() => handleOpenGrantModal()}
                >
                  <Icon name="gift"></Icon>
                  <span>Grant Free Spin</span>
                </Button>
                <Button color="primary" onClick={handleOpenAdd}>
                  <Icon name="plus"></Icon>
                  <span>Add Tier</span>
                </Button>
              </div>
            )}
          </BlockHeadContent>
        </BlockBetween>
      </BlockHead>

      <Block>
        <div className="nk-data data-list">
          <div className="data-head">
            <BlockBetween className="h-auto">
              <h6 className="overline-title mb-0">Active & Configured Tiers ({tiers.length})</h6>
            </BlockBetween>
          </div>

          {tiersLoading ? (
            <div className="p-4 text-center">Loading reward tiers...</div>
          ) : tiers.length === 0 ? (
            <div className="p-4 text-center text-muted">
              No reward tiers configured yet. Click "Add Tier" to create your first milestone.
            </div>
          ) : (
              tiers.map((tier) => {
                const hasWheel = Array.isArray(wheels) && wheels.some(
                  (w) =>
                    w.tierId === tier._id ||
                    (typeof w.tierId === "object" && w.tierId?._id === tier._id)
                );
                const targetRuleId =
                  typeof tier.qualificationRuleId === "object"
                    ? tier.qualificationRuleId?._id
                    : tier.qualificationRuleId;
                const matchedRule = rules.find((r) => r._id === targetRuleId);
                const ruleName =
                  matchedRule?.name ||
                  (typeof tier.qualificationRuleId === "object"
                    ? tier.qualificationRuleId?.name
                    : "Milestone Rule");

                return (
                  <div key={tier._id} className="spin-tier-item h-auto">
                    <div className="spin-tier-info h-auto">
                      <div className="spin-tier-header h-auto">
                        <span className="spin-tier-title">{tier.name}</span>
                        {!tier.isActive ? (
                          <span className="badge bg-danger-dim text-danger" style={{ fontSize: "10px" }}>
                            Inactive
                          </span>
                        ) : (
                          <span className="badge bg-success-dim text-success" style={{ fontSize: "10px" }}>
                            Active
                          </span>
                        )}
                        {tier.validUntil && new Date(tier.validUntil) < new Date() ? (
                          <span className="badge bg-danger-dim text-danger" style={{ fontSize: "10px" }}>
                            <Icon name="clock" className="me-1" />
                            Campaign Ended
                          </span>
                        ) : tier.validFrom && new Date(tier.validFrom) > new Date() ? (
                          <span className="badge bg-info-dim text-info" style={{ fontSize: "10px" }}>
                            <Icon name="clock" className="me-1" />
                            Upcoming
                          </span>
                        ) : (tier.validFrom || tier.validUntil) ? (
                          <span className="badge bg-success-dim text-success" style={{ fontSize: "10px" }}>
                            <Icon name="calendar" className="me-1" />
                            Campaign Active
                          </span>
                        ) : null}
                        {hasWheel ? (
                          <span className="badge bg-primary-dim text-primary" style={{ fontSize: "10px" }}>
                            <Icon name="check-circle" className="me-1" />
                            Wheel Configured
                          </span>
                        ) : (
                          <span className="badge bg-warning-dim text-warning" style={{ fontSize: "10px" }}>
                            <Icon name="alert-circle" className="me-1" />
                            No Wheel
                          </span>
                        )}
                        {tier.displayCountdown && (
                          <span className="badge bg-purple-dim text-purple" style={{ fontSize: "10px" }}>
                            <Icon name="clock" className="me-1" />
                            Countdown ON
                          </span>
                        )}
                        {tier.displaySpinsLeft && (
                          <span className="badge bg-info-dim text-info" style={{ fontSize: "10px" }}>
                            <Icon name="spark" className="me-1" />
                            Spins Left ON
                          </span>
                        )}
                        {tier.autoRegeneratePool === false && (
                          <span className="badge bg-warning-dim text-warning" style={{ fontSize: "10px" }}>
                            <Icon name="shield-check" className="me-1" />
                            Single Round (No Reset)
                          </span>
                        )}
                      </div>
                      <div className="spin-tier-meta">
                        Threshold: <strong className="text-dark">{tier.referralThreshold} qualifying referrals</strong>
                        {" • "}
                        Rule: <strong className="text-dark">{ruleName}</strong>
                        {" • "}
                        Mode: <strong className="text-dark">{tier.repeatMode}</strong>
                        {tier.repeatMode === "max-N" && ` (Max ${tier.maxRepeatCount}x)`}
                        {tier.perUserCap ? ` • User Cap: ${tier.perUserCap}` : ""}
                        {tier.globalBudgetCap ? ` • Budget Cap: ₦${Number(tier.globalBudgetCap).toLocaleString()}` : ""}
                        {tier.validFrom && (
                          <>
                            {" • "}
                            Campaign Start: <strong className="text-dark">{formatDateWithTime(tier.validFrom)}</strong>
                          </>
                        )}
                        {tier.validUntil && (
                          <>
                            {" • "}
                            Campaign End: <strong className="text-dark">{formatDateWithTime(tier.validUntil)}</strong>
                          </>
                        )}
                      </div>
                      {tier.description && (
                        <div className="spin-tier-desc">{tier.description}</div>
                      )}
                    </div>

                    <div className="spin-tier-actions h-auto">
                      <Button
                        size="sm"
                        color={hasWheel ? "primary" : "warning"}
                        className={`spin-btn-wheel ${hasWheel ? "spin-btn-wheel-active" : "spin-btn-wheel-setup"}`}
                        onClick={() => setWheelModal({ open: true, tier })}
                        title={hasWheel ? "Configure Spin Wheel Segments" : "Set Up Spin Wheel"}
                      >
                        <Icon name={hasWheel ? "setting-alt" : "curve-down-right"} />
                        <span>{hasWheel ? "Edit Wheel" : "Set Up Wheel"}</span>
                      </Button>

                      {hasPermission("spin_rewards.manage_tiers") && hasWheel && (
                        <Button
                          size="sm"
                          color="success"
                          className="btn-dim"
                          onClick={() => handleOpenGrantModal(tier)}
                          title="Grant Free Bonus Spin for this Tier"
                        >
                          <Icon name="gift" />
                          <span className="ms-1">Grant Spin</span>
                        </Button>
                      )}

                      {hasPermission("spin_rewards.manage_tiers") && (
                        <>
                          <Button
                            size="sm"
                            color="light"
                            className="btn-icon btn-dim spin-btn-icon-sq"
                            onClick={() => handleOpenEdit(tier)}
                            title="Edit Tier Settings"
                          >
                            <Icon name="edit" />
                          </Button>
                          <Button
                            size="sm"
                            color="danger"
                            className="btn-icon btn-dim text-danger spin-btn-icon-sq"
                            onClick={() => handleDelete(tier._id, tier.name)}
                            title="Delete Tier"
                          >
                            <Icon name="trash" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Block>

        {hasPermission("spin_rewards.manage_tiers") && (
          <Block>
            <BlockHead>
              <BlockTitle tag="h6">Debug Tools</BlockTitle>
              <BlockDes>
                <p>Quickly seed referrals to test spin evaluation socket notifications, or clean up dummy data.</p>
              </BlockDes>
            </BlockHead>
            <div className="spin-debug-tools">
              <input
                type="email"
                className="form-control spin-debug-email"
                placeholder="Target User Email"
                value={debugEmail}
                onChange={(e) => setDebugEmail(e.target.value)}
              />
              <input
                type="number"
                className="form-control spin-debug-count"
                placeholder="Count"
                min="1"
                max="50"
                value={debugCount}
                onChange={(e) => setDebugCount(e.target.value)}
              />
              <Button
                color="primary"
                size="sm"
                className="spin-btn-seed"
                disabled={isSeeding || !debugEmail}
                onClick={() => seedReferrals({ email: debugEmail, count: debugCount })}
              >
                <Icon name="play" />
                <span>{isSeeding ? "Seeding..." : "Seed Referrals"}</span>
              </Button>

              <Button
                color="danger"
                size="sm"
                outline
                disabled={isCleaning}
                onClick={() => cleanupDummyData()}
              >
                <Icon name="trash" />
                <span>{isCleaning ? "Cleaning..." : "Cleanup Dummy Data"}</span>
              </Button>
            </div>
          </Block>
        )}

      {/* Add / Edit Tier Modal */}
      <Modal
        isOpen={modal.add || modal.edit}
        className="modal-dialog-centered"
        size="lg"
        toggle={closeModal}
      >
        <a
          href="#close"
          onClick={(e) => {
            e.preventDefault();
            closeModal();
          }}
          className="close"
        >
          <Icon name="cross-sm"></Icon>
        </a>
        <ModalBody>
          <div className="p-2">
            <h5 className="title">
              {modal.add ? "Create Reward Tier" : `Edit ${formData.name}`}
            </h5>
            <form onSubmit={handleSubmit} className="mt-4">
              <Row className="gy-3">
                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label" htmlFor="tier-name">
                      Tier Name <span className="text-danger">*</span>
                    </label>
                    <input
                      id="tier-name"
                      className="form-control"
                      type="text"
                      required
                      placeholder="e.g. Bronze Milestone (5 Referrals)"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label" htmlFor="tier-threshold">
                      Referral Threshold <span className="text-danger">*</span>
                    </label>
                    <input
                      id="tier-threshold"
                      className="form-control"
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 5"
                      value={formData.referralThreshold}
                      onChange={(e) =>
                        setFormData({ ...formData, referralThreshold: e.target.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label">
                      Qualification Rule <span className="text-danger">*</span>
                    </label>
                    <RSelect
                      options={ruleOptions}
                      value={ruleOptions.find(
                        (opt) => opt.value === formData.qualificationRuleId
                      )}
                      onChange={(selected) =>
                        setFormData({ ...formData, qualificationRuleId: selected.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label">
                      Repeat Mode <span className="text-danger">*</span>
                    </label>
                    <RSelect
                      options={REPEAT_MODE_OPTIONS}
                      value={REPEAT_MODE_OPTIONS.find(
                        (opt) => opt.value === formData.repeatMode
                      )}
                      onChange={(selected) =>
                        setFormData({ ...formData, repeatMode: selected.value })
                      }
                    />
                  </div>
                </Col>

                {formData.repeatMode === "max-N" && (
                  <Col xs="12" md="6">
                    <div className="form-group">
                      <label className="form-label" htmlFor="max-repeat">
                        Max Spins per User <span className="text-danger">*</span>
                      </label>
                      <input
                        id="max-repeat"
                        className="form-control"
                        type="number"
                        min="1"
                        required
                        placeholder="e.g. 3"
                        value={formData.maxRepeatCount}
                        onChange={(e) =>
                          setFormData({ ...formData, maxRepeatCount: e.target.value })
                        }
                      />
                    </div>
                  </Col>
                )}

                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label" htmlFor="per-user-cap">
                      Per-User Cap (Optional)
                    </label>
                    <input
                      id="per-user-cap"
                      className="form-control"
                      type="number"
                      min="1"
                      placeholder="Lifetime spin cap for user"
                      value={formData.perUserCap}
                      onChange={(e) =>
                        setFormData({ ...formData, perUserCap: e.target.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <label className="form-label" htmlFor="budget-cap">
                      Global Budget Cap (₦ Naira, Optional)
                    </label>
                    <input
                      id="budget-cap"
                      className="form-control"
                      type="number"
                      min="1"
                      placeholder="Max total payout in ₦ (e.g. 50000)"
                      value={formData.globalBudgetCap}
                      onChange={(e) =>
                        setFormData({ ...formData, globalBudgetCap: e.target.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <div className="d-flex justify-content-between align-items-center">
                      <label className="form-label mb-0" htmlFor="valid-from">
                        Campaign Start (Optional)
                      </label>
                      {formData.validFrom && (
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-danger"
                          style={{ fontSize: "11px", textDecoration: "none" }}
                          onClick={() => setFormData({ ...formData, validFrom: "" })}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      id="valid-from"
                      className="form-control mt-1"
                      type="datetime-local"
                      value={formData.validFrom}
                      onChange={(e) =>
                        setFormData({ ...formData, validFrom: e.target.value })
                      }
                    />
                    <div className="text-muted fs-12px mt-1">Ignore referrals before this date</div>
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="form-group">
                    <div className="d-flex justify-content-between align-items-center">
                      <label className="form-label mb-0" htmlFor="valid-until">
                        Campaign End (Optional)
                      </label>
                      {formData.validUntil && (
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-danger"
                          style={{ fontSize: "11px", textDecoration: "none" }}
                          onClick={() => setFormData({ ...formData, validUntil: "" })}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      id="valid-until"
                      className="form-control mt-1"
                      type="datetime-local"
                      value={formData.validUntil}
                      onChange={(e) =>
                        setFormData({ ...formData, validUntil: e.target.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12">
                  <div className="form-group">
                    <label className="form-label" htmlFor="tier-desc">
                      Description
                    </label>
                    <textarea
                      id="tier-desc"
                      className="form-control"
                      rows="2"
                      placeholder="Optional details about this tier"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                    />
                  </div>
                </Col>

                <Col xs="12" md="4">
                  <div className="custom-control custom-switch mt-2">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="tier-display-countdown"
                      checked={formData.displayCountdown}
                      onChange={(e) => {
                        if (e.target.checked && (!formData.validUntil || new Date(formData.validUntil) <= new Date())) {
                          alert("Please set a valid future Campaign End date before enabling the countdown timer.");
                          return;
                        }
                        setFormData({ ...formData, displayCountdown: e.target.checked });
                      }}
                    />
                    <label className="custom-control-label fw-bold" htmlFor="tier-display-countdown">
                      Display Countdown Timer
                    </label>
                    <div className="text-muted fs-11px">Shows live countdown in app. Requires Campaign End.</div>
                  </div>
                </Col>

                <Col xs="12" md="4">
                  <div className="custom-control custom-switch mt-2">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="tier-display-spins-left"
                      checked={formData.displaySpinsLeft}
                      onChange={(e) =>
                        setFormData({ ...formData, displaySpinsLeft: e.target.checked })
                      }
                    />
                    <label className="custom-control-label fw-bold" htmlFor="tier-display-spins-left">
                      Display Spins Left
                    </label>
                    <div className="text-muted fs-11px">Shows remaining spins to drive user urgency.</div>
                  </div>
                </Col>

                <Col xs="12" md="4">
                  <div className="custom-control custom-switch mt-2">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="tier-auto-regenerate"
                      checked={formData.autoRegeneratePool}
                      onChange={(e) =>
                        setFormData({ ...formData, autoRegeneratePool: e.target.checked })
                      }
                    />
                    <label className="custom-control-label fw-bold" htmlFor="tier-auto-regenerate">
                      Auto-Reload Pool
                    </label>
                    <div className="text-muted fs-11px">Turn OFF to stop round when tickets finish (no reset).</div>
                  </div>
                </Col>

                <Col xs="12" md="6">
                  <div className="custom-control custom-switch mt-2">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="tier-active"
                      checked={formData.isActive}
                      onChange={(e) =>
                        setFormData({ ...formData, isActive: e.target.checked })
                      }
                    />
                    <label className="custom-control-label fw-bold" htmlFor="tier-active">
                      Tier Active
                    </label>
                    <div className="text-muted fs-11px">
                      Turn OFF while setting up the wheel, then activate when ready.
                    </div>
                  </div>
                </Col>

                <Col xs="12">
                  <div className="form-group mt-2 d-flex flex-wrap gap-2">
                    <Button color="primary" type="submit" disabled={isCreating || isEditing}>
                      {isCreating || isEditing
                        ? "Saving..."
                        : modal.add
                        ? "Create Tier"
                        : "Update Tier"}
                    </Button>
                    <Button
                      color="light"
                      type="button"
                      onClick={closeModal}
                    >
                      Cancel
                    </Button>
                  </div>
                </Col>
              </Row>
            </form>
          </div>
        </ModalBody>
      </Modal>

      {/* Grant Free Spin Modal */}
      <Modal
        isOpen={grantModal.open}
        toggle={() => setGrantModal({ ...grantModal, open: false })}
        className="modal-dialog-centered"
        size="lg"
      >
        <ModalBody>
          <a
            href="#close"
            onClick={(e) => {
              e.preventDefault();
              setGrantModal({ ...grantModal, open: false });
            }}
            className="close"
          >
            <Icon name="cross-sm" />
          </a>
          <div className="p-2">
            <h5 className="title mb-1 d-flex align-items-center">
              <Icon name="gift" className="text-success me-2 fs-22px" />
              Grant Free Bonus Spin
            </h5>
            <div className="text-muted fs-12px mb-3">
              Directly award free spin tickets to specific users by email without requiring referrals.
            </div>

            {(() => {
              const selectedTier = tiers.find((t) => t._id === grantModal.tierId);
              const selectedWheel = wheels.find(
                (w) => w.tierId === grantModal.tierId || w.tierId?._id === grantModal.tierId
              );
              const isPoolExhausted =
                selectedTier?.autoRegeneratePool === false &&
                selectedWheel &&
                (selectedWheel.totalSpinsUsed >= selectedWheel.poolSize || selectedWheel.isPoolExhausted);

              return (
                <>
                  {isPoolExhausted ? (
                    <div className="alert alert-danger d-flex align-items-center mb-3 p-2">
                      <Icon name="alert-circle" className="fs-20px me-2 text-danger flex-shrink-0" />
                      <div className="fs-12px">
                        <strong>Prize Pool Exhausted!</strong> The prize pool for{" "}
                        <strong>{selectedTier?.name}</strong> is currently exhausted (
                        {selectedWheel?.poolSize} tickets drawn) and Auto-Reload is disabled.
                        The system will reject granting spins until the pool is reloaded.
                      </div>
                    </div>
                  ) : selectedWheel ? (
                    <div className="alert alert-info d-flex align-items-center mb-3 p-2">
                      <Icon name="info" className="fs-18px me-2 text-info flex-shrink-0" />
                      <div className="fs-12px">
                        Tier: <strong>{selectedTier?.name}</strong> • Pool Size:{" "}
                        <strong>{selectedWheel?.poolSize || "Unlimited"}</strong> • Status:{" "}
                        <span className="text-success fw-bold">Pool Ready</span>
                      </div>
                    </div>
                  ) : null}

                  <form onSubmit={handleGrantSubmit}>
                    <Row className="g-3">
                      <Col xs="12">
                        <div className="form-group">
                          <label className="form-label">
                            Target Reward Tier / Wheel <span className="text-danger">*</span>
                          </label>
                          <RSelect
                            options={tierOptionsWithWheels}
                            value={tierOptionsWithWheels.find(
                              (opt) => opt.value === grantModal.tierId
                            )}
                            onChange={(selected) =>
                              setGrantModal({ ...grantModal, tierId: selected?.value || "" })
                            }
                          />
                        </div>
                      </Col>

                      <Col xs="12">
                        <div className="form-group">
                          <label className="form-label">
                            User Email(s) <span className="text-danger">*</span>
                          </label>
                          <textarea
                            className="form-control"
                            rows={3}
                            required
                            placeholder="Enter user email addresses (e.g. user1@email.com, user2@email.com or one per line)..."
                            value={grantModal.emails}
                            onChange={(e) =>
                              setGrantModal({ ...grantModal, emails: e.target.value })
                            }
                          />
                          <div className="text-muted fs-11px mt-1">
                            You can enter a single email, or multiple emails separated by commas or new lines.
                          </div>
                        </div>
                      </Col>

                      <Col xs="12" md="4">
                        <div className="form-group">
                          <label className="form-label">
                            Spins per User <span className="text-danger">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="20"
                            className="form-control"
                            value={grantModal.spinsCount}
                            onChange={(e) =>
                              setGrantModal({
                                ...grantModal,
                                spinsCount: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                          />
                        </div>
                      </Col>

                      <Col xs="12" md="4">
                        <div className="form-group">
                          <label className="form-label">Expires In (Hours, Optional)</label>
                          <input
                            type="number"
                            min="1"
                            max="8760"
                            className="form-control"
                            placeholder="No expiry if blank"
                            value={grantModal.expiresInHours}
                            onChange={(e) =>
                              setGrantModal({
                                ...grantModal,
                                expiresInHours: e.target.value,
                              })
                            }
                          />
                        </div>
                      </Col>

                      <Col xs="12" md="4">
                        <div className="form-group">
                          <label className="form-label">Reason / Audit Note</label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. Goodwill compensation for balance adjustment"
                            value={grantModal.reason}
                            onChange={(e) =>
                              setGrantModal({ ...grantModal, reason: e.target.value })
                            }
                          />
                        </div>
                      </Col>

                      <Col xs="12">
                        <div className="d-flex gap-2 mt-2">
                          <Button
                            color="success"
                            type="submit"
                            disabled={isGranting || isPoolExhausted || !grantModal.emails.trim()}
                          >
                            {isGranting ? (
                              "Granting..."
                            ) : (
                              <>
                                <Icon name="gift" className="me-1" />
                                Grant Free Spin(s)
                              </>
                            )}
                          </Button>
                          <Button
                            color="light"
                            type="button"
                            onClick={() => setGrantModal({ ...grantModal, open: false })}
                          >
                            Cancel
                          </Button>
                        </div>
                      </Col>
                    </Row>
                  </form>
                </>
              );
            })()}
          </div>
        </ModalBody>
      </Modal>

      {/* Wheel Editor Modal */}
      {wheelModal.open && (
        <WheelEditor
          isOpen={wheelModal.open}
          toggle={() => setWheelModal({ open: false, tier: null })}
          tier={wheelModal.tier}
          rules={rules}
        />
      )}
    </React.Fragment>
  );
};

export default RewardTiers;
