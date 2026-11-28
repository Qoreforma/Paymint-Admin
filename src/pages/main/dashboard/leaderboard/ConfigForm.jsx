import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Card,
  CardBody,
  Row,
  Col,
  Button,
  Spinner,
  Alert,
  Label,
  Input,
  Table,
  Badge,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
} from "reactstrap";
import classnames from "classnames";
import { Icon } from "../../../../components/Component";
import { usePreviewLiability } from "../../../../api/leaderboard";
import ReassignLeaguesModal from "./ReassignLeaguesModal";

const DEFAULT_UTILITY_TYPES = {
  airtime: true,
  data: true,
  cable: true,
  electricity: true,
  airtime_epin: true,
  education: true,
};

const REWARD_MODE_OPTIONS = [
  { value: "both", label: "Cash + Spins" },
  { value: "cash", label: "Cash Only" },
  { value: "spins", label: "Spins Only" },
  { value: "prize_cash", label: "Prize + Cash" },
  { value: "prize", label: "Prize Only" },
];

const inferRewardMode = (slot) => {
  if (slot?.rewardMode) return slot.rewardMode;
  const hasCash = (Number(slot?.cashBonus) || 0) > 0;
  const hasSpins = (Number(slot?.spinTickets) || 0) > 0;
  const hasPrize = Boolean(slot?.customPrize && slot.customPrize.trim());
  if (hasPrize && hasCash) return "prize_cash";
  if (hasPrize) return "prize";
  if (hasCash && hasSpins) return "both";
  if (hasCash) return "cash";
  if (hasSpins) return "spins";
  return "both";
};

const formatNaira = (amt) => {
  if (amt === null || amt === undefined) return "₦0";
  return `₦${Number(amt).toLocaleString()}`;
};

