import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Card,
  CardBody,
  Row,
  Col,
  Button,
  Spinner,
  Alert,
  FormGroup,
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
  const [activeSubTab, setActiveSubTab] = useState("rules"); // "rules" | "leagues" | "categories" | "reminders"
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [reminderErrors, setReminderErrors] = useState({});

  const { mutate: previewLiability, data: liabilityData, isLoading: isLiabilityLoading } =
    usePreviewLiability();

  // Initialize form state
  useEffect(() => {
    if (initialConfig) {
      setFormData(JSON.parse(JSON.stringify(initialConfig)));
      previewLiability(initialConfig);
    }
  }, [initialConfig]);

  // Debounced live liability recalculation on form changes
  const debounceTimerRef = useRef(null);
  const triggerLiabilityPreview = (updated) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      previewLiability(updated);
    }, 400);
  };

  if (!formData) {
    return (
      <Card className="card-bordered p-4 text-center">
        <Spinner color="primary" />
        <div className="fs-13px text-muted mt-2">Loading configuration data...</div>
      </Card>
    );
  }

  // Validate admin reminder recipients when reminders are enabled
  const validateReminders = () => {
    if (!formData.reminders?.enabled) {
      setReminderErrors({});
      return true;
    }
    const recipients = formData.reminders?.adminRecipients || [];
    if (!Array.isArray(recipients) || recipients.length === 0) {
      setReminderErrors({
        adminRecipients: "When reminders are enabled, at least one admin recipient email is required.",
      });
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const email of recipients) {
      if (!email || !emailRegex.test(email.trim())) {
        setReminderErrors({
          adminRecipients: `Invalid admin recipient email format: '${email}'`,
        });
        return false;
      }
    }
    setReminderErrors({});
    return true;
  };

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
    if (!validateReminders()) {
      setActiveSubTab("reminders");
      return;
    }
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
            ...prev.scoring?.allowedUtilityTypes,
            [key]: val,
          },
        },
      };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateUserCapField = (field, val) => {
    setFormData((prev) => {
      const next = {
        ...prev,
        seasonUserCap: {
          ...prev.seasonUserCap,
          [field]: val,
        },
      };
      return next;
    });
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

  const updateLeagueReward = (leagueIndex, rankIndex, field, val) => {
    setFormData((prev) => {
      const newLeagues = [...prev.leagues];
      const targetLeague = { ...newLeagues[leagueIndex] };
      const newRewards = [...targetLeague.rewards];
      newRewards[rankIndex] = { ...newRewards[rankIndex], [field]: val };
      targetLeague.rewards = newRewards;
      newLeagues[leagueIndex] = targetLeague;
      const next = { ...prev, leagues: newLeagues };
      triggerLiabilityPreview(next);
      return next;
    });
  };

  const updateCategoryReward = (catIndex, rankIndex, field, val) => {
    setFormData((prev) => {
      const newCategories = [...prev.categories];
      const targetCat = { ...newCategories[catIndex] };
      const newSlots = [...(targetCat.rewardSlots || [])];
      newSlots[rankIndex] = { ...newSlots[rankIndex], [field]: val };
      targetCat.rewardSlots = newSlots;
      newCategories[catIndex] = targetCat;
      const next = { ...prev, categories: newCategories };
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
      targetCat.rewardSlots = [...currentSlots, { rank: nextRank, cashBonus: 0, spinTickets: 0 }];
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

  const liability = liabilityData || initialConfig?.maxPayoutLiability || {};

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

      <Row className="g-4">
        {/* Main Configuration Tabs */}
        <Col xl="8">
          <Card className="card-bordered mb-4">
            <CardBody className="p-0">
              <Nav tabs className="nav-tabs-mb-icon px-3 pt-3 border-bottom">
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
              </Nav>

              <div className="p-3">
                <TabContent activeTab={activeSubTab}>
                  {/* TAB: SCORING & UTILITY RULES */}
                  <TabPane tabId="rules">
                    {/* Utility Types */}
                    <div className={`p-3 rounded mb-4 ${isActiveSeason ? "recalc-highlight" : "bg-light"}`}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="mb-0 fs-14px fw-bold">Allowed Scoring Utility Types</h6>
                        {isActiveSeason && (
                          <span className="badge-recalc">Triggers Recalculation</span>
                        )}
                      </div>
                      <p className="fs-12px text-muted mb-3">
                        Only transactions matching enabled utility types contribute points and volume toward active seasons.
                      </p>
                      <Row className="g-3">
                        {Object.entries(formData.scoring?.allowedUtilityTypes || {}).map(([key, val]) => (
                          <Col sm="4" key={key}>
                            <div className="custom-control custom-checkbox bg-white p-2 border rounded">
                              <Input
                                type="checkbox"
                                className="custom-control-input"
                                id={`util_${key}`}
                                checked={Boolean(val)}
                                onChange={(e) => updateUtilityToggle(key, e.target.checked)}
                              />
                              <Label className="custom-control-label fw-bold text-capitalize fs-12px" htmlFor={`util_${key}`}>
                                {key.replace(/_/g, " ")}
                              </Label>
                            </div>
                          </Col>
                        ))}
                      </Row>
                    </div>

                    {/* Multipliers & Amounts */}
                    <Row className="g-3">
                      <Col md="6">
                        <div className={`p-2 rounded ${isActiveSeason ? "recalc-highlight" : ""}`}>
                          <div className="d-flex justify-content-between">
                            <Label className="form-label fs-12px fw-bold">Points Multiplier</Label>
                            {isActiveSeason && <span className="badge-recalc">Triggers Recalc</span>}
                          </div>
                          <Input
                            type="number"
                            step="0.0001"
                            min="0.0001"
                            max="1000"
                            value={formData.scoring?.pointsMultiplier || 0.01}
                            onChange={(e) => updateScoringField("pointsMultiplier", parseFloat(e.target.value) || 0)}
                          />
                          <span className="fs-11px text-muted">
                            e.g. 0.01 = 1 point per ₦100 spent (Math.floor).
                          </span>
                        </div>
                      </Col>

                      <Col md="6">
                        <div className={`p-2 rounded ${isActiveSeason ? "recalc-highlight" : ""}`}>
                          <div className="d-flex justify-content-between">
                            <Label className="form-label fs-12px fw-bold">Min Transaction Amount (₦)</Label>
                            {isActiveSeason && <span className="badge-recalc">Triggers Recalc</span>}
                          </div>
                          <Input
                            type="number"
                            min="0"
                            value={formData.scoring?.minTransactionAmount || 100}
                            onChange={(e) => updateScoringField("minTransactionAmount", parseFloat(e.target.value) || 0)}
                          />
                          <span className="fs-11px text-muted">
                            Minimum spend to qualify for transaction counts & points.
                          </span>
                        </div>
                      </Col>

                      <Col md="6">
                        <div className="p-2">
                          <Label className="form-label fs-12px fw-bold">Spin Ticket Naira Value (₦)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.scoring?.spinTicketNairaValue || 500}
                            onChange={(e) => updateScoringField("spinTicketNairaValue", parseFloat(e.target.value) || 0)}
                          />
                          <span className="fs-11px text-muted">
                            Used in Max Payout Liability calculation & user cap evaluation.
                          </span>
                        </div>
                      </Col>

                      <Col md="6">
                        <div className="p-2">
                          <Label className="form-label fs-12px fw-bold">Leaderboard Top-N Display Size</Label>
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            value={formData.scoring?.topN || 10}
                            onChange={(e) => updateScoringField("topN", parseInt(e.target.value) || 10)}
                          />
                          <span className="fs-11px text-muted">
                            Number of top ranked participants displayed to users.
                          </span>
                        </div>
                      </Col>
                    </Row>
                  </TabPane>

                  {/* TAB: LEAGUES */}
                  <TabPane tabId="leagues">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fs-12px text-muted">
                        Configure volume tier thresholds, participant quorums, and rank prizes.
                      </span>
                      {isActiveSeason && <span className="badge-recalc">Threshold changes require confirmation</span>}
                    </div>

                    <div className="table-responsive">
                      <Table className="table-bordered table-condensed fs-12px">
                        <thead className="table-light">
                          <tr>
                            <th>League</th>
                            <th>Min Volume (₦)</th>
                            <th>Max Volume (₦)</th>
                            <th>Min Quorum</th>
                            <th>Active</th>
                            <th>Prizes (Rank 1 / 2 / 3)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.leagues?.map((league, lIdx) => (
                            <tr key={league.leagueKey}>
                              <td className="fw-bold">{league.displayName}</td>
                              <td style={{ width: "120px" }}>
                                <Input
                                  type="number"
                                  className="form-control-sm"
                                  value={league.minVolume}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value) || 0;
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], minVolume: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td style={{ width: "120px" }}>
                                <Input
                                  type="number"
                                  className="form-control-sm"
                                  placeholder="No Limit"
                                  value={league.maxVolume ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value === "" ? null : parseFloat(e.target.value) || 0;
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], maxVolume: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td style={{ width: "80px" }}>
                                <Input
                                  type="number"
                                  className="form-control-sm"
                                  value={league.minParticipants}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value) || 1;
                                    setFormData((prev) => {
                                      const nextL = [...prev.leagues];
                                      nextL[lIdx] = { ...nextL[lIdx], minParticipants: val };
                                      return { ...prev, leagues: nextL };
                                    });
                                  }}
                                />
                              </td>
                              <td className="text-center" style={{ width: "60px" }}>
                                <Input
                                  type="checkbox"
                                  checked={league.isEnabled}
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
                                  <div key={r.rank} className="d-flex align-items-center gap-1 mb-1">
                                    <span className="badge bg-light text-dark me-1">#{r.rank}</span>
                                    <span>₦</span>
                                    <Input
                                      type="number"
                                      className="form-control-sm p-1"
                                      style={{ width: "80px" }}
                                      value={r.cashBonus}
                                      onChange={(e) =>
                                        updateLeagueReward(lIdx, rIdx, "cashBonus", parseFloat(e.target.value) || 0)
                                      }
                                    />
                                    <span className="ms-1">+</span>
                                    <Input
                                      type="number"
                                      className="form-control-sm p-1"
                                      style={{ width: "50px" }}
                                      value={r.spinTickets}
                                      onChange={(e) =>
                                        updateLeagueReward(lIdx, rIdx, "spinTickets", parseInt(e.target.value) || 0)
                                      }
                                    />
                                    <span className="text-muted fs-11px">spins</span>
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
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fs-12px text-muted">
                        Configure category definitions, criteria, hierarchy, participant quorums, and prizes.
                      </span>
                      {isActiveSeason && <span className="badge-recalc">Triggers Recalculation</span>}
                    </div>

                    <div className="table-responsive">
                      <Table className="table-bordered table-condensed fs-12px">
                        <thead className="table-light">
                          <tr>
                            <th style={{ minWidth: "150px" }}>Category Name & Key</th>
                            <th style={{ minWidth: "140px" }}>Utility & Network</th>
                            <th style={{ minWidth: "140px" }}>Parent & Quorum</th>
                            <th style={{ minWidth: "130px" }}>Ranking & Scope</th>
                            <th style={{ width: "50px" }} className="text-center">Active</th>
                            <th style={{ minWidth: "220px" }}>Prizes (Rank Cash / Spins)</th>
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
                                    onChange={(e) => updateCategoryField(cIdx, "utilityType", e.target.value || null)}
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
                                    onChange={(e) => updateCategoryField(cIdx, "networkFilter", e.target.value || null)}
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
                                    onChange={(e) => updateCategoryField(cIdx, "parentCategoryKey", e.target.value || null)}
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
                                  <Label className="form-label fs-11px mb-0 text-muted">Min Quorum</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    className="form-control-sm"
                                    value={cat.minParticipants || 1}
                                    onChange={(e) => updateCategoryField(cIdx, "minParticipants", parseInt(e.target.value) || 1)}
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
                                <Input
                                  type="checkbox"
                                  checked={cat.isEnabled}
                                  onChange={(e) => updateCategoryField(cIdx, "isEnabled", e.target.checked)}
                                />
                              </td>
                              <td>
                                {cat.rewardSlots?.map((slot, sIdx) => (
                                  <div key={slot.rank} className="d-flex align-items-center gap-1 mb-1">
                                    <span className="badge bg-light text-dark">#{slot.rank}</span>
                                    <span>₦</span>
                                    <Input
                                      type="number"
                                      className="form-control-sm p-1"
                                      style={{ width: "75px" }}
                                      value={slot.cashBonus}
                                      onChange={(e) =>
                                        updateCategoryReward(cIdx, sIdx, "cashBonus", parseFloat(e.target.value) || 0)
                                      }
                                    />
                                    <span className="ms-1">+</span>
                                    <Input
                                      type="number"
                                      className="form-control-sm p-1"
                                      style={{ width: "50px" }}
                                      value={slot.spinTickets}
                                      onChange={(e) =>
                                        updateCategoryReward(cIdx, sIdx, "spinTickets", parseInt(e.target.value) || 0)
                                      }
                                    />
                                    <span className="text-muted fs-11px me-1">spins</span>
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
                            value={formData.seasonUserCap?.maxCashBonus || 50000}
                            onChange={(e) => updateUserCapField("maxCashBonus", parseFloat(e.target.value) || 0)}
                          />
                        </Col>
                        <Col sm="4">
                          <Label className="form-label fs-12px fw-bold">Max Spin Tickets</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.seasonUserCap?.maxSpinTickets || 3}
                            onChange={(e) => updateUserCapField("maxSpinTickets", parseInt(e.target.value) || 0)}
                          />
                        </Col>
                        <Col sm="4">
                          <Label className="form-label fs-12px fw-bold">Max Equivalent Value (₦)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.seasonUserCap?.maxTotalEquivalentValue || 51500}
                            onChange={(e) =>
                              updateUserCapField("maxTotalEquivalentValue", parseFloat(e.target.value) || 0)
                            }
                          />
                        </Col>
                      </Row>
                    </div>

                    {/* Admin Reminders */}
                    <div className="p-3 border rounded">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="fs-13px fw-bold mb-0">Admin Payout Reminders & Escalations</h6>
                        <div className="custom-control custom-switch">
                          <Input
                            type="checkbox"
                            className="custom-control-input"
                            id="remindersToggle"
                            checked={Boolean(formData.reminders?.enabled)}
                            onChange={(e) => updateReminderField("enabled", e.target.checked)}
                          />
                          <Label className="custom-control-label" htmlFor="remindersToggle">
                            Enabled
                          </Label>
                        </div>
                      </div>
                      <p className="fs-12px text-muted mb-3">
                        Reminders are sent strictly to configured admin email lists to review and disburse closed seasons.
                      </p>

                      <Row className="g-3 mb-3">
                        <Col sm="3">
                          <Label className="form-label fs-12px">Heads-up (days before)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={formData.reminders?.headsUpDaysBeforeEnd || 3}
                            onChange={(e) =>
                              updateReminderField("headsUpDaysBeforeEnd", parseInt(e.target.value) || 1)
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
                              updateReminderField("overdueHoursWarning", parseInt(e.target.value) || 1)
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
                              updateReminderField("recurringOverdueHours", parseInt(e.target.value) || 1)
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
                              updateReminderField("escalationHours", parseInt(e.target.value) || 1)
                            }
                          />
                        </Col>
                      </Row>

                      <FormGroup className="mb-3">
                        <Label className="form-label fs-12px">
                          Admin Reminder Recipients (comma separated)
                          {formData.reminders?.enabled && <span className="text-danger ms-1">*</span>}
                        </Label>
                        <Input
                          type="text"
                          invalid={Boolean(reminderErrors.adminRecipients)}
                          placeholder="admin1@paymint.com, admin2@paymint.com"
                          value={(formData.reminders?.adminRecipients || []).join(", ")}
                          onChange={(e) => {
                            const list = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            updateReminderField("adminRecipients", list);
                            if (reminderErrors.adminRecipients) {
                              setReminderErrors({});
                            }
                          }}
                        />
                        {reminderErrors.adminRecipients && (
                          <div className="invalid-feedback d-block">
                            {reminderErrors.adminRecipients}
                          </div>
                        )}
                      </FormGroup>

                      <FormGroup>
                        <Label className="form-label fs-12px">Escalation Recipients (comma separated)</Label>
                        <Input
                          type="text"
                          placeholder="lead@paymint.com, cto@paymint.com"
                          value={(formData.reminders?.escalationRecipients || []).join(", ")}
                          onChange={(e) => {
                            const list = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            updateReminderField("escalationRecipients", list);
                          }}
                        />
                      </FormGroup>
                    </div>
                  </TabPane>
                </TabContent>
              </div>

              {/* Form Footer Action */}
              <div className="p-3 bg-light border-top d-flex justify-content-between align-items-center">
                <span className="fs-12px text-muted">
                  {isActiveSeason
                    ? "Editing active season configuration copy."
                    : "Editing default template used to initialize new seasons."}
                </span>
                <Button color="primary" onClick={handlePreSave} disabled={isSaving}>
                  {isSaving ? <Spinner size="sm" /> : <Icon name="check" className="me-1" />}
                  <span>{isActiveSeason ? "Save Season Config" : "Save Default Template"}</span>
                </Button>
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* Live Max Payout Liability Preview Sidebar */}
        <Col xl="4">
          <div className="liability-preview-sticky">
            <Card className="card-bordered leaderboard-card-stat mb-3">
              <CardBody>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="card-title mb-0 fs-14px fw-bold">
                    <Icon name="calc" className="text-primary me-1" />
                    Max Payout Liability
                  </h6>
                  {isLiabilityLoading && <Spinner size="sm" color="primary" />}
                </div>

                <div className="p-3 bg-light rounded text-center mb-3">
                  <div className="fs-22px fw-bold text-primary">
                    {formatNaira(liability.totalEstimatedNairaLiability)}
                  </div>
                  <div className="fs-11px text-muted">Total Estimated Naira Liability</div>
                </div>

                <div className="row g-2 text-center mb-3">
                  <div className="col-6">
                    <div className="border rounded p-2 bg-white">
                      <div className="fs-16px fw-bold text-dark">
                        {formatNaira(liability.cashBonus)}
                      </div>
                      <div className="fs-11px text-muted">Cash Bonus</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="border rounded p-2 bg-white">
                      <div className="fs-16px fw-bold text-info">
                        {(liability.spinTickets || 0).toLocaleString()}
                      </div>
                      <div className="fs-11px text-muted">Spin Tickets</div>
                    </div>
                  </div>
                </div>

                {/* League Breakdown Accordion/List */}
                {liability.leaguePayoutBreakdown && (
                  <div className="border rounded p-2 mb-2 bg-white fs-11px">
                    <div className="fw-bold mb-1 text-muted">League Liability Breakdown:</div>
                    {liability.leaguePayoutBreakdown.map((l) => (
                      <div key={l.leagueKey} className="d-flex justify-content-between py-1 border-bottom">
                        <span>{l.displayName}:</span>
                        <span className="fw-bold">{formatNaira(l.maxCashBonus)} + {l.maxSpinTickets} spins</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Category Breakdown */}
                {liability.categoryPayoutBreakdown && (
                  <div className="border rounded p-2 bg-white fs-11px">
                    <div className="fw-bold mb-1 text-muted">Category Liability Breakdown:</div>
                    {liability.categoryPayoutBreakdown.map((c) => (
                      <div key={c.categoryKey} className="d-flex justify-content-between py-1 border-bottom">
                        <span className="text-truncate" style={{ maxWidth: "160px" }}>
                          {c.displayName}:
                        </span>
                        <span className="fw-bold">{formatNaira(c.maxCashBonus)} + {c.maxSpinTickets} spins</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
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
