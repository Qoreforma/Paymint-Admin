import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge, Card, Modal, ModalBody, Row, Col, Input, Spinner, Alert } from "reactstrap";
import { useGetPendingTier3Kyc, useReviewTier3Kyc } from "../../../../api/kyc";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
  UserAvatar,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { findUpper, formatDateWithTime } from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import { usePermission } from "../../../../utils/usePermission";

const KycVerificationsPage = () => {
  const { hasPermission } = usePermission();
  const navigate = useNavigate();

  const [currentPage, setCurrentPage] = useState(1);
  const [itemPerPage] = useState(10);

  const { data: pendingData, isLoading, refetch } = useGetPendingTier3Kyc(currentPage, itemPerPage);
  const submissions = Array.isArray(pendingData?.data)
    ? pendingData.data
    : Array.isArray(pendingData?.data?.submissions)
    ? pendingData.data.submissions
    : Array.isArray(pendingData?.data?.users)
    ? pendingData.data.users
    : [];

  const pagination =
    pendingData?.pagination ||
    pendingData?.data?.pagination || {
      total: submissions.length,
      page: currentPage,
      totalPages: 1,
    };

  // Review & Modal state
  const [selectedUser, setSelectedUser] = useState(null);
  const [reviewModal, setReviewModal] = useState(false);
  const [rejectReasonModal, setRejectReasonModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [previewDocModal, setPreviewDocModal] = useState(false);
  const [previewDocData, setPreviewDocData] = useState({ title: "", url: "" });

  const userId = selectedUser?._id || selectedUser?.id;
  const { mutate: reviewKyc, isLoading: isReviewing } = useReviewTier3Kyc(userId);

  const handleOpenReview = (user) => {
    setSelectedUser(user);
    setReviewModal(true);
  };

  const handleApprove = () => {
    reviewKyc(
      { action: "approve" },
      {
        onSuccess: () => {
          setReviewModal(false);
          setSelectedUser(null);
          refetch();
        },
      }
    );
  };

  const handleReject = (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) return;
    reviewKyc(
      { action: "reject", rejectionReason: rejectionReason.trim() },
      {
        onSuccess: () => {
          setRejectReasonModal(false);
          setReviewModal(false);
          setSelectedUser(null);
          setRejectionReason("");
          refetch();
        },
      }
    );
  };

  return (
    <React.Fragment>
      <Head title="KYC Tier 3 Verifications" />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                KYC Verifications Queue
              </BlockTitle>
              <BlockDes className="text-soft">
                <p>
                  Review and verify pending Tier 3 enhanced KYC submissions. Verify Proof of Address, live facial verification, and valid government ID before approval.
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <div className="d-flex align-items-center gap-2">
                <Button color="light" outline onClick={() => refetch()} className="btn-white">
                  <Icon name="reload" className="me-1" />
                  <span>Refresh Queue</span>
                </Button>
                <Link to="/settings/kyc-tiers" className="btn btn-primary">
                  <Icon name="setting" className="me-1" />
                  <span>Configure Tier Limits</span>
                </Link>
              </div>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <DataTable className="card-stretch">
            <DataTableBody>
              <DataTableHead>
                <DataTableRow>
                  <span className="sub-text">User</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="sub-text">Phone</span>
                </DataTableRow>
                <DataTableRow size="sm">
                  <span className="sub-text">Current Tier</span>
                </DataTableRow>
                <DataTableRow size="md">
                  <span className="sub-text">Submitted At</span>
                </DataTableRow>
                <DataTableRow size="sm">
                  <span className="sub-text">Verification Status</span>
                </DataTableRow>
                <DataTableRow className="text-end">
                  <span className="sub-text">Action</span>
                </DataTableRow>
              </DataTableHead>

              {isLoading ? (
                <div className="text-center py-5">
                  <LoadingSpinner />
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-center py-5">
                  <div className="user-avatar bg-light lg mx-auto mb-3">
                    <Icon name="shield-check" style={{ fontSize: "2rem" }} className="text-success" />
                  </div>
                  <h6 className="title">No Pending Tier 3 Verifications</h6>
                  <p className="text-muted small">All KYC submissions have been reviewed.</p>
                </div>
              ) : (
                submissions.map((item) => {
                  const uid = item._id || item.id;
                  const fullName = `${item.firstname || ""} ${item.lastname || ""}`.trim() || item.username || "User";
                  const tier3 = item.tier3Kyc || {};

                  return (
                    <DataTableItem key={uid}>
                      <DataTableRow>
                        <div className="user-card">
                          <UserAvatar
                            theme="primary"
                            text={findUpper(fullName)}
                            image={item.avatar}
                          />
                          <div className="user-info">
                            <span className="tb-lead">
                              <Link to={`/user-details/${uid}`}>{fullName}</Link>
                            </span>
                            <span className="sub-text small">{item.email}</span>
                          </div>
                        </div>
                      </DataTableRow>

                      <DataTableRow size="md">
                        <span className="tb-amount">{item.phone ? `${item.phoneCode || ""} ${item.phone}` : "N/A"}</span>
                      </DataTableRow>

                      <DataTableRow size="sm">
                        <Badge color="primary" className="badge-dim">
                          Tier {item.kycTier || 2}
                        </Badge>
                      </DataTableRow>

                      <DataTableRow size="md">
                        <span className="tb-date">
                          {tier3.submittedAt ? formatDateWithTime(tier3.submittedAt) : "N/A"}
                        </span>
                      </DataTableRow>

                      <DataTableRow size="sm">
                        <Badge color="warning" className="badge-dot">
                          Pending Review
                        </Badge>
                      </DataTableRow>

                      <DataTableRow className="text-end">
                        <div className="d-flex justify-content-end gap-1">
                          <Button
                            color="primary"
                            size="sm"
                            onClick={() => handleOpenReview(item)}
                          >
                            <Icon name="eye" className="me-1" />
                            <span>Review</span>
                          </Button>
                          <Link
                            to={`/user-details/${uid}`}
                            className="btn btn-sm btn-icon btn-light"
                            title="View Full Profile"
                          >
                            <Icon name="user" />
                          </Link>
                        </div>
                      </DataTableRow>
                    </DataTableItem>
                  );
                })
              )}
            </DataTableBody>

            {pagination.totalPages > 1 && (
              <div className="card-inner">
                <PaginationComponent
                  itemPerPage={itemPerPage}
                  totalItems={pagination.total}
                  paginate={(pageNumber) => setCurrentPage(pageNumber)}
                  currentPage={currentPage}
                />
              </div>
            )}
          </DataTable>
        </Block>

        {/* REVIEW APPLICATION MODAL */}
        <Modal
          isOpen={reviewModal}
          toggle={() => setReviewModal(false)}
          className="modal-dialog-centered"
          size="lg"
        >
          <ModalBody>
            <a
              href="#cancel"
              onClick={(ev) => {
                ev.preventDefault();
                setReviewModal(false);
              }}
              className="close"
            >
              <Icon name="cross-sm" />
            </a>

            {selectedUser && (
              <div className="p-2">
                <div className="d-flex align-items-center mb-3">
                  <UserAvatar
                    theme="primary"
                    text={findUpper(`${selectedUser.firstname || ""} ${selectedUser.lastname || ""}`)}
                    image={selectedUser.avatar}
                    className="md me-3"
                  />
                  <div>
                    <h5 className="title mb-0">
                      Tier 3 Application: {selectedUser.firstname} {selectedUser.lastname}
                    </h5>
                    <span className="sub-text text-muted">
                      {selectedUser.email} &bull; {selectedUser.phone ? `${selectedUser.phoneCode || ""} ${selectedUser.phone}` : "No phone"}
                    </span>
                  </div>
                </div>

                <Alert color="info" className="py-2 mb-4 small">
                  <Icon name="info" className="me-1" />
                  Tier 3 requires all 3 artifacts: Proof of Address, Live Facial Verification (Selfie), and a Valid Government ID.
                </Alert>

                <Row className="g-3">
                  {/* 1. Address Proof */}
                  {(() => {
                    const addrDocUrl = selectedUser.tier3Kyc?.addressProof?.url || selectedUser.tier3Kyc?.addressProof?.documentUrl;
                    const addrText = selectedUser.tier3Kyc?.addressProof?.address || selectedUser.tier3Kyc?.addressProof?.addressLine1 || "N/A";
                    const selfieDocUrl = selectedUser.tier3Kyc?.facialVerification?.url || selectedUser.tier3Kyc?.facialVerification?.selfieUrl;
                    const govtDocUrl = selectedUser.tier3Kyc?.governmentId?.url || selectedUser.tier3Kyc?.governmentId?.documentUrl;

                    return (
                      <>
                        <Col md="4">
                          <Card className="card-bordered h-100">
                            <div className="card-inner p-3">
                              <div className="d-flex align-items-center mb-2">
                                <div className="user-avatar bg-info-dim sm me-2">
                                  <Icon name="map-pin" />
                                </div>
                                <h6 className="title mb-0 fs-14px">1. Address Proof</h6>
                              </div>
                              <div className="small text-muted mb-2">
                                <div><strong>Address:</strong> {addrText}</div>
                                <div><strong>City:</strong> {selectedUser.tier3Kyc?.addressProof?.city || "N/A"}</div>
                                <div><strong>State:</strong> {selectedUser.tier3Kyc?.addressProof?.state || "N/A"}</div>
                                <div><strong>Country:</strong> {selectedUser.tier3Kyc?.addressProof?.country || "Nigeria"}</div>
                                {selectedUser.tier3Kyc?.addressProof?.postalCode && (
                                  <div><strong>Postal:</strong> {selectedUser.tier3Kyc.addressProof.postalCode}</div>
                                )}
                              </div>
                              {addrDocUrl ? (
                                <Button
                                  color="primary"
                                  size="xs"
                                  outline
                                  className="w-100"
                                  onClick={() => {
                                    setPreviewDocData({
                                      title: "Proof of Address Document",
                                      url: addrDocUrl,
                                    });
                                    setPreviewDocModal(true);
                                  }}
                                >
                                  <Icon name="eye" className="me-1" /> View Document
                                </Button>
                              ) : (
                                <span className="text-danger small">No document URL</span>
                              )}
                            </div>
                          </Card>
                        </Col>

                        {/* 2. Facial Verification */}
                        <Col md="4">
                          <Card className="card-bordered h-100">
                            <div className="card-inner p-3 text-center">
                              <div className="d-flex align-items-center mb-2 justify-content-start text-start">
                                <div className="user-avatar bg-warning-dim sm me-2">
                                  <Icon name="camera" />
                                </div>
                                <h6 className="title mb-0 fs-14px">2. Facial Selfie</h6>
                              </div>
                              <div className="my-2">
                                {selfieDocUrl ? (
                                  <img
                                    src={selfieDocUrl}
                                    alt="Selfie"
                                    style={{
                                      width: "80px",
                                      height: "80px",
                                      borderRadius: "50%",
                                      objectFit: "cover",
                                      border: "2px solid #e2e8f0",
                                      cursor: "pointer",
                                    }}
                                    onClick={() => {
                                      setPreviewDocData({
                                        title: "Live Facial Verification (Selfie)",
                                        url: selfieDocUrl,
                                      });
                                      setPreviewDocModal(true);
                                    }}
                                  />
                                ) : (
                                  <span className="text-danger small">No selfie provided</span>
                                )}
                              </div>
                              {selfieDocUrl && (
                                <Button
                                  color="primary"
                                  size="xs"
                                  outline
                                  className="w-100"
                                  onClick={() => {
                                    setPreviewDocData({
                                      title: "Live Facial Verification (Selfie)",
                                      url: selfieDocUrl,
                                    });
                                    setPreviewDocModal(true);
                                  }}
                                >
                                  <Icon name="eye" className="me-1" /> View Full Selfie
                                </Button>
                              )}
                            </div>
                          </Card>
                        </Col>

                        {/* 3. Government ID */}
                        <Col md="4">
                          <Card className="card-bordered h-100">
                            <div className="card-inner p-3">
                              <div className="d-flex align-items-center mb-2">
                                <div className="user-avatar bg-success-dim sm me-2">
                                  <Icon name="card-view" />
                                </div>
                                <h6 className="title mb-0 fs-14px">3. Government ID</h6>
                              </div>
                              <div className="small text-muted mb-2">
                                <div>
                                  <strong>Type:</strong>{" "}
                                  <span className="text-uppercase">{selectedUser.tier3Kyc?.governmentId?.idType || "N/A"}</span>
                                </div>
                                <div>
                                  <strong>ID Number:</strong> {selectedUser.tier3Kyc?.governmentId?.idNumber || "N/A"}
                                </div>
                              </div>
                              {govtDocUrl ? (
                                <Button
                                  color="primary"
                                  size="xs"
                                  outline
                                  className="w-100"
                                  onClick={() => {
                                    setPreviewDocData({
                                      title: `Government ID (${selectedUser.tier3Kyc?.governmentId?.idType || "Document"})`,
                                      url: govtDocUrl,
                                    });
                                    setPreviewDocModal(true);
                                  }}
                                >
                                  <Icon name="eye" className="me-1" /> View ID Document
                                </Button>
                              ) : (
                                <span className="text-danger small">No ID document URL</span>
                              )}
                            </div>
                          </Card>
                        </Col>
                      </>
                    );
                  })()}
                </Row>

                <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
                  <Button
                    color="light"
                    onClick={() => {
                      setReviewModal(false);
                      navigate(`/user-details/${selectedUser._id || selectedUser.id}`);
                    }}
                  >
                    <Icon name="user" className="me-1" />
                    <span>Open User Details</span>
                  </Button>

                  <div className="d-flex gap-2">
                    <Button
                      color="danger"
                      onClick={() => setRejectReasonModal(true)}
                      disabled={isReviewing}
                    >
                      <Icon name="cross" className="me-1" />
                      <span>Reject Application</span>
                    </Button>
                    <Button
                      color="success"
                      onClick={handleApprove}
                      disabled={isReviewing}
                    >
                      {isReviewing ? <Spinner size="sm" /> : <><Icon name="check" className="me-1" /><span>Approve Tier 3</span></>}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </ModalBody>
        </Modal>

        {/* REJECTION REASON MODAL */}
        <Modal
          isOpen={rejectReasonModal}
          toggle={() => setRejectReasonModal(false)}
          className="modal-dialog-centered"
        >
          <ModalBody>
            <a
              href="#cancel"
              onClick={(ev) => {
                ev.preventDefault();
                setRejectReasonModal(false);
              }}
              className="close"
            >
              <Icon name="cross-sm" />
            </a>
            <div className="p-2">
              <h5 className="title mb-1">Reject Tier 3 Application</h5>
              <p className="text-muted small mb-3">
                Specify why this KYC submission is being rejected. This notification will be visible to the user.
              </p>
              <form onSubmit={handleReject}>
                <div className="form-group mb-3">
                  <label className="form-label" htmlFor="queueRejectReason">
                    Rejection Reason <span className="text-danger">*</span>
                  </label>
                  <Input
                    type="textarea"
                    id="queueRejectReason"
                    rows="3"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Utility bill is older than 3 months, selfie is unclear, ID number does not match document..."
                    required
                  />
                </div>
                <div className="d-flex justify-content-end gap-2">
                  <Button color="light" type="button" onClick={() => setRejectReasonModal(false)}>
                    Cancel
                  </Button>
                  <Button color="danger" type="submit" disabled={isReviewing || !rejectionReason.trim()}>
                    {isReviewing ? <Spinner size="sm" /> : "Confirm Rejection"}
                  </Button>
                </div>
              </form>
            </div>
          </ModalBody>
        </Modal>

        {/* DOCUMENT PREVIEW MODAL */}
        <Modal
          isOpen={previewDocModal}
          toggle={() => setPreviewDocModal(false)}
          className="modal-dialog-centered"
          size="lg"
        >
          <ModalBody>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="title mb-0">{previewDocData.title}</h5>
              <a
                href="#cancel"
                onClick={(ev) => {
                  ev.preventDefault();
                  setPreviewDocModal(false);
                }}
                className="close"
              >
                <Icon name="cross-sm" />
              </a>
            </div>
            <div className="text-center p-2" style={{ maxHeight: "70vh", overflowY: "auto" }}>
              {previewDocData.url ? (
                previewDocData.url.match(/\.(pdf)($|\?)/i) ? (
                  <iframe
                    src={previewDocData.url}
                    title={previewDocData.title}
                    style={{ width: "100%", height: "500px", border: "none" }}
                  />
                ) : (
                  <img
                    src={previewDocData.url}
                    alt={previewDocData.title}
                    style={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", borderRadius: "4px" }}
                  />
                )
              ) : (
                <p className="text-muted">No document available</p>
              )}
            </div>
            <div className="d-flex justify-content-between align-items-center mt-3">
              {previewDocData.url && (
                <a
                  href={previewDocData.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-primary btn-sm"
                >
                  <Icon name="external" className="me-1" />
                  <span>Open in New Tab</span>
                </a>
              )}
              <Button color="light" size="sm" onClick={() => setPreviewDocModal(false)}>
                Close
              </Button>
            </div>
          </ModalBody>
        </Modal>
      </Content>
    </React.Fragment>
  );
};

export default KycVerificationsPage;