const ConfigForm = ({
  initialConfig,
  onSave,
  isSaving,
  isActiveSeason = false,
  requiresRecalc = false,
  onTriggerRecalc,
}) => {
  const [formData, setFormData] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState("rules"); // "rules" | "leagues" | "categories" | "reminders" | "liability"
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);

  const { mutate: previewLiability, data: liabilityData, isLoading: isLiabilityLoading } =
    usePreviewLiability();

  // Initialize form state and normalize utility defaults so first load always renders all toggles reliably
  useEffect(() => {
    if (initialConfig) {
      const cloned = JSON.parse(JSON.stringify(initialConfig));
      cloned.scoring = {
        ...cloned.scoring,
        allowedUtilityTypes: {
          ...DEFAULT_UTILITY_TYPES,
          ...(cloned.scoring?.allowedUtilityTypes || {}),
        },
      };
      cloned.leagues = (cloned.leagues || []).map((l) => ({
        ...l,
        rewards: (l.rewards || []).map((r) => ({
          ...r,
          rewardMode: inferRewardMode(r),
          customPrize: r.customPrize || "",
        })),
      }));
      cloned.categories = (cloned.categories || []).map((c) => ({
        ...c,
        rewardSlots: (c.rewardSlots || []).map((s) => ({
          ...s,
          rewardMode: inferRewardMode(s),
          customPrize: s.customPrize || "",
        })),
      }));
      setFormData(cloned);
      previewLiability(cloned);
    }
  }, [initialConfig]);

  // Debounced live liability recalculation on form changes
  const debounceTimerRef = useRef(null);
  const triggerLiabilityPreview = (updated) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      previewLiability(updated);
    }, 350);
  };

  // Client-side descriptive league range validation so admins get instant clear feedback before saving
  const leagueValidationErrors = useMemo(() => {
    const errs = [];
    const enabled = (formData?.leagues || [])
      .filter((l) => l.isEnabled)
      .slice()
      .sort((a, b) => (Number(a.minVolume) || 0) - (Number(b.minVolume) || 0));

    for (let i = 0; i < enabled.length; i++) {
      const cur = enabled[i];
      const curMin = Number(cur.minVolume) || 0;
      const curMax =
        cur.maxVolume === null || cur.maxVolume === undefined || cur.maxVolume === ""
          ? null
          : Number(cur.maxVolume);

      if (curMax !== null && curMax < curMin) {
        errs.push(
          `${cur.displayName} Max Volume (${formatNaira(curMax)}) cannot be less than its Min Volume (${formatNaira(curMin)}).`
        );
      }

      if (i > 0) {
        const prev = enabled[i - 1];
        const prevMin = Number(prev.minVolume) || 0;
        const prevMax =
          prev.maxVolume === null || prev.maxVolume === undefined || prev.maxVolume === ""
            ? null
            : Number(prev.maxVolume);

        if (curMin <= prevMin) {
          errs.push(
            `${cur.displayName} Min Volume (${formatNaira(curMin)}) must be greater than ${prev.displayName} Min Volume (${formatNaira(prevMin)}).`
          );
        }
        if (prevMax !== null && prevMax >= curMin) {
          errs.push(
            `Range overlap: ${prev.displayName} Max Volume (${formatNaira(prevMax)}) is greater than or equal to ${cur.displayName} Min Volume (${formatNaira(curMin)}). Set ${prev.displayName} Max below ${formatNaira(curMin)} (e.g. ${formatNaira(Math.max(0, curMin - 1))}) or raise ${cur.displayName} Min.`
          );
        }
      }
    }
    return errs;
  }, [formData?.leagues]);

  if (!formData) {
    return (
      <Card className="card-bordered p-4 text-center">
        <Spinner color="primary" />
        <div className="fs-13px text-muted mt-2">Loading configuration data...</div>
      </Card>
    );
  }

  // Detect whether league thresholds changed from initial
  const haveLeagueThresholdsChanged = () => {
    if (!initialConfig?.leagues || !formData?.leagues) return false;
    for (const cur of formData.leagues) {
      const orig = initialConfig.leagues.find((l) => l.leagueKey === cur.leagueKey);
      if (!orig) return true;
      if (orig.minVolume !== cur.minVolume || orig.maxVolume !== cur.maxVolume) {
        return true;
      }
    }
    return false;
  };

  const handlePreSave = () => {
    if (isActiveSeason && haveLeagueThresholdsChanged()) {
      setIsReassignModalOpen(true);
    } else {
      onSave(formData, false);
    }
  };

  const handleConfirmReassign = () => {
    onSave(formData, true);
  };

  // Helper updates
  const updateScoringField = (field, val) => {
    setFormData((prev) => {
      const next = {
        ...prev,
        scoring: {
          ...prev.scoring,
          [field]: val,
        },
      };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateUtilityToggle = (key, val) => {
    setFormData((prev) => {
      const next = {
        ...prev,
        scoring: {
          ...prev.scoring,
          allowedUtilityTypes: {
            ...DEFAULT_UTILITY_TYPES,
            ...(prev.scoring?.allowedUtilityTypes || {}),
            [key]: val,
          },
        },
      };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateUserCapField = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      seasonUserCap: {
        ...prev.seasonUserCap,
        [field]: val,
      },
    }));
  };

  const updateReminderField = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        [field]: val,
      },
    }));
  };

  const applyRewardModePatch = (slot, mode) => {
    const updated = { ...slot, rewardMode: mode };
    if (mode === "cash") {
      updated.spinTickets = 0;
      updated.customPrize = "";
    } else if (mode === "spins") {
      updated.cashBonus = 0;
      updated.customPrize = "";
    } else if (mode === "both") {
      updated.customPrize = "";
    } else if (mode === "prize_cash") {
      updated.spinTickets = 0;
    } else if (mode === "prize") {
      updated.cashBonus = 0;
      updated.spinTickets = 0;
    }
    return updated;
  };

  const updateLeagueReward = (leagueIndex, rankIndex, field, val) => {
    setFormData((prev) => {
      const newLeagues = [...prev.leagues];
      const targetLeague = { ...newLeagues[leagueIndex] };
      const newRewards = [...targetLeague.rewards];
      if (field === "rewardMode") {
        newRewards[rankIndex] = applyRewardModePatch(newRewards[rankIndex], val);
      } else {
        newRewards[rankIndex] = { ...newRewards[rankIndex], [field]: val };
      }
      targetLeague.rewards = newRewards;
      newLeagues[leagueIndex] = targetLeague;
      const next = { ...prev, leagues: newLeagues };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const clearAllLeagueCash = () => {
    setFormData((prev) => {
      const nextLeagues = (prev.leagues || []).map((l) => ({
        ...l,
        rewards: (l.rewards || []).map((r) => {
          const hasSpins = (Number(r.spinTickets) || 0) > 0;
          return {
            ...r,
            cashBonus: 0,
            rewardMode: r.customPrize ? "prize" : hasSpins ? "spins" : r.rewardMode || "spins",
          };
        }),
      }));
      const next = { ...prev, leagues: nextLeagues };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateCategoryReward = (catIndex, rankIndex, field, val) => {
    setFormData((prev) => {
      const newCategories = [...prev.categories];
      const targetCat = { ...newCategories[catIndex] };
      const newSlots = [...(targetCat.rewardSlots || [])];
      if (field === "rewardMode") {
        newSlots[rankIndex] = applyRewardModePatch(newSlots[rankIndex], val);
      } else {
        newSlots[rankIndex] = { ...newSlots[rankIndex], [field]: val };
      }
      targetCat.rewardSlots = newSlots;
      newCategories[catIndex] = targetCat;
      const next = { ...prev, categories: newCategories };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const clearAllCategoryCash = () => {
    setFormData((prev) => {
      const nextCats = (prev.categories || []).map((cat) => ({
        ...cat,
        rewardSlots: (cat.rewardSlots || []).map((s) => {
          const hasSpins = (Number(s.spinTickets) || 0) > 0;
          return {
            ...s,
            cashBonus: 0,
            rewardMode: s.customPrize ? "prize" : hasSpins ? "spins" : s.rewardMode || "spins",
          };
        }),
      }));
      const next = { ...prev, categories: nextCats };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateCategoryField = (catIndex, field, val) => {
    setFormData((prev) => {
      const newCategories = [...prev.categories];
      newCategories[catIndex] = { ...newCategories[catIndex], [field]: val };
      const next = { ...prev, categories: newCategories };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const addCategoryRewardSlot = (catIndex) => {
    setFormData((prev) => {
      const newCategories = [...prev.categories];
      const targetCat = { ...newCategories[catIndex] };
      const currentSlots = targetCat.rewardSlots || [];
      const nextRank = currentSlots.length + 1;
      targetCat.rewardSlots = [
        ...currentSlots,
        { rank: nextRank, rewardMode: "both", cashBonus: 0, spinTickets: 0, customPrize: "" },
      ];
      newCategories[catIndex] = targetCat;
      const next = { ...prev, categories: newCategories };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const removeCategoryRewardSlot = (catIndex, sIdx) => {
    setFormData((prev) => {
      const newCategories = [...prev.categories];
      const targetCat = { ...newCategories[catIndex] };
      const currentSlots = [...(targetCat.rewardSlots || [])];
      currentSlots.splice(sIdx, 1);
      targetCat.rewardSlots = currentSlots.map((s, idx) => ({ ...s, rank: idx + 1 }));
      newCategories[catIndex] = targetCat;
      const next = { ...prev, categories: newCategories };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const renderRewardSlotInputs = (slot, onUpdate) => {
    const mode = inferRewardMode(slot);
    const showCash = mode === "cash" || mode === "both" || mode === "prize_cash";
    const showSpins = mode === "spins" || mode === "both";
    const showPrize = mode === "prize" || mode === "prize_cash";

    return (
      <div className="d-flex align-items-center flex-wrap gap-1">
        <select
          className="form-select form-select-sm"
          style={{ width: "120px" }}
          value={mode}
          onChange={(e) => onUpdate("rewardMode", e.target.value)}
        >
          {REWARD_MODE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {showPrize && (
          <Input
            type="text"
            className="form-control-sm"
            style={{ width: "130px" }}
            placeholder="e.g. AirPods / Gift"
            value={slot.customPrize || ""}
            onChange={(e) => onUpdate("customPrize", e.target.value)}
          />
        )}

        {showCash && (
          <div className="d-flex align-items-center gap-1">
            <span className="text-muted">₦</span>
            <Input
              type="number"
              min="0"
              className="form-control-sm p-1"
              style={{ width: "85px" }}
              value={slot.cashBonus ?? 0}
              onChange={(e) => onUpdate("cashBonus", Math.max(0, parseFloat(e.target.value) || 0))}
            />
          </div>
        )}

        {showSpins && (
          <div className="d-flex align-items-center gap-1">
            <Input
              type="number"
              min="0"
              className="form-control-sm p-1"
              style={{ width: "55px" }}
              value={slot.spinTickets ?? 0}
              onChange={(e) => onUpdate("spinTickets", Math.max(0, parseInt(e.target.value, 10) || 0))}
            />
            <span className="text-muted fs-11px">spins</span>
          </div>
        )}
      </div>
    );
  };

  const liability = liabilityData || initialConfig?.maxPayoutLiability || {};
  const topNValue = formData.scoring?.topN ?? 10;

  return (
    <div className="config-form-wrapper">
      {/* Active Season Recalc Warning Banner */}
      {isActiveSeason && requiresRecalc && (
        <Alert color="warning" className="d-flex align-items-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-2">
            <Icon name="alert-triangle" className="fs-20px text-warning flex-shrink-0" />
            <div>
              <strong>Configuration Changed — Recalculation Required!</strong>
              <div className="fs-12px mt-1">
                Scoring multipliers, whitelisted types, or league/category criteria have been modified.
                Participant scores and rankings will not reflect these changes until recalculation is executed.
              </div>
            </div>
          </div>
          {onTriggerRecalc && (
            <Button color="warning" size="sm" onClick={onTriggerRecalc} className="flex-shrink-0">
              <Icon name="play-circle" className="me-1" />
              Recalculate Season
            </Button>
          )}
        </Alert>
      )}

      {/* Full-width Main Configuration Card */}
      <Row className="g-4">
        <Col xl="12">
          <Card className="card-bordered mb-4">
            <CardBody className="p-0">
              <div className="d-flex flex-wrap align-items-center justify-content-between border-bottom px-3 pt-2 gap-2">
                <Nav tabs className="nav-tabs-mb-icon border-bottom-0">
                  <NavItem>
                    <NavLink
                      className={classnames({ active: activeSubTab === "rules" })}
                      onClick={() => setActiveSubTab("rules")}
                      style={{ cursor: "pointer" }}
                    >
                      <Icon name="setting" className="me-1" />
                      <span>Scoring & Utility Rules</span>
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={classnames({ active: activeSubTab === "leagues" })}
                      onClick={() => setActiveSubTab("leagues")}
                      style={{ cursor: "pointer" }}
                    >
                      <Icon name="growth" className="me-1" />
                      <span>Leagues ({formData.leagues?.length || 0})</span>
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={classnames({ active: activeSubTab === "categories" })}
                      onClick={() => setActiveSubTab("categories")}
                      style={{ cursor: "pointer" }}
                    >
                      <Icon name="grid" className="me-1" />
                      <span>Categories ({formData.categories?.length || 0})</span>
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={classnames({ active: activeSubTab === "reminders" })}
                      onClick={() => setActiveSubTab("reminders")}
                      style={{ cursor: "pointer" }}
                    >
                      <Icon name="mail" className="me-1" />
                      <span>Reminders & Caps</span>
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={classnames({ active: activeSubTab === "liability" })}
                      onClick={() => setActiveSubTab("liability")}
                      style={{ cursor: "pointer" }}
                    >
                      <Icon name="calc" className="me-1" />
                      <span>Max Payout Liability</span>
                      <Badge color="primary" pill className="ms-2 fs-10px">
                        {formatNaira(liability.totalEstimatedNairaLiability)}
                      </Badge>
                    </NavLink>
                  </NavItem>
                </Nav>

                {/* Compact Live Liability Indicator at the top */}
                <div className="d-flex align-items-center gap-2 pb-2 fs-12px">
                  {isLiabilityLoading && <Spinner size="sm" color="primary" />}
                  <span className="text-muted">Est. Liability:</span>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("liability")}
                    className="btn btn-sm btn-outline-primary py-1 px-2 fw-bold"
                  >
                    {formatNaira(liability.cashBonus)} cash + {(liability.spinTickets || 0).toLocaleString()} spins
                    <span className="ms-1 text-dark">({formatNaira(liability.totalEstimatedNairaLiability)})</span>
                  </button>
                </div>
              </div>

              <div className="p-3 p-md-4">
                <TabContent activeTab={activeSubTab}>
                  {/* TAB: SCORING & UTILITY RULES */}
                  <TabPane tabId="rules">
                    {/* Utility Types — clean Bootstrap 5 form-check inside properly aligned clickable cards */}
                    <div className={`p-3 rounded mb-4 ${isActiveSeason ? "recalc-highlight" : "bg-light"}`}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="mb-0 fs-14px fw-bold">Allowed Scoring Utility Types</h6>
                        {isActiveSeason && (
                          <span className="badge-recalc">Triggers Recalculation</span>
                        )}
                      </div>
                      <p className="fs-12px text-muted mb-3">
                        Only transactions matching checked utility types earn points and volume toward active seasons.
                      </p>
                      <Row className="g-3">
                        {Object.entries(formData.scoring?.allowedUtilityTypes || DEFAULT_UTILITY_TYPES).map(
                          ([key, val]) => {
                            const isChecked = Boolean(val);
                            return (
                              <Col sm="6" md="4" key={key}>
                                <label
                                  htmlFor={`util_${key}`}
                                  className={classnames(
                                    "d-flex align-items-center gap-3 bg-white px-3 py-2 rounded border w-100 mb-0",
                                    isChecked ? "border-primary bg-primary-dim" : "border-light"
                                  )}
                                  style={{ cursor: "pointer", userSelect: "none" }}
                                >
                                  <input
                                    type="checkbox"
                                    className="form-check-input m-0 flex-shrink-0"
                                    style={{ width: "18px", height: "18px", cursor: "pointer" }}
                                    id={`util_${key}`}
                                    checked={isChecked}
                                    onChange={(e) => updateUtilityToggle(key, e.target.checked)}
                                  />
                                  <span className="fw-bold text-capitalize fs-13px text-dark">
                                    {key.replace(/_/g, " ")}
                                  </span>
                                </label>
                              </Col>
                            );
                          }
                        )}
                      </Row>
                    </div>

                    {/* Multipliers & Amounts */}
                    <Row className="g-3 mb-4">
                      <Col md="4">
                        <div className={`p-3 border rounded h-100 ${isActiveSeason ? "recalc-highlight" : ""}`}>
                          <div className="d-flex justify-content-between mb-1">
                            <Label className="form-label fs-12px fw-bold mb-0">Points Multiplier</Label>
                            {isActiveSeason && <span className="badge-recalc">Triggers Recalc</span>}
                          </div>
                          <Input
                            type="number"
                            step="0.0001"
                            min="0.0001"
                            max="1000"
                            value={formData.scoring?.pointsMultiplier ?? 0.01}
                            onChange={(e) => updateScoringField("pointsMultiplier", parseFloat(e.target.value) || 0)}
                          />
                          <span className="fs-11px text-muted d-block mt-1">
                            e.g. 0.01 = 1 point per ₦100 spent (rounded down).
                          </span>
                        </div>
                      </Col>

                      <Col md="4">
                        <div className={`p-3 border rounded h-100 ${isActiveSeason ? "recalc-highlight" : ""}`}>
                          <div className="d-flex justify-content-between mb-1">
                            <Label className="form-label fs-12px fw-bold mb-0">Min Transaction Amount (₦)</Label>
                            {isActiveSeason && <span className="badge-recalc">Triggers Recalc</span>}
                          </div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.scoring?.minTransactionAmount ?? 100}
                            onChange={(e) =>
                              updateScoringField("minTransactionAmount", parseFloat(e.target.value) || 0)
                            }
                          />
                          <span className="fs-11px text-muted d-block mt-1">
                            Minimum spend to qualify for transaction counts & points.
                          </span>
                        </div>
                      </Col>

                      <Col md="4">
                        <div className="p-3 border rounded h-100">
                          <Label className="form-label fs-12px fw-bold mb-1">Spin Ticket Naira Value (₦)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.scoring?.spinTicketNairaValue ?? 500}
                            onChange={(e) =>
                              updateScoringField("spinTicketNairaValue", parseFloat(e.target.value) || 0)
                            }
                          />
                          <span className="fs-11px text-muted d-block mt-1">
                            Used in Max Payout Liability calculation & user cap evaluation.
                          </span>
                        </div>
                      </Col>
                    </Row>

                    {/* Display Size & Monthly Auto-Start (at bottom of Rules) */}
                    <Row className="g-3">
                      <Col md="6">
                        <div className="p-3 border rounded bg-light h-100">
                          <Label className="form-label fs-12px fw-bold mb-1">
                            Leaderboard Top-N Display Size
                          </Label>
                          <div className="d-flex flex-wrap gap-2 mb-2">
                            {[10, 30, 50, 60].map((preset) => (
                              <Button
                                key={preset}
                                type="button"
                                size="sm"
                                color={topNValue === preset ? "primary" : "light"}
                                className="border"
                                onClick={() => updateScoringField("topN", preset)}
                              >
                                Top {preset}
                              </Button>
                            ))}
                            <Input
                              type="number"
                              min="1"
                              max="100"
                              className="form-control-sm"
                              style={{ width: "90px" }}
                              value={topNValue}
                              onChange={(e) =>
                                updateScoringField(
                                  "topN",
                                  Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 10))
                                )
                              }
                            />
                          </div>
                          <span className="fs-11px text-muted">
                            Number of top ranked participants displayed on the user leaderboard.
                          </span>
                        </div>
                      </Col>

                      <Col md="6">
                        <div className="p-3 border rounded bg-light h-100 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <Label className="form-label fs-12px fw-bold mb-0" htmlFor="autoCreateMonthlyToggle">
                                Auto-Start Next Monthly Season
                              </Label>
                              <div className="form-check form-switch m-0">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  id="autoCreateMonthlyToggle"
                                  style={{ cursor: "pointer" }}
                                  checked={Boolean(formData.autoCreateNextMonthlySeason)}
                                  onChange={(e) =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      autoCreateNextMonthlySeason: e.target.checked,
                                    }))
                                  }
                                />
                              </div>
                            </div>
                            <span className="fs-11px text-muted">
                              When enabled, concluding an active season automatically launches the next season
                              starting immediately after the end date.
                            </span>
                          </div>
                        </div>
                      </Col>
                    </Row>
                  </TabPane>

                  {/* TAB: LEAGUES */}
                  <TabPane tabId="leagues">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <span className="fs-12px text-muted">
                        Set Min/Max spend thresholds, minimum players needed to unlock prizes, and rank rewards.
                      </span>
                      <div className="d-flex align-items-center gap-2">
                        {isActiveSeason && (
                          <span className="badge-recalc">Threshold changes require confirmation</span>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          color="light"
                          className="border"
                          onClick={clearAllLeagueCash}
                        >
                          Clear League Cash to ₦0
                        </Button>
                      </div>
                    </div>

                    {leagueValidationErrors.length > 0 && (
                      <Alert color="danger" className="fs-12px mb-3">
                        <div className="fw-bold mb-1">
                          <Icon name="alert-circle" className="me-1" />
                          Please fix the following league range issue(s) before saving:
                        </div>
                        <ul className="mb-0 ps-3">
                          {leagueValidationErrors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </Alert>
                    )}

                    <div className="table-responsive">
                      <Table className="table-bordered table-condensed fs-12px">
                        <thead className="table-light">
                          <tr>
                            <th style={{ minWidth: "130px" }}>League</th>
                            <th style={{ width: "130px" }}>Min Volume (₦)</th>
                            <th style={{ width: "130px" }}>Max Volume (₦)</th>
                            <th style={{ width: "110px" }}>Min. Players</th>
                            <th style={{ width: "65px" }} className="text-center">
                              Active
                            </th>
                            <th style={{ minWidth: "360px" }}>Rewards (Rank 1 / 2 / 3)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.leagues?.map((league, lIdx) => (
                            <tr key={league.leagueKey}>
                              <td className="fw-bold">{league.displayName}</td>
                              <td>
                                <Input
                                  type="number"
                                  min="0"
                                  className="form-control-sm"
                                  value={league.minVolume}
                                  onChange={(e) => {
                                    const val = Math.max(0, parseFloat(e.target.value) || 0);
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], minVolume: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td>
                                <Input
                                  type="number"
                                  min="0"
                                  className="form-control-sm"
                                  placeholder="No Limit"
                                  value={league.maxVolume ?? ""}
                                  onChange={(e) => {
                                    const val =
                                      e.target.value === "" ? null : Math.max(0, parseFloat(e.target.value) || 0);
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], maxVolume: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td>
                                <Input
                                  type="number"
                                  min="1"
                                  className="form-control-sm"
                                  value={league.minParticipants}
                                  onChange={(e) => {
                                    const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], minParticipants: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td className="text-center">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  style={{ cursor: "pointer" }}
                                  checked={Boolean(league.isEnabled)}
                                  onChange={(e) => {
                                    const val = e.target.checked;
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], isEnabled: val };
                                      const next = { ...prev, leagues: nextL };
                                      triggerLiabilityPreview(next);
                                      return next;
                                    });
                                  }}
                                />
                              </td>
                              <td>
                                {league.rewards?.map((r, rIdx) => (
                                  <div key={r.rank} className="d-flex align-items-center gap-2 mb-1">
                                    <span className="badge bg-light text-dark">#{r.rank}</span>
                                    {renderRewardSlotInputs(r, (field, val) =>
                                      updateLeagueReward(lIdx, rIdx, field, val)
                                    )}
                                  </div>
                                ))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </TabPane>

                  {/* TAB: CATEGORIES */}
                  <TabPane tabId="categories">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <span className="fs-12px text-muted">
                        Configure category definitions, criteria, minimum players required, and rank rewards.
                      </span>
                      <div className="d-flex align-items-center gap-2">
                        {isActiveSeason && <span className="badge-recalc">Triggers Recalculation</span>}
                        <Button
                          type="button"
                          size="sm"
                          color="light"
                          className="border"
                          onClick={clearAllCategoryCash}
                        >
                          Clear Category Cash to ₦0
                        </Button>
                      </div>
                    </div>

                    <div className="table-responsive">
                      <Table className="table-bordered table-condensed fs-12px">
                        <thead className="table-light">
                          <tr>
                            <th style={{ minWidth: "160px" }}>Category Name & Key</th>
                            <th style={{ minWidth: "145px" }}>Utility & Network</th>
                            <th style={{ minWidth: "150px" }}>Parent & Min. Players</th>
                            <th style={{ minWidth: "135px" }}>Ranking & Scope</th>
                            <th style={{ width: "60px" }} className="text-center">
                              Active
                            </th>
                            <th style={{ minWidth: "360px" }}>Rewards (Mode / Prize / Cash / Spins)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.categories?.map((cat, cIdx) => (
                            <tr key={cat.categoryKey}>
                              <td>
                                <Input
                                  type="text"
                                  className="form-control-sm mb-1 fw-bold"
                                  value={cat.displayName}
                                  onChange={(e) => updateCategoryField(cIdx, "displayName", e.target.value)}
                                />
                                <div className="fs-11px text-muted font-monospace">{cat.categoryKey}</div>
                              </td>
                              <td>
                                <div className="mb-1">
                                  <Label className="form-label fs-11px mb-0 text-muted">Utility Type</Label>
                                  <Input
                                    type="select"
                                    className="form-select-sm"
                                    value={cat.utilityType || ""}
                                    onChange={(e) =>
                                      updateCategoryField(cIdx, "utilityType", e.target.value || null)
                                    }
                                  >
                                    <option value="">All Utilities</option>
                                    <option value="airtime">Airtime</option>
                                    <option value="data">Data</option>
                                    <option value="cable">Cable TV</option>
                                    <option value="electricity">Electricity</option>
                                    <option value="airtime_epin">Airtime EPIN</option>
                                    <option value="education">Education</option>
                                  </Input>
                                </div>
                                <div>
                                  <Label className="form-label fs-11px mb-0 text-muted">Network Filter</Label>
                                  <Input
                                    type="select"
                                    className="form-select-sm"
                                    value={cat.networkFilter || ""}
                                    onChange={(e) =>
                                      updateCategoryField(cIdx, "networkFilter", e.target.value || null)
                                    }
                                  >
                                    <option value="">All Networks (None)</option>
                                    <option value="mtn">MTN</option>
                                    <option value="airtel">Airtel</option>
                                    <option value="glo_9mobile">GLO / 9mobile</option>
                                  </Input>
                                </div>
                              </td>
                              <td>
                                <div className="mb-1">
                                  <Label className="form-label fs-11px mb-0 text-muted">Parent Category</Label>
                                  <Input
                                    type="select"
                                    className="form-select-sm"
                                    value={cat.parentCategoryKey || ""}
                                    onChange={(e) =>
                                      updateCategoryField(cIdx, "parentCategoryKey", e.target.value || null)
                                    }
                                  >
                                    <option value="">None (Root Category)</option>
                                    {formData.categories
                                      .filter((other) => other.categoryKey !== cat.categoryKey)
                                      .map((other) => (
                                        <option key={other.categoryKey} value={other.categoryKey}>
                                          {other.displayName}
                                        </option>
                                      ))}
                                  </Input>
                                </div>
                                <div>
                                  <Label className="form-label fs-11px mb-0 text-muted">
                                    Min. Players Required
                                  </Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    className="form-control-sm"
                                    value={cat.minParticipants || 1}
                                    onChange={(e) =>
                                      updateCategoryField(
                                        cIdx,
                                        "minParticipants",
                                        Math.max(1, parseInt(e.target.value, 10) || 1)
                                      )
                                    }
                                  />
                                </div>
                              </td>
                              <td>
                                <div className="mb-1">
                                  <Label className="form-label fs-11px mb-0 text-muted">Rank By</Label>
                                  <Input
                                    type="select"
                                    className="form-select-sm"
                                    value={cat.rankBy || "points"}
                                    onChange={(e) => updateCategoryField(cIdx, "rankBy", e.target.value)}
                                  >
                                    <option value="points">Points</option>
                                    <option value="count">Count (Tx Count)</option>
                                    <option value="volume">Volume (₦)</option>
                                  </Input>
                                </div>
                                <div>
                                  <Label className="form-label fs-11px mb-0 text-muted">Reward Scope</Label>
                                  <Input
                                    type="select"
                                    className="form-select-sm"
                                    value={cat.rewardScope || "per_league"}
                                    onChange={(e) => updateCategoryField(cIdx, "rewardScope", e.target.value)}
                                  >
                                    <option value="per_league">Per League</option>
                                    <option value="platform_wide">Platform Wide</option>
                                  </Input>
                                </div>
                              </td>
                              <td className="text-center">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  style={{ cursor: "pointer" }}
                                  checked={Boolean(cat.isEnabled)}
                                  onChange={(e) => updateCategoryField(cIdx, "isEnabled", e.target.checked)}
                                />
                              </td>
                              <td>
                                {cat.rewardSlots?.map((slot, sIdx) => (
                                  <div key={slot.rank} className="d-flex align-items-center gap-2 mb-1">
                                    <span className="badge bg-light text-dark">#{slot.rank}</span>
                                    {renderRewardSlotInputs(slot, (field, val) =>
                                      updateCategoryReward(cIdx, sIdx, field, val)
                                    )}
                                    {cat.rewardSlots.length > 1 && (
                                      <Button
                                        close
                                        size="sm"
                                        className="fs-10px text-danger"
                                        onClick={() => removeCategoryRewardSlot(cIdx, sIdx)}
                                        title="Remove rank slot"
                                      />
                                    )}
                                  </div>
                                ))}
                                <Button
                                  color="link"
                                  size="sm"
                                  className="p-0 fs-11px text-primary mt-1"
                                  onClick={() => addCategoryRewardSlot(cIdx)}
                                >
                                  + Add Rank Slot
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </TabPane>

                  {/* TAB: REMINDERS & CAPS */}
                  <TabPane tabId="reminders">
                    {/* Per-Season User Caps */}
                    <div className="p-3 bg-light rounded mb-4">
                      <h6 className="fs-13px fw-bold mb-2">Per-Season User Protection Caps</h6>
                      <p className="fs-12px text-muted mb-3">
                        Maximum cash bonus and spin tickets a single user account can win in this season.
                      </p>
                      <Row className="g-3">
                        <Col sm="4">
                          <Label className="form-label fs-12px fw-bold">Max Cash Bonus (₦)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.seasonUserCap?.maxCashBonus ?? 50000}
                            onChange={(e) =>
                              updateUserCapField("maxCashBonus", Math.max(0, parseFloat(e.target.value) || 0))
                            }
                          />
                        </Col>
                        <Col sm="4">
                          <Label className="form-label fs-12px fw-bold">Max Spin Tickets</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.seasonUserCap?.maxSpinTickets ?? 3}
                            onChange={(e) =>
                              updateUserCapField("maxSpinTickets", Math.max(0, parseInt(e.target.value, 10) || 0))
                            }
                          />
                        </Col>
                        <Col sm="4">
                          <Label className="form-label fs-12px fw-bold">Max Equivalent Value (₦)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.seasonUserCap?.maxTotalEquivalentValue ?? 51500}
                            onChange={(e) =>
                              updateUserCapField(
                                "maxTotalEquivalentValue",
                                Math.max(0, parseFloat(e.target.value) || 0)
                              )
                            }
                          />
                        </Col>
                      </Row>
                    </div>

                    {/* Admin Reminders */}
                    <div className="p-3 border rounded">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="fs-13px fw-bold mb-0">Admin Payout Reminders & Escalations</h6>
                        <div className="form-check form-switch m-0">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id="remindersToggle"
                            style={{ cursor: "pointer" }}
                            checked={Boolean(formData.reminders?.enabled)}
                            onChange={(e) => updateReminderField("enabled", e.target.checked)}
                          />
                          <Label className="form-check-label fs-12px" htmlFor="remindersToggle">
                            Enabled
                          </Label>
                        </div>
                      </div>
                      <p className="fs-12px text-muted mb-3">
                        Reminders are sent strictly to configured admin email lists to review and disburse closed
                        seasons.
                      </p>

                      <Row className="g-3 mb-3">
                        <Col sm="3">
                          <Label className="form-label fs-12px">Heads-up (days before)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={formData.reminders?.headsUpDaysBeforeEnd || 3}
                            onChange={(e) =>
                              updateReminderField("headsUpDaysBeforeEnd", parseInt(e.target.value, 10) || 1)
                            }
                          />
                        </Col>
                        <Col sm="3">
                          <Label className="form-label fs-12px">Overdue Warning (hours)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={formData.reminders?.overdueHoursWarning || 12}
                            onChange={(e) =>
                              updateReminderField("overdueHoursWarning", parseInt(e.target.value, 10) || 1)
                            }
                          />
                        </Col>
                        <Col sm="3">
                          <Label className="form-label fs-12px">Recurring Overdue (hours)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={formData.reminders?.recurringOverdueHours || 6}
                            onChange={(e) =>
                              updateReminderField("recurringOverdueHours", parseInt(e.target.value, 10) || 1)
                            }
                          />
                        </Col>
                        <Col sm="3">
                          <Label className="form-label fs-12px">Escalation (hours)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={formData.reminders?.escalationHours || 36}
                            onChange={(e) =>
                              updateReminderField("escalationHours", parseInt(e.target.value, 10) || 1)
                            }
                          />
                        </Col>
                      </Row>

                      <Alert color="info" className="fs-12px mt-3 mb-0">
                        <Icon name="info" className="me-1" />
                        <strong>System Alert Recipients:</strong> Reminder emails go to the administrators who
                        receive system alerts (Super Admins, managed under Admin Management).
                      </Alert>
                    </div>
                  </TabPane>

                  {/* TAB: MAX PAYOUT LIABILITY (Moved to Top Tab so tables have full width) */}
                  <TabPane tabId="liability">
                    <Row className="g-3 mb-4">
                      <Col md="4">
                        <div className="p-3 bg-light rounded text-center border h-100">
                          <div className="fs-24px fw-bold text-primary">
                            {formatNaira(liability.totalEstimatedNairaLiability)}
                          </div>
                          <div className="fs-12px text-muted mt-1">Total Estimated Naira Liability</div>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="p-3 bg-white rounded text-center border h-100">
                          <div className="fs-22px fw-bold text-dark">
                            {formatNaira(liability.cashBonus)}
                          </div>
                          <div className="fs-12px text-muted mt-1">Total Cash Bonus Pool</div>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="p-3 bg-white rounded text-center border h-100">
                          <div className="fs-22px fw-bold text-info">
                            {(liability.spinTickets || 0).toLocaleString()}
                          </div>
                          <div className="fs-12px text-muted mt-1">Total Spin Tickets</div>
                        </div>
                      </Col>
                    </Row>

                    <Row className="g-4">
                      <Col md="6">
                        <div className="border rounded p-3 bg-white h-100">
                          <div className="fw-bold fs-13px mb-2 text-dark">League Liability Breakdown</div>
                          {(liability.leaguePayoutBreakdown || []).length === 0 ? (
                            <p className="fs-12px text-muted mb-0">No active leagues enabled.</p>
                          ) : (
                            liability.leaguePayoutBreakdown.map((l) => (
                              <div
                                key={l.leagueKey}
                                className="d-flex justify-content-between py-2 border-bottom fs-12px"
                              >
                                <span>{l.displayName}</span>
                                <span className="fw-bold">
                                  {formatNaira(l.maxCashBonus)} + {l.maxSpinTickets} spins
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </Col>

                      <Col md="6">
                        <div className="border rounded p-3 bg-white h-100">
                          <div className="fw-bold fs-13px mb-2 text-dark">Category Liability Breakdown</div>
                          {(liability.categoryPayoutBreakdown || []).length === 0 ? (
                            <p className="fs-12px text-muted mb-0">No active categories enabled.</p>
                          ) : (
                            liability.categoryPayoutBreakdown.map((c) => (
                              <div
                                key={c.categoryKey}
                                className="d-flex justify-content-between py-2 border-bottom fs-12px"
                              >
                                <span className="text-truncate" style={{ maxWidth: "240px" }}>
                                  {c.displayName}
                                  <span className="text-muted ms-1">
                                    ({c.rewardScope === "per_league" ? "per league" : "platform"})
                                  </span>
                                </span>
                                <span className="fw-bold">
                                  {formatNaira(c.maxCashBonus)} + {c.maxSpinTickets} spins
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </Col>
                    </Row>
                  </TabPane>
                </TabContent>
              </div>

              {/* Form Footer Action */}
              <div className="p-3 bg-light border-top d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span className="fs-12px text-muted">
                  {isActiveSeason
                    ? "Editing active season configuration copy."
                    : "Editing default template used to initialize new seasons."}
                </span>
                <Button
                  color="primary"
                  onClick={handlePreSave}
                  disabled={isSaving || leagueValidationErrors.length > 0}
                >
                  {isSaving ? <Spinner size="sm" /> : <Icon name="check" className="me-1" />}
                  <span>{isActiveSeason ? "Save Season Config" : "Save Default Template"}</span>
                </Button>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* League Reassignment Typed Confirmation Modal */}
      <ReassignLeaguesModal
        isOpen={isReassignModalOpen}
        toggle={() => setIsReassignModalOpen(false)}
        onConfirm={handleConfirmReassign}
        isSubmitting={isSaving}
      />
    </div>
  );
};

export default ConfigForm;
