import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Row,
  Col,
  Nav,
  NavItem,
  NavLink,
  FormGroup,
  Label,
  Input,
  Badge,
  Spinner,
  Table,
} from "reactstrap";
import { Icon } from "../../../../components/Component";
import {
  usePreviewDisbursement,
  useExecuteDisbursement,
} from "../../../../api/activityRewards";
import toast from "react-hot-toast";

const DisburseRewardsModal = ({ isOpen, toggle, period, periodKey, periodLabel }) => {
  const [strategy, setStrategy] = useState("by_rank"); // "by_rank" | "budget_pool" | "custom"
  const [step, setStep] = useState("preview"); // "config" | "preview"

  // Position Strategy Config
  const [byRankConfig, setByRankConfig] = useState({
    firstPlaceBonus: 1000,
    firstPlaceSpins: 0,
    secondPlaceBonus: 500,
    secondPlaceSpins: 0,
    mentionBonus: 0,
    mentionSpins: 0,
  });

  // Budget Pool Config
  const [budgetPoolConfig, setBudgetPoolConfig] = useState({
    totalBonusPool: 4000,
    maxBonusPerUser: 500,
    totalSpinsPool: 10,
    maxSpinsPerUser: 2,
    topWinnersCount: 10,
  });

  // Notification Options
  const [sendPush, setSendPush] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);

  // Editable preview allocation list
  const [allocations, setAllocations] = useState([]);

  const { mutate: fetchPreview, isLoading: isPreviewLoading } =
    usePreviewDisbursement();
  const { mutate: executeDisburse, isLoading: isExecuting } =
    useExecuteDisbursement();

  // Load preview whenever modal opens or strategy changes
  const loadPreview = (strat = strategy) => {
    fetchPreview(
      {
        period,
        key: periodKey,
        strategy: strat,
        byRankConfig,
        budgetPoolConfig,
      },
      {
        onSuccess: (data) => {
          setAllocations(data?.allocations || []);
        },
      }
    );
  };

  useEffect(() => {
    if (isOpen) {
      loadPreview(strategy);
    }
  }, [isOpen, period, periodKey]);

  // Handle individual candidate edits
  const handleToggleSelect = (index) => {
    setAllocations((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleSelectAll = (checked) => {
    setAllocations((prev) =>
      prev.map((item) => ({ ...item, selected: checked }))
    );
  };

  const handleBonusChange = (index, val) => {
    const num = Math.max(0, parseInt(val, 10) || 0);
    setAllocations((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, bonusAmount: num } : item
      )
    );
  };

  const handleSpinsChange = (index, val) => {
    const num = Math.max(0, parseInt(val, 10) || 0);
    setAllocations((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, spins: num } : item
      )
    );
  };

  // Compute live totals
  const selectedCount = allocations.filter((a) => a.selected).length;
  const totalBonusAmount = allocations
    .filter((a) => a.selected)
    .reduce((sum, a) => sum + (Number(a.bonusAmount) || 0), 0);
  const totalSpins = allocations
    .filter((a) => a.selected)
    .reduce((sum, a) => sum + (Number(a.spins) || 0), 0);

  const handleExecute = () => {
    const toSend = allocations
      .filter((a) => a.selected && (a.bonusAmount > 0 || a.spins > 0))
      .map((a) => ({
        userId: a.userId,
        bonusAmount: a.bonusAmount,
        spins: a.spins,
        reason: `Activity Reward - ${periodLabel}`,
      }));

    if (toSend.length === 0) {
      toast.error("Please select at least one recipient with a bonus or spins");
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to disburse rewards for ${periodLabel}?\n\n` +
          `• Total Bonus Balance: ₦${totalBonusAmount.toLocaleString()}\n` +
          `• Total Spins: ${totalSpins}\n` +
          `• Total Winners: ${toSend.length} user(s)`
      )
    ) {
      return;
    }

    executeDisburse(
      {
        period,
        key: periodKey,
        allocations: toSend,
        sendPush,
        sendEmail,
      },
      {
        onSuccess: () => {
          toggle();
        },
      }
    );
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="xl" className="modal-dialog-centered">
      <ModalHeader toggle={toggle} className="border-bottom">
        <div className="d-flex align-items-center gap-2">
          <Icon name="gift-fill" className="text-primary fs-20px" />
          <div>
            <h5 className="mb-0 fw-bold">Disburse Activity Rewards</h5>
            <span className="text-muted fs-12px">{periodLabel}</span>
          </div>
        </div>
      </ModalHeader>

      <ModalBody className="p-3">
        {/* Step Indicator / Strategy Switcher */}
        <div className="card card-bordered p-3 mb-3 bg-light">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <h6 className="mb-0 fw-bold fs-13px text-uppercase text-muted">
              Step 1: Choose Distribution Strategy
            </h6>
            <div className="btn-group btn-group-sm">
              <Button
                color={strategy === "by_rank" ? "primary" : "outline-light"}
                size="sm"
                onClick={() => {
                  setStrategy("by_rank");
                  loadPreview("by_rank");
                }}
              >
                <Icon name="award" className="me-1" />
                By Rank / Position
              </Button>
              <Button
                color={strategy === "budget_pool" ? "primary" : "outline-light"}
                size="sm"
                onClick={() => {
                  setStrategy("budget_pool");
                  loadPreview("budget_pool");
                }}
              >
                <Icon name="pie" className="me-1" />
                Budget Pool Spread
              </Button>
            </div>
          </div>

          {/* Strategy Form Controls */}
          {strategy === "by_rank" ? (
            <Row className="g-2 pt-1">
              <Col md="4" sm="6">
                <div className="p-2 border rounded bg-white">
                  <div className="fw-bold fs-12px mb-1 text-primary">
                    🥇 1st Place Slots
                  </div>
                  <div className="d-flex gap-2">
                    <div className="flex-fill">
                      <Label className="fs-11px text-muted mb-0">Bonus (₦)</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.firstPlaceBonus}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            firstPlaceBonus: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                    <div style={{ width: "80px" }}>
                      <Label className="fs-11px text-muted mb-0">Spins</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.firstPlaceSpins}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            firstPlaceSpins: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </Col>

              <Col md="4" sm="6">
                <div className="p-2 border rounded bg-white">
                  <div className="fw-bold fs-12px mb-1 text-secondary">
                    🥈 2nd Place Slots
                  </div>
                  <div className="d-flex gap-2">
                    <div className="flex-fill">
                      <Label className="fs-11px text-muted mb-0">Bonus (₦)</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.secondPlaceBonus}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            secondPlaceBonus: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                    <div style={{ width: "80px" }}>
                      <Label className="fs-11px text-muted mb-0">Spins</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.secondPlaceSpins}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            secondPlaceSpins: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </Col>

              <Col md="4" sm="12">
                <div className="p-2 border rounded bg-white">
                  <div className="fw-bold fs-12px mb-1 text-muted">
                    ⭐ Honorable Mentions / Other
                  </div>
                  <div className="d-flex gap-2">
                    <div className="flex-fill">
                      <Label className="fs-11px text-muted mb-0">Bonus (₦)</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.mentionBonus}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            mentionBonus: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                    <div style={{ width: "80px" }}>
                      <Label className="fs-11px text-muted mb-0">Spins</Label>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={byRankConfig.mentionSpins}
                        onChange={(e) =>
                          setByRankConfig({
                            ...byRankConfig,
                            mentionSpins: parseInt(e.target.value, 10) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          ) : (
            <Row className="g-2 pt-1">
              <Col md="3" sm="6">
                <div className="p-2 border rounded bg-white">
                  <Label className="fs-11px text-muted mb-0">Total Bonus Pool (₦)</Label>
                  <Input
                    bsSize="sm"
                    type="number"
                    value={budgetPoolConfig.totalBonusPool}
                    onChange={(e) =>
                      setBudgetPoolConfig({
                        ...budgetPoolConfig,
                        totalBonusPool: parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                </div>
              </Col>
              <Col md="3" sm="6">
                <div className="p-2 border rounded bg-white">
                  <Label className="fs-11px text-muted mb-0">Max Bonus / Person (₦)</Label>
                  <Input
                    bsSize="sm"
                    type="number"
                    value={budgetPoolConfig.maxBonusPerUser}
                    onChange={(e) =>
                      setBudgetPoolConfig({
                        ...budgetPoolConfig,
                        maxBonusPerUser: parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                </div>
              </Col>
              <Col md="3" sm="6">
                <div className="p-2 border rounded bg-white">
                  <Label className="fs-11px text-muted mb-0">Total Spins Pool</Label>
                  <Input
                    bsSize="sm"
                    type="number"
                    value={budgetPoolConfig.totalSpinsPool}
                    onChange={(e) =>
                      setBudgetPoolConfig({
                        ...budgetPoolConfig,
                        totalSpinsPool: parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                </div>
              </Col>
              <Col md="3" sm="6">
                <div className="p-2 border rounded bg-white">
                  <Label className="fs-11px text-muted mb-0">Top Winners Count</Label>
                  <Input
                    bsSize="sm"
                    type="number"
                    value={budgetPoolConfig.topWinnersCount}
                    onChange={(e) =>
                      setBudgetPoolConfig({
                        ...budgetPoolConfig,
                        topWinnersCount: parseInt(e.target.value, 10) || 0,
                      })
                    }
                  />
                </div>
              </Col>
            </Row>
          )}

          <div className="mt-2 text-end">
            <Button
              color="primary"
              size="sm"
              onClick={() => loadPreview(strategy)}
              disabled={isPreviewLoading}
            >
              {isPreviewLoading ? (
                <>
                  <Spinner size="sm" className="me-1" />
                  Updating Preview...
                </>
              ) : (
                <>
                  <Icon name="reload" className="me-1" />
                  Apply & Recalculate Preview
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Step 2: Live Preview & Fine-Tune Table */}
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex align-items-center gap-2">
            <h6 className="mb-0 fw-bold fs-13px text-uppercase text-muted">
              Step 2: Live Preview & Fine-Tune
            </h6>
            <Badge color="light" className="border text-dark">
              {allocations.length} Candidate(s)
            </Badge>
          </div>

          <div className="d-flex align-items-center gap-3 fs-12px">
            <label className="d-flex align-items-center gap-1 mb-0 cursor-pointer">
              <input
                type="checkbox"
                checked={sendPush}
                onChange={(e) => setSendPush(e.target.checked)}
              />
              <span>Send Push & In-App Alert</span>
            </label>
            <label className="d-flex align-items-center gap-1 mb-0 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
              />
              <span>Send Email</span>
            </label>
          </div>
        </div>

        <div className="table-responsive border rounded" style={{ maxHeight: "380px" }}>
          <Table className="table-sm table-hover mb-0 fs-12px">
            <thead className="table-light sticky-top">
              <tr>
                <th style={{ width: "36px" }}>
                  <input
                    type="checkbox"
                    checked={allocations.length > 0 && selectedCount === allocations.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                  />
                </th>
                <th>User / Recipient</th>
                <th>Category Placement</th>
                <th style={{ width: "140px" }}>Bonus Balance (₦)</th>
                <th style={{ width: "100px" }}>Spins</th>
                <th style={{ width: "90px" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {allocations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    {isPreviewLoading ? (
                      <Spinner size="sm" color="primary" />
                    ) : (
                      "No qualifying candidates found for this period."
                    )}
                  </td>
                </tr>
              ) : (
                allocations.map((item, idx) => (
                  <tr
                    key={item.userId}
                    className={!item.selected ? "opacity-50" : ""}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => handleToggleSelect(idx)}
                      />
                    </td>
                    <td>
                      <div className="fw-bold">{item.fullName}</div>
                      <div className="text-muted fs-11px">{item.email}</div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {item.awardsSummary}
                      </span>
                    </td>
                    <td>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={item.bonusAmount}
                        disabled={!item.selected}
                        onChange={(e) => handleBonusChange(idx, e.target.value)}
                        className="fw-bold text-success"
                        style={{ width: "120px" }}
                      />
                    </td>
                    <td>
                      <Input
                        bsSize="sm"
                        type="number"
                        value={item.spins}
                        disabled={!item.selected}
                        onChange={(e) => handleSpinsChange(idx, e.target.value)}
                        className="fw-bold text-primary"
                        style={{ width: "80px" }}
                      />
                    </td>
                    <td>
                      {item.disbursementStatus === "completed" ? (
                        <span className="badge bg-success">Rewarded</span>
                      ) : (
                        <span className="badge bg-warning-dim text-warning">Pending</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>

        {/* Live Total Bar */}
        <div className="card card-bordered p-2 mt-3 bg-lighter">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 fs-13px">
            <div className="d-flex align-items-center gap-3">
              <div>
                <span className="text-muted">Selected Winners: </span>
                <strong className="text-dark">{selectedCount}</strong>
              </div>
              <div>
                <span className="text-muted">Total Cash to Credit: </span>
                <strong className="text-success fs-14px">
                  ₦{totalBonusAmount.toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-muted">Total Spins to Mint: </span>
                <strong className="text-primary fs-14px">{totalSpins}</strong>
              </div>
            </div>

            <div className="text-muted fs-11px">
              * Cash is atomically credited to each winner's <strong>Bonus Balance</strong>.
            </div>
          </div>
        </div>
      </ModalBody>

      <ModalFooter className="border-top">
        <Button color="light" size="sm" onClick={toggle} disabled={isExecuting}>
          Cancel
        </Button>
        <Button
          color="success"
          size="sm"
          onClick={handleExecute}
          disabled={isExecuting || selectedCount === 0}
        >
          {isExecuting ? (
            <>
              <Spinner size="sm" className="me-1" />
              Disbursing Rewards...
            </>
          ) : (
            <>
              <Icon name="check-circle" className="me-1" />
              Confirm & Disburse ({selectedCount} Users)
            </>
          )}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default DisburseRewardsModal;

