import React, { useState } from "react";
import { Card, Modal, ModalBody, Badge, Input, Spinner, Alert } from "reactstrap";
import { useGetKycConfigs, useUpdateKycConfig } from "../../../../api/kyc";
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
  Row,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import UserProfileAside from "./UserProfileAside";
import { formatter } from "../../../../utils/Utils";
import { usePermission } from "../../../../utils/usePermission";
import LoadingSpinner from "../../../components/spinner";

const KycTiersConfigPage = () => {
  const { hasPermission } = usePermission();
  const [sm, updateSm] = useState(false);
  const [modal, setModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState(null);
  const [validationError, setValidationError] = useState("");

  const { data: configsData, isLoading } = useGetKycConfigs();
  const configs = configsData?.data || [];

  const { mutate: updateConfig, isLoading: isUpdating } = useUpdateKycConfig(selectedTier?.tier);

  const [formData, setFormData] = useState({
    singleWithdrawalLimit: 0,
    dailyWithdrawalLimit: 0,
    dailyDepositLimit: 0,
    isActive: true,
    description: "",
  });

  const handleEditClick = (config) => {
    setSelectedTier(config);
    setFormData({
      singleWithdrawalLimit: config.singleWithdrawalLimit ?? 0,
      dailyWithdrawalLimit: config.dailyWithdrawalLimit ?? 0,
      dailyDepositLimit: config.dailyDepositLimit ?? 0,
      isActive: config.isActive ?? true,
      description: config.description ?? "",
    });
    setValidationError("");
    setModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError("");

    const single = Number(formData.singleWithdrawalLimit);
    const daily = Number(formData.dailyWithdrawalLimit);
    const deposit = Number(formData.dailyDepositLimit);

    if (isNaN(single) || single < 0) {
      setValidationError("Single withdrawal limit must be a positive number.");
      return;
    }
    if (isNaN(daily) || daily < 0) {
      setValidationError("Daily withdrawal limit must be a positive number.");
      return;
    }
    if (isNaN(deposit) || deposit < 0) {
      setValidationError("Daily deposit limit must be a positive number.");
      return;
    }
    if (single > daily) {
      setValidationError("Single withdrawal limit cannot be greater than daily withdrawal limit.");
      return;
    }

    updateConfig(
      {
        singleWithdrawalLimit: single,
        dailyWithdrawalLimit: daily,
        dailyDepositLimit: deposit,
        isActive: Boolean(formData.isActive),
        description: formData.description.trim(),
      },
      {
        onSuccess: () => {
          setModal(false);
        },
      }
    );
  };

  const getTierBadge = (tier) => {
    switch (tier) {
      case 1:
        return <Badge color="secondary" className="badge-dim">Tier 1: Basic</Badge>;
      case 2:
        return <Badge color="primary" className="badge-dim">Tier 2: Verified</Badge>;
      case 3:
        return <Badge color="success" className="badge-dim">Tier 3: Enhanced</Badge>;
      default:
        return <Badge color="light">Tier {tier}</Badge>;
    }
  };

  const getTierRequirements = (tier) => {
    switch (tier) {
      case 1:
        return "Email Verification (OTP disabled in current scope)";
      case 2:
        return "BVN or NIN Verification";
      case 3:
        return "Proof of Address + Facial Verification (Selfie) + Valid Government ID";
      default:
        return "";
    }
  };

  return (
    <React.Fragment>
      <Head title="KYC Tiers & Limits Configuration" />
      <Content>
        <Card className="card-bordered">
          <div className="card-aside-wrap">
            <div className="card-inner card-inner-lg">
              <BlockHead size="lg">
                <BlockBetween>
                  <BlockHeadContent>
                    <BlockTitle tag="h4">KYC Tiers & Limits Configuration</BlockTitle>
                    <BlockDes>
                      <p>
                        Configure transactional boundaries and daily limits across user verification tiers.
                        All limits strictly protect user outflows and temporary deposits.
                      </p>
                    </BlockDes>
                  </BlockHeadContent>
                </BlockBetween>
              </BlockHead>

              {isLoading ? (
                <LoadingSpinner />
              ) : (
                <Block>
                  <Row className="g-gs">
                    {configs.map((item) => (
                      <Col key={item._id || item.tier} md="12">
                        <Card className="card-bordered">
                          <div className="card-inner">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <div className="d-flex align-items-center gap-2">
                                <div className="user-avatar bg-primary-dim sm">
                                  <Icon name="shield-check" />
                                </div>
                                <div>
                                  <h5 className="title mb-0">Tier {item.tier} Configuration</h5>
                                  <span className="sub-text text-muted small">{getTierRequirements(item.tier)}</span>
                                </div>
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                {getTierBadge(item.tier)}
                                <Badge color={item.isActive ? "success" : "danger"} className="badge-dot ms-2">
                                  {item.isActive ? "Active" : "Inactive"}
                                </Badge>
                                {hasPermission("app_settings.update") || hasPermission("all") ? (
                                  <Button
                                    color="primary"
                                    size="sm"
                                    outline
                                    className="ms-2"
                                    onClick={() => handleEditClick(item)}
                                  >
                                    <Icon name="edit" className="me-1" />
                                    <span>Edit Limits</span>
                                  </Button>
                                ) : null}
                              </div>
                            </div>

                            <Row className="gy-3 gx-4 mt-2">
                              <Col sm="6" md="4">
                                <span className="sub-text">Single Withdrawal Limit</span>
                                <span className="lead-text fs-16px text-primary">
                                  {formatter("NGN").format(item.singleWithdrawalLimit ?? 0)}
                                </span>
                              </Col>
                              <Col sm="6" md="4">
                                <span className="sub-text">Daily Withdrawal Limit</span>
                                <span className="lead-text fs-16px text-success">
                                  {formatter("NGN").format(item.dailyWithdrawalLimit ?? 0)}
                                </span>
                              </Col>
                              <Col sm="6" md="4">
                                <span className="sub-text">Daily Deposit Limit (Temp Accounts)</span>
                                <span className="lead-text fs-16px text-info">
                                  {formatter("NGN").format(item.dailyDepositLimit ?? 0)}
                                </span>
                              </Col>
                            </Row>

                            {item.description && (
                              <div className="mt-3 pt-2 border-top">
                                <span className="sub-text small text-muted">
                                  <strong>Description:</strong> {item.description}
                                </span>
                              </div>
                            )}
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </Block>
              )}
            </div>
            <UserProfileAside updateSm={updateSm} sm={sm} />
          </div>
        </Card>

        {/* EDIT LIMITS MODAL */}
        <Modal isOpen={modal} toggle={() => setModal(false)} className="modal-dialog-centered" size="md">
          <ModalBody>
            <a
              href="#cancel"
              onClick={(ev) => {
                ev.preventDefault();
                setModal(false);
              }}
              className="close"
            >
              <Icon name="cross-sm" />
            </a>
            <div className="p-2">
              <h5 className="title mb-1">Edit Tier {selectedTier?.tier} Limits</h5>
              <p className="text-muted small mb-3">
                Update withdrawal and deposit limits for Tier {selectedTier?.tier}. Changes apply in real time to all users on this tier.
              </p>

              {validationError && (
                <Alert color="danger" className="mb-3 py-2 small">
                  <Icon name="alert-circle" className="me-1" />
                  {validationError}
                </Alert>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group mb-3">
                  <label className="form-label" htmlFor="singleLimit">
                    Single Withdrawal Limit (₦) <span className="text-danger">*</span>
                  </label>
                  <div className="form-control-wrap">
                    <Input
                      type="number"
                      id="singleLimit"
                      min="0"
                      step="1"
                      value={formData.singleWithdrawalLimit}
                      onChange={(e) => setFormData({ ...formData, singleWithdrawalLimit: e.target.value })}
                      required
                    />
                  </div>
                  <span className="form-note text-muted">
                    Maximum allowed per single withdrawal or outflow transfer.
                  </span>
                </div>

                <div className="form-group mb-3">
                  <label className="form-label" htmlFor="dailyLimit">
                    Daily Withdrawal Limit (₦) <span className="text-danger">*</span>
                  </label>
                  <div className="form-control-wrap">
                    <Input
                      type="number"
                      id="dailyLimit"
                      min="0"
                      step="1"
                      value={formData.dailyWithdrawalLimit}
                      onChange={(e) => setFormData({ ...formData, dailyWithdrawalLimit: e.target.value })}
                      required
                    />
                  </div>
                  <span className="form-note text-muted">
                    Cumulative daily outflow limit across all withdrawals and transfers. Must be ≥ Single Limit.
                  </span>
                </div>

                <div className="form-group mb-3">
                  <label className="form-label" htmlFor="depositLimit">
                    Daily Deposit Limit (₦) <span className="text-danger">*</span>
                  </label>
                  <div className="form-control-wrap">
                    <Input
                      type="number"
                      id="depositLimit"
                      min="0"
                      step="1"
                      value={formData.dailyDepositLimit}
                      onChange={(e) => setFormData({ ...formData, dailyDepositLimit: e.target.value })}
                      required
                    />
                  </div>
                  <span className="form-note text-muted">
                    Applies to temporary virtual account creation and inflows.
                  </span>
                </div>

                <div className="form-group mb-3">
                  <label className="form-label" htmlFor="tierDescription">
                    Description
                  </label>
                  <div className="form-control-wrap">
                    <Input
                      type="textarea"
                      id="tierDescription"
                      rows="2"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="e.g. Standard verified user tier..."
                    />
                  </div>
                </div>

                <div className="form-group mb-4">
                  <div className="custom-control custom-switch">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="tierActiveSwitch"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    <label className="custom-control-label" htmlFor="tierActiveSwitch">
                      Tier Active Status
                    </label>
                  </div>
                </div>

                <div className="d-flex justify-content-end gap-2">
                  <Button color="light" type="button" onClick={() => setModal(false)}>
                    Cancel
                  </Button>
                  <Button color="primary" type="submit" disabled={isUpdating}>
                    {isUpdating ? <Spinner size="sm" /> : "Save Changes"}
                  </Button>
                </div>
              </form>
            </div>
          </ModalBody>
        </Modal>
      </Content>
    </React.Fragment>
  );
};

export default KycTiersConfigPage;
