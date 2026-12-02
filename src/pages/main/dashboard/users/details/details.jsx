import React, { useCallback, useState } from "react";
import {
  UserAvatar,
  Block,
  BlockBetween,
  BlockHead,
  BlockTitle,
  Icon,
  Button,
} from "../../../../../components/Component";
import { findUpper, formatDateWithHyphen, formatDateWithTime, formatter } from "../../../../../utils/Utils";
import { useViewUserBVN, useUpdatePreferredProvider } from "../../../../../api/users/user";
import { useGetProviders } from "../../../../../api/service-providers";
import { Modal, ModalBody, Row, Col, Badge, Input, Spinner, Alert, Card, CardBody } from "reactstrap";
import { useForm } from "react-hook-form";
import LoadingSpinner from "../../../../components/spinner";
import { usePermission } from "../../../../../utils/usePermission";
import { useReviewTier3Kyc, useOverrideUserKycTier } from "../../../../../api/kyc";

const Details = ({ user, isLoading }) => {
  const { hasPermission } = usePermission();
  const [bvn, setbvn] = useState(null);
  const { mutate: viewBVN } = useViewUserBVN(user?.data?.user?.id, setbvn);
  const [showViewBVN, setShowViewBVN] = useState(false);
  const [passState, setPassState] = useState(false);

  // KYC state & actions
  const userId = user?.data?.user?.id || user?.data?.user?._id;
  const userObj = user?.data?.user;
  const kycTier = userObj?.kycTier || (userObj?.bvnVerified || (userObj?.nin && userObj.nin.length >= 10) ? 2 : 1);
  const tier3Kyc = userObj?.tier3Kyc || { status: "not_submitted" };
  const hasNin = Boolean(userObj?.hasNin || (userObj?.nin && userObj.nin.length >= 10));

  const { mutate: reviewTier3, isLoading: isReviewingKyc } = useReviewTier3Kyc(userId);
  const { mutate: overrideKycTier, isLoading: isOverridingTier } = useOverrideUserKycTier(userId);

  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [targetTier, setTargetTier] = useState(kycTier);
  const [overrideReason, setOverrideReason] = useState("");

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const [previewDocModal, setPreviewDocModal] = useState(false);
  const [previewDocData, setPreviewDocData] = useState({ title: "", url: "" });

  const handleApproveTier3 = () => {
    reviewTier3(
      { action: "approve" },
      {
        onSuccess: () => {
          setShowApproveModal(false);
        },
      }
    );
  };

  const handleRejectTier3 = (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) return;
    reviewTier3(
      { action: "reject", rejectionReason: rejectionReason.trim() },
      {
        onSuccess: () => {
          setShowRejectModal(false);
          setRejectionReason("");
        },
      }
    );
  };

  const handleOverrideTier = (e) => {
    e.preventDefault();
    overrideKycTier(
      { tier: Number(targetTier), reason: overrideReason.trim() || undefined },
      {
        onSuccess: () => {
          setShowOverrideModal(false);
          setOverrideReason("");
        },
      }
    );
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { password: "" } });

  const { data: providersData } = useGetProviders(1, 100);
  const virtualAccountProviders = providersData?.data?.filter((p) => {
    const types = p.serviceType || p.serviceTypes || [];
    const code = p.code?.toLowerCase();
    if (code === "savehaven" || code === "safehaven" || code === "xixapay") {
      return true;
    }
    return Array.isArray(types) && types.some(
      (st) =>
        st === "VIRTUAL_ACCOUNT" ||
        st === "virtual_account" ||
        st?.code?.toLowerCase() === "virtual_account"
    );
  }) || [];

  const { mutate: updatePreferredProvider, isLoading: isUpdatingProvider } = useUpdatePreferredProvider(user?.data?.user?.id);

  const handleProviderChange = (e) => {
    updatePreferredProvider({ provider: e.target.value || null });
  };

  const handleViewBVN = (data) => {
    console.log({ data });
    viewBVN(data);
  };

  const statusColor = useCallback((status) => {
    if (status === "No" || status === false || status === "inactive") {
      return "danger";
    } else if (status === true || status === "Yes" || status === "active") {
      return "success";
    } else {
      return "danger";
    }
  }, []);

  if (isLoading) return <LoadingSpinner />;

  return (
    <React.Fragment>
      <Block>
        <BlockHead className="nk-block-head-line">
          <BlockBetween>
            <BlockTitle tag="h5">Profile Information</BlockTitle>
            <UserAvatar
              theme={user?.data?.user?.avatar}
              className="md"
              text={user && findUpper(`${user?.data?.user?.firstname} ${user?.data?.user?.lastname}`)}
              image={user?.data?.user?.avatar}
            ></UserAvatar>
            {/* </div> */}
          </BlockBetween>
        </BlockHead>
        <div className="profile-ud-list">
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Fullname</span>
              <span className="profile-ud-value">
                {user?.data?.user?.firstname} {user?.data?.user?.lastname}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Username</span>
              <span className="profile-ud-value">{user?.data?.user?.username ?? "Not set"}</span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Email</span>
              <span className="profile-ud-value">{user?.data?.user?.email}</span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Gender</span>
              <span className="profile-ud-value ccap">
                {user?.data?.user?.gender ? user?.data?.user?.gender : "Not Set"}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">State/Country</span>
              <span className="profile-ud-value">
                {user?.data?.user?.state && user?.data?.user?.country
                  ? `${user?.data?.user?.state} / ${user?.data?.user?.country}`
                  : "No Location set"}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Referral Code</span>
              <span className="profile-ud-value">
                {user?.data?.user?.refCode ? user?.data?.user?.refCode : "Not Set"}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Mobile Number</span>
              {user?.data?.user?.phone ? (
                <span className="profile-ud-value">
                  {user?.data?.user?.phoneCode} {user?.data?.user?.phone}
                </span>
              ) : (
                <span className="profile-ud-value">Not set</span>
              )}
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Date Joined</span>
              <span className="profile-ud-value">{formatDateWithHyphen(user?.data?.user?.createdAt)}</span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">App Version</span>
              <span className="profile-ud-value">
                {user?.data?.user?.appVersion ? (
                  <Badge color="info">v{user?.data?.user?.appVersion}</Badge>
                ) : (
                  <span className="text-soft">No Version</span>
                )}
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Last Login at:</span>
              <span className="profile-ud-value">
                {user?.data?.user?.lastLoginAt ? formatDateWithHyphen(user?.data?.user?.lastLoginAt) : "Nil"}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Withdrawals &amp; P2P</span>
              <span className="profile-ud-value">
                {user?.data?.user?.withdrawalDisabled ? (
                  <Badge color="warning">Disabled</Badge>
                ) : (
                  <Badge color="success">Enabled</Badge>
                )}
              </span>
            </div>
          </div>
          {user?.data?.user?.withdrawalDisabled && user?.data?.user?.withdrawalDisabledAt && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Disabled At</span>
                <span className="profile-ud-value text-warning">
                  {formatDateWithTime(user.data.user.withdrawalDisabledAt)}
                </span>
              </div>
            </div>
          )}
          {user?.data?.user?.withdrawalDisabled && user?.data?.user?.withdrawalDisabledReason && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Restriction Reason</span>
                <span className="profile-ud-value text-soft">
                  {user.data.user.withdrawalDisabledReason}
                </span>
              </div>
            </div>
          )}
          {(user?.data?.user?.isDeleted || user?.data?.user?.deletedAt) && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Account Deleted At</span>
                <span className="profile-ud-value text-danger fw-medium">
                  {user?.data?.user?.deletedAt ? formatDateWithTime(user.data.user.deletedAt) : "Deleted"}
                </span>
              </div>
            </div>
          )}
          {/* <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Last IP address:</span>
              <span className="profile-ud-value">
                {user?.data?.user?.last_login_ip_address ? user?.data?.user?.last_login_ip_address : "Nil"}
              </span>
            </div>
          </div> */}
        </div>
      </Block>

      <div className="nk-divider divider md"></div>

      <Block>
        <BlockHead className="nk-block-head-line">
          <BlockTitle tag="h4" className="overline-title">
            Virtual Account Settings
          </BlockTitle>
        </BlockHead>
        <div className="profile-ud-list">
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Preferred Provider Override</span>
              <span className="profile-ud-value">
                {hasPermission("users.update") ? (
                  <div className="d-flex align-items-center gap-2">
                    <Input
                      type="select"
                      bsSize="sm"
                      value={user?.data?.user?.preferredProvider?.toLowerCase() || ""}
                      onChange={handleProviderChange}
                      disabled={isUpdatingProvider}
                      style={{ width: "200px" }}
                    >
                      <option value="">System Default</option>
                      {virtualAccountProviders.map((p) => (
                        <option key={p.id || p._id} value={p.code?.toLowerCase()}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </Input>
                    {isUpdatingProvider && <Spinner size="sm" color="primary" />}
                  </div>
                ) : (
                  <span className="text-capitalize">
                    {user?.data?.user?.preferredProvider || "System Default"}
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </Block>

      <div className="nk-divider divider md"></div>

      <Block>
        <BlockHead className="nk-block-head-line">
          <BlockTitle tag="h4" className="overline-title">
            Wallet Information
          </BlockTitle>
        </BlockHead>
        <div className="profile-ud-list">
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">User Type</span>
              <span className="profile-ud-value">{user?.data?.user?.userType}</span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Wallet Balance</span>
              <span className={`profile-ud-value text-capitalize`}>
                {formatter("NGN").format(user?.data?.wallet?.mainBalance ?? 0)}
              </span>
            </div>
          </div>
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Bonus / Cashback Balance</span>
              <span className="profile-ud-value text-capitalize text-success fw-bold">
                {formatter("NGN").format(user?.data?.wallet?.bonusBalance ?? 0)}
              </span>
            </div>
          </div>
          {typeof user?.data?.wallet?.commissionBalance === "number" && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Commission Balance</span>
                <span className="profile-ud-value text-capitalize">
                  {formatter("NGN").format(user?.data?.wallet?.commissionBalance ?? 0)}
                </span>
              </div>
            </div>
          )}
        </div>
      </Block>

      <div className="nk-divider divider md"></div>

      {/* ── Influencer Rules Section (shown only for influencer/micro-influencer) ── */}
      {(user?.data?.user?.userType === "influencer" ||
        user?.data?.user?.userType === "micro-influencer") && (
        <>
          <Block>
            <BlockHead className="nk-block-head-line">
              <BlockTitle tag="h4" className="overline-title">
                Influencer Rules
              </BlockTitle>
            </BlockHead>
            <div className="profile-ud-list">

              {/* Account Completion */}
              <div className="profile-ud-item">
                <div className="profile-ud wider">
                  <span className="profile-ud-label">Account Completion Bonus</span>
                  <span className="profile-ud-value">
                    <Badge
                      className="badge-sm badge-dot has-bg d-none d-sm-inline-flex me-2"
                      color={
                        user?.data?.user?.influencerRules?.accountCompletion?.isActive
                          ? "success"
                          : "danger"
                      }
                    >
                      <span>
                        {user?.data?.user?.influencerRules?.accountCompletion?.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </Badge>
                    {user?.data?.user?.influencerRules?.accountCompletion?.rewardAmount != null
                      ? `₦${user.data.user.influencerRules.accountCompletion.rewardAmount.toLocaleString()}`
                      : "Not configured"}
                  </span>
                </div>
              </div>

              {/* First Bill Payment */}
              <div className="profile-ud-item">
                <div className="profile-ud wider">
                  <span className="profile-ud-label">First Bill Payment Bonus</span>
                  <span className="profile-ud-value">
                    <Badge
                      className="badge-sm badge-dot has-bg d-none d-sm-inline-flex me-2"
                      color={
                        user?.data?.user?.influencerRules?.firstBillPayment?.isActive
                          ? "success"
                          : "danger"
                      }
                    >
                      <span>
                        {user?.data?.user?.influencerRules?.firstBillPayment?.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </Badge>
                    {user?.data?.user?.influencerRules?.firstBillPayment?.rewardAmount != null ? (
                      <>
                        ₦{user.data.user.influencerRules.firstBillPayment.rewardAmount.toLocaleString()}
                        {user?.data?.user?.influencerRules?.firstBillPayment?.minTransactionAmount > 0 && (
                          <span className="text-soft ms-2" style={{ fontSize: "12px" }}>
                            (Min ₦
                            {user.data.user.influencerRules.firstBillPayment.minTransactionAmount.toLocaleString()}
                            )
                          </span>
                        )}
                        {user?.data?.user?.influencerRules?.firstBillPayment?.transactionTypes?.length > 0 && (
                          <span className="text-soft ms-2" style={{ fontSize: "12px" }}>
                            [{user.data.user.influencerRules.firstBillPayment.transactionTypes.join(", ")}]
                          </span>
                        )}
                      </>
                    ) : (
                      "Not configured"
                    )}
                  </span>
                </div>
              </div>

              {/* Cumulative Volume Thresholds (TH1, TH2, TH3) */}
              {["th1", "th2", "th3"].map((tierKey, idx) => {
                const tier = user?.data?.user?.influencerRules?.transactionVolumeTiers?.[tierKey];
                return (
                  <div className="profile-ud-item" key={tierKey}>
                    <div className="profile-ud wider">
                      <span className="profile-ud-label">Volume Threshold {idx + 1} (TH{idx + 1})</span>
                      <span className="profile-ud-value">
                        <Badge
                          className="badge-sm badge-dot has-bg d-none d-sm-inline-flex me-2"
                          color={tier?.isActive ? "success" : "danger"}
                        >
                          <span>{tier?.isActive ? "Active" : "Disabled"}</span>
                        </Badge>
                        {tier?.rewardAmount != null ? (
                          <>
                            Reward: <strong>₦{Number(tier.rewardAmount || 0).toLocaleString()}</strong>
                            {" | Target: "}
                            <strong>₦{Number(tier.targetVolume || 0).toLocaleString()}</strong>
                          </>
                        ) : (
                          "Not configured"
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* KYC Completion */}
              <div className="profile-ud-item">
                <div className="profile-ud wider">
                  <span className="profile-ud-label">KYC Completion Bonus</span>
                  <span className="profile-ud-value">
                    <Badge
                      className="badge-sm badge-dot has-bg d-none d-sm-inline-flex me-2"
                      color={
                        user?.data?.user?.influencerRules?.kycCompletion?.isActive
                          ? "success"
                          : "danger"
                      }
                    >
                      <span>
                        {user?.data?.user?.influencerRules?.kycCompletion?.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </Badge>
                    {user?.data?.user?.influencerRules?.kycCompletion?.rewardAmount != null
                      ? `₦${user.data.user.influencerRules.kycCompletion.rewardAmount.toLocaleString()}`
                      : "Not configured"}
                  </span>
                </div>
              </div>

              {/* Referee First-Transaction Welcome Offer */}
              <div className="profile-ud-item">
                <div className="profile-ud wider">
                  <span className="profile-ud-label">Referee Welcome Cashback</span>
                  <span className="profile-ud-value">
                    <Badge
                      className="badge-sm badge-dot has-bg d-none d-sm-inline-flex me-2"
                      color={
                        user?.data?.user?.influencerRules?.refereeFirstTransaction?.isActive
                          ? "success"
                          : "danger"
                      }
                    >
                      <span>
                        {user?.data?.user?.influencerRules?.refereeFirstTransaction?.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </Badge>
                    {user?.data?.user?.influencerRules?.refereeFirstTransaction?.isActive ? (
                      <>
                        {user.data.user.influencerRules.refereeFirstTransaction.discountPercentage ?? 10}% (Cap ₦
                        {(user.data.user.influencerRules.refereeFirstTransaction.cap ?? 200).toLocaleString()})
                        {(user.data.user.influencerRules.refereeFirstTransaction.minTransactionAmount ?? 0) > 0 &&
                          ` | Min ₦${user.data.user.influencerRules.refereeFirstTransaction.minTransactionAmount.toLocaleString()}`}
                        {(user.data.user.influencerRules.refereeFirstTransaction.expiryDays ?? 0) > 0 &&
                          ` | Expires in ${user.data.user.influencerRules.refereeFirstTransaction.expiryDays}d`}
                      </>
                    ) : (
                      "Inactive"
                    )}
                  </span>
                </div>
              </div>

              {/* Social Links */}
              {user?.data?.user?.influencerSocials &&
                Object.values(user.data.user.influencerSocials).some(Boolean) && (
                  <div className="profile-ud-item">
                    <div className="profile-ud wider">
                      <span className="profile-ud-label">Social Pages</span>
                      <span className="profile-ud-value">
                        {["instagram", "tiktok", "youtube", "twitter", "facebook", "other"]
                          .filter((k) => user.data.user.influencerSocials[k])
                          .map((k) => `${k.toUpperCase()}: ${user.data.user.influencerSocials[k]}`)
                          .join(" • ")}
                      </span>
                    </div>
                  </div>
                )}

            </div>
          </Block>

          {/* ── Pending Rules (Queued for next week after current batch release) ── */}
          {user?.data?.user?.pendingInfluencerRules && (
            <Block className="mt-3">
              <div className="alert alert-warning py-2 px-3 mb-2" style={{ fontSize: "12px" }}>
                <strong>Pending Rules — Takes effect after this week&apos;s batch release</strong>
                {user?.data?.user?.pendingInfluencerRulesUpdatedAt && (
                  <span className="ms-2 text-soft">
                    (Queued {new Date(user.data.user.pendingInfluencerRulesUpdatedAt).toLocaleString()})
                  </span>
                )}
              </div>
              <div className="profile-ud-list">
                <div className="profile-ud-item">
                  <div className="profile-ud wider">
                    <span className="profile-ud-label">Pending Account / 1st Bill / KYC</span>
                    <span className="profile-ud-value">
                      Acct: {user.data.user.pendingInfluencerRules.accountCompletion?.isActive ? `₦${Number(user.data.user.pendingInfluencerRules.accountCompletion.rewardAmount || 0).toLocaleString()}` : "Off"}
                      {" • "}
                      1st Bill: {user.data.user.pendingInfluencerRules.firstBillPayment?.isActive ? `₦${Number(user.data.user.pendingInfluencerRules.firstBillPayment.rewardAmount || 0).toLocaleString()} (Min ₦${Number(user.data.user.pendingInfluencerRules.firstBillPayment.minTransactionAmount || 0).toLocaleString()})` : "Off"}
                      {" • "}
                      KYC: {user.data.user.pendingInfluencerRules.kycCompletion?.isActive ? `₦${Number(user.data.user.pendingInfluencerRules.kycCompletion.rewardAmount || 0).toLocaleString()}` : "Off"}
                    </span>
                  </div>
                </div>
                <div className="profile-ud-item">
                  <div className="profile-ud wider">
                    <span className="profile-ud-label">Pending Volume Tiers (TH1–TH3)</span>
                    <span className="profile-ud-value">
                      {["th1", "th2", "th3"]
                        .map((k, idx) => {
                          const t = user.data.user.pendingInfluencerRules.transactionVolumeTiers?.[k];
                          return t?.isActive
                            ? `TH${idx + 1}: ₦${Number(t.targetVolume || 0).toLocaleString()} → ₦${Number(t.rewardAmount || 0).toLocaleString()}`
                            : `TH${idx + 1}: Off`;
                        })
                        .join(" | ")}
                    </span>
                  </div>
                </div>
                <div className="profile-ud-item">
                  <div className="profile-ud wider">
                    <span className="profile-ud-label">Pending Referee Offer</span>
                    <span className="profile-ud-value">
                      {user.data.user.pendingInfluencerRules.refereeFirstTransaction?.isActive
                        ? `${user.data.user.pendingInfluencerRules.refereeFirstTransaction.discountPercentage ?? 10}% (Cap ₦${Number(user.data.user.pendingInfluencerRules.refereeFirstTransaction.cap ?? 200).toLocaleString()}, Min ₦${Number(user.data.user.pendingInfluencerRules.refereeFirstTransaction.minTransactionAmount || 0).toLocaleString()}, ${user.data.user.pendingInfluencerRules.refereeFirstTransaction.expiryDays || 0}d)`
                        : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
            </Block>
          )}

          <div className="nk-divider divider md"></div>
        </>
      )}

      {/* ── KYC Verification & Tier Status Block ── */}
      <Block>
        <BlockHead className="nk-block-head-line">
          <BlockBetween>
            <BlockTitle tag="h4" className="overline-title">
              KYC & Verification Status
            </BlockTitle>
            {hasPermission("users.update") && (
              <Button
                color="primary"
                size="sm"
                outline
                onClick={() => {
                  setTargetTier(kycTier);
                  setShowOverrideModal(true);
                }}
              >
                <Icon name="shield-check" className="me-1" />
                <span>Override KYC Tier</span>
              </Button>
            )}
          </BlockBetween>
        </BlockHead>
        <div className="profile-ud-list">
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Current KYC Tier</span>
              <span className="profile-ud-value">
                <Badge
                  color={kycTier === 3 ? "success" : kycTier === 2 ? "primary" : "secondary"}
                  className="badge-dim"
                  style={{ fontSize: "0.85rem", padding: "6px 12px" }}
                >
                  <Icon name="shield-check" className="me-1" />
                  Tier {kycTier} - {kycTier === 3 ? "Enhanced" : kycTier === 2 ? "Verified" : "Basic"}
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Tier 1 (Email)</span>
              <span className="profile-ud-value">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex"
                  color={userObj?.emailVerifiedAt ? "success" : "danger"}
                >
                  <span>{userObj?.emailVerifiedAt ? "Verified" : "Not Verified"}</span>
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Tier 2 (BVN)</span>
              <span className="profile-ud-value">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex"
                  color={userObj?.bvnVerified ? "success" : "danger"}
                >
                  <span>{userObj?.bvnVerified ? "Verified" : "Not Verified"}</span>
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Tier 2 (NIN)</span>
              <span className="profile-ud-value">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex"
                  color={hasNin ? "success" : "warning"}
                >
                  <span>{hasNin ? "Provided / Verified" : "Not Provided"}</span>
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Tier 3 Status</span>
              <span className="profile-ud-value">
                <Badge
                  color={
                    tier3Kyc?.status === "approved" || tier3Kyc?.status === "verified"
                      ? "success"
                      : tier3Kyc?.status === "pending"
                      ? "warning"
                      : tier3Kyc?.status === "rejected"
                      ? "danger"
                      : "secondary"
                  }
                  className="badge-dim"
                >
                  {tier3Kyc?.status === "approved" || tier3Kyc?.status === "verified"
                    ? "Verified"
                    : tier3Kyc?.status === "pending"
                    ? "Pending Review"
                    : tier3Kyc?.status === "rejected"
                    ? "Rejected"
                    : "Not Submitted"}
                </Badge>
              </span>
            </div>
          </div>

          {tier3Kyc?.submittedAt && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Tier 3 Submitted At</span>
                <span className="profile-ud-value">
                  {formatDateWithTime(tier3Kyc.submittedAt)}
                </span>
              </div>
            </div>
          )}

          {tier3Kyc?.reviewedAt && (
            <div className="profile-ud-item">
              <div className="profile-ud wider">
                <span className="profile-ud-label">Tier 3 Reviewed At</span>
                <span className="profile-ud-value">
                  {formatDateWithTime(tier3Kyc.reviewedAt)}
                </span>
              </div>
            </div>
          )}
        </div>

        {tier3Kyc?.status === "rejected" && tier3Kyc?.rejectionReason && (
          <Alert color="danger" className="mt-3">
            <div className="d-flex align-items-center">
              <Icon name="alert-circle" className="me-2" style={{ fontSize: "1.25rem" }} />
              <div>
                <strong>Rejection Reason: </strong>
                <span>{tier3Kyc.rejectionReason}</span>
              </div>
            </div>
          </Alert>
        )}

        {/* Tier 3 Artifacts Review Cards */}
        {(tier3Kyc?.addressProof || tier3Kyc?.facialVerification || tier3Kyc?.governmentId) && (
          <div className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="overline-title text-primary mb-0">Tier 3 Submitted Documents</h6>
              {tier3Kyc?.status === "pending" && hasPermission("users.update") && (
                <div className="d-flex gap-2">
                  <Button
                    color="success"
                    size="sm"
                    onClick={() => setShowApproveModal(true)}
                    disabled={isReviewingKyc}
                  >
                    <Icon name="check" className="me-1" />
                    <span>Approve Tier 3</span>
                  </Button>
                  <Button
                    color="danger"
                    size="sm"
                    onClick={() => {
                      setRejectionReason("");
                      setShowRejectModal(true);
                    }}
                    disabled={isReviewingKyc}
                  >
                    <Icon name="cross" className="me-1" />
                    <span>Reject Tier 3</span>
                  </Button>
                </div>
              )}
            </div>

            <Row className="g-3">
              {/* 1. Proof of Address */}
              {(() => {
                const addrDocUrl = tier3Kyc?.addressProof?.url || tier3Kyc?.addressProof?.documentUrl;
                const addrText = tier3Kyc?.addressProof?.address || tier3Kyc?.addressProof?.addressLine1 || "N/A";
                const selfieDocUrl = tier3Kyc?.facialVerification?.url || tier3Kyc?.facialVerification?.selfieUrl;
                const govtDocUrl = tier3Kyc?.governmentId?.url || tier3Kyc?.governmentId?.documentUrl;

                return (
                  <>
                    <Col md="4">
                      <Card className="card-bordered h-100">
                        <CardBody className="p-3">
                          <div className="d-flex align-items-center mb-2">
                            <div className="user-avatar bg-info-dim sm me-2">
                              <Icon name="map-pin" />
                            </div>
                            <h6 className="title mb-0" style={{ fontSize: "0.9rem" }}>1. Proof of Address</h6>
                          </div>
                          <div className="text-muted small mb-2">
                            <div><strong>Address:</strong> {addrText}</div>
                            <div><strong>City / State:</strong> {tier3Kyc?.addressProof?.city || "N/A"}, {tier3Kyc?.addressProof?.state || "N/A"}</div>
                            <div><strong>Country:</strong> {tier3Kyc?.addressProof?.country || "Nigeria"}</div>
                            {tier3Kyc?.addressProof?.postalCode && (
                              <div><strong>Postal:</strong> {tier3Kyc.addressProof.postalCode}</div>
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
                              <Icon name="eye" className="me-1" /> View Address Proof
                            </Button>
                          ) : (
                            <span className="text-muted small">No document URL</span>
                          )}
                        </CardBody>
                      </Card>
                    </Col>

                    {/* 2. Facial Verification */}
                    <Col md="4">
                      <Card className="card-bordered h-100">
                        <CardBody className="p-3">
                          <div className="d-flex align-items-center mb-2">
                            <div className="user-avatar bg-warning-dim sm me-2">
                              <Icon name="camera" />
                            </div>
                            <h6 className="title mb-0" style={{ fontSize: "0.9rem" }}>2. Facial Verification</h6>
                          </div>
                          <div className="text-center my-2">
                            {selfieDocUrl ? (
                              <img
                                src={selfieDocUrl}
                                alt="Selfie"
                                style={{
                                  width: "70px",
                                  height: "70px",
                                  borderRadius: "50%",
                                  objectFit: "cover",
                                  border: "2px solid #ddd",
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
                              <span className="text-muted small">No selfie submitted</span>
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
                        </CardBody>
                      </Card>
                    </Col>

                    {/* 3. Government ID */}
                    <Col md="4">
                      <Card className="card-bordered h-100">
                        <CardBody className="p-3">
                          <div className="d-flex align-items-center mb-2">
                            <div className="user-avatar bg-success-dim sm me-2">
                              <Icon name="card-view" />
                            </div>
                            <h6 className="title mb-0" style={{ fontSize: "0.9rem" }}>3. Government ID</h6>
                          </div>
                          <div className="text-muted small mb-2">
                            <div>
                              <strong>ID Type:</strong>{" "}
                              <span className="text-uppercase">{tier3Kyc?.governmentId?.idType || "N/A"}</span>
                            </div>
                            <div>
                              <strong>ID Number:</strong> {tier3Kyc?.governmentId?.idNumber || "N/A"}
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
                                  title: `Government ID (${tier3Kyc?.governmentId?.idType || "Document"})`,
                                  url: govtDocUrl,
                                });
                                setPreviewDocModal(true);
                              }}
                            >
                              <Icon name="eye" className="me-1" /> View ID Document
                            </Button>
                          ) : (
                            <span className="text-muted small">No document URL</span>
                          )}
                        </CardBody>
                      </Card>
                    </Col>
                  </>
                );
              })()}
            </Row>
          </div>
        )}
      </Block>

      <div className="nk-divider divider md"></div>

      <Block>
        <BlockHead className="nk-block-head-line">
          <BlockTitle tag="h4" className="overline-title">
            Account Information
          </BlockTitle>
        </BlockHead>
        <div className="profile-ud-list">
          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Email Verified</span>
              <span className="profile-ud-value ccap">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                  color={statusColor(!!user?.data?.user?.emailVerifiedAt)}
                >
                  <span className="ccap ">{user?.data?.user?.emailVerifiedAt ? "Verified" : "Not verified"}</span>
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Account Status</span>
              <span className="profile-ud-value ccap">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                  color={statusColor(user?.data?.user?.status)}
                >
                  <span className="ccap ">{user?.data?.user?.status}</span>
                </Badge>
              </span>
            </div>
          </div>

          <div className="profile-ud-item">
            <div className="profile-ud wider">
              <span className="profile-ud-label">Phone Number Status</span>

              <span className="profile-ud-value ccap">
                <Badge
                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                  color={statusColor(!!user?.data?.user?.phoneVerifiedAt)}
                >
                  <span className="ccap ">{user?.data?.user?.phoneVerifiedAt ? "Verified" : "Not verified"}</span>
                </Badge>
              </span>
            </div>
          </div>

          {(() => {
            const isBvnVerified = Boolean(user?.data?.user?.bvnVerified);
            const isBvnValidated = Boolean(user?.data?.user?.bvnValidated);
            const canViewBvn = Boolean(
              (isBvnVerified || isBvnValidated || user?.data?.user?.hasBvn) &&
              hasPermission("users.view_bvn")
            );

            return (
              <>
                <div className="profile-ud-item">
                  <div className="profile-ud wider">
                    <span className="profile-ud-label">BVN Verified</span>
                    <span className="profile-ud-value ccap">
                      <Badge
                        className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                        color={statusColor(isBvnVerified)}
                      >
                        <span className="ccap ">{isBvnVerified ? "Yes" : "No"}</span>
                      </Badge>
                    </span>
                  </div>
                </div>

                <div className="profile-ud-item">
                  <div className="profile-ud wider">
                    <span className="profile-ud-label">BVN Validated</span>
                    <span className="profile-ud-value ccap">
                      <Badge
                        className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                        color={statusColor(isBvnValidated)}
                      >
                        <span className="ccap ">{isBvnValidated ? "Yes" : "No"}</span>
                      </Badge>
                    </span>
                  </div>
                </div>

                {canViewBvn && (
                  <div className="profile-ud-item">
                    <div className="profile-ud wider">
                      <span className="profile-ud-label">View User BVN</span>
                      <span className="profile-ud-value ccap">
                        <Button
                          onClick={() => {
                            setShowViewBVN(true);
                          }}
                          size={"sm"}
                          color={"primary"}
                        >
                          View
                        </Button>
                      </span>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </Block>

      {/* FORM EDIT */}
      <Modal isOpen={showViewBVN} toggle={() => setShowViewBVN(false)} className="modal-dialog-centered" size="sm">
        <ModalBody>
          <a href="#cancel" className="close">
            {" "}
            <Icon
              name="cross-sm"
              onClick={(ev) => {
                ev.preventDefault();
                setShowViewBVN(false);
              }}
            ></Icon>
          </a>
          <div className="p-2">
            <h5 className="title">View User BVN</h5>
            {bvn ? (
              <div className="nk-tnx-details mt-sm-3">
                <Row className="gy-3">
                  <Col lg={6}>
                    <span className="sub-text">BVN</span>
                    <span className="caption-text">{bvn}</span>
                  </Col>
                </Row>
              </div>
            ) : (
              <div className="mt-4">
                <form onSubmit={handleSubmit(handleViewBVN)}>
                  <Row className="g-3">
                    <Col size="12">
                      <div className="form-group">
                        <div className="form-label-group">
                          <label className="form-label" htmlFor="password">
                            Passcode
                          </label>
                        </div>
                        <div className="form-control-wrap">
                          <a
                            href="#password"
                            onClick={(ev) => {
                              ev.preventDefault();
                              setPassState(!passState);
                            }}
                            className={`form-icon lg form-icon-right passcode-switch ${
                              passState ? "is-hidden" : "is-shown"
                            }`}
                          >
                            <Icon name="eye" className="passcode-icon icon-show"></Icon>

                            <Icon name="eye-off" className="passcode-icon icon-hide"></Icon>
                          </a>
                          <input
                            type={passState ? "text" : "password"}
                            id="password"
                            {...register("password", { required: "This field is required" })}
                            // defaultValue="password"
                            placeholder="Enter your passcode"
                            className={`form-control-lg form-control ${passState ? "is-hidden" : "is-shown"}`}
                          />
                          {errors.password && <span className="invalid">{errors.password.message}</span>}
                        </div>
                      </div>

                      <Button color="primary" type="submit">
                        <Icon className="plus"></Icon>
                        <span>View User BVN</span>
                      </Button>
                    </Col>
                  </Row>
                </form>
              </div>
            )}
          </div>
        </ModalBody>
      </Modal>

      {showViewBVN && <div className="toggle-overlay" onClick={() => setShowViewBVN(false)}></div>}

      {/* APPROVE TIER 3 MODAL */}
      <Modal isOpen={showApproveModal} toggle={() => setShowApproveModal(false)} className="modal-dialog-centered">
        <ModalBody>
          <a
            href="#cancel"
            onClick={(ev) => {
              ev.preventDefault();
              setShowApproveModal(false);
            }}
            className="close"
          >
            <Icon name="cross-sm" />
          </a>
          <div className="p-3 text-center">
            <div className="user-avatar bg-success-dim lg mx-auto mb-3">
              <Icon name="check" style={{ fontSize: "1.75rem" }} />
            </div>
            <h5 className="title">Approve Tier 3 Verification</h5>
            <p className="text-muted mt-2">
              Are you sure you want to approve this Tier 3 KYC application for{" "}
              <strong>
                {userObj?.firstname} {userObj?.lastname}
              </strong>
              ? This will immediately upgrade the user to <strong>Tier 3</strong> and apply enhanced transaction limits.
            </p>
            <div className="d-flex justify-content-center gap-3 mt-4">
              <Button color="light" onClick={() => setShowApproveModal(false)}>
                Cancel
              </Button>
              <Button color="success" onClick={handleApproveTier3} disabled={isReviewingKyc}>
                {isReviewingKyc ? <Spinner size="sm" /> : "Confirm Approval"}
              </Button>
            </div>
          </div>
        </ModalBody>
      </Modal>

      {/* REJECT TIER 3 MODAL */}
      <Modal isOpen={showRejectModal} toggle={() => setShowRejectModal(false)} className="modal-dialog-centered">
        <ModalBody>
          <a
            href="#cancel"
            onClick={(ev) => {
              ev.preventDefault();
              setShowRejectModal(false);
            }}
            className="close"
          >
            <Icon name="cross-sm" />
          </a>
          <div className="p-3">
            <div className="text-center mb-3">
              <div className="user-avatar bg-danger-dim lg mx-auto mb-3">
                <Icon name="cross" style={{ fontSize: "1.75rem" }} />
              </div>
              <h5 className="title">Reject Tier 3 Verification</h5>
              <p className="text-muted">
                Please provide a clear reason for rejecting this application. This reason will be displayed to the user.
              </p>
            </div>
            <form onSubmit={handleRejectTier3}>
              <div className="form-group">
                <label className="form-label" htmlFor="rejectionReason">
                  Rejection Reason <span className="text-danger">*</span>
                </label>
                <div className="form-control-wrap">
                  <Input
                    type="textarea"
                    id="rejectionReason"
                    rows="3"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Utility bill is older than 3 months, selfie is blurry, ID is expired..."
                    required
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button color="light" type="button" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </Button>
                <Button color="danger" type="submit" disabled={isReviewingKyc || !rejectionReason.trim()}>
                  {isReviewingKyc ? <Spinner size="sm" /> : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </div>
        </ModalBody>
      </Modal>

      {/* OVERRIDE KYC TIER MODAL */}
      <Modal isOpen={showOverrideModal} toggle={() => setShowOverrideModal(false)} className="modal-dialog-centered">
        <ModalBody>
          <a
            href="#cancel"
            onClick={(ev) => {
              ev.preventDefault();
              setShowOverrideModal(false);
            }}
            className="close"
          >
            <Icon name="cross-sm" />
          </a>
          <div className="p-3">
            <h5 className="title mb-3">Manual KYC Tier Override</h5>
            <p className="text-muted small">
              Manually change the user's KYC tier. This action will be recorded in the system audit logs.
            </p>
            <form onSubmit={handleOverrideTier}>
              <div className="form-group">
                <label className="form-label" htmlFor="targetTier">
                  Target KYC Tier
                </label>
                <Input
                  type="select"
                  id="targetTier"
                  value={targetTier}
                  onChange={(e) => setTargetTier(e.target.value)}
                >
                  <option value={1}>Tier 1 - Basic (Email verified)</option>
                  <option value={2}>Tier 2 - Verified (BVN / NIN)</option>
                  <option value={3}>Tier 3 - Enhanced (Full Documentation)</option>
                </Input>
              </div>
              <div className="form-group mt-3">
                <label className="form-label" htmlFor="overrideReason">
                  Audit Reason / Notes (Optional)
                </label>
                <Input
                  type="textarea"
                  id="overrideReason"
                  rows="2"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. In-person branch verification, VIP account clearance..."
                />
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button color="light" type="button" onClick={() => setShowOverrideModal(false)}>
                  Cancel
                </Button>
                <Button color="primary" type="submit" disabled={isOverridingTier}>
                  {isOverridingTier ? <Spinner size="sm" /> : "Update Tier"}
                </Button>
              </div>
            </form>
          </div>
        </ModalBody>
      </Modal>

      {/* PREVIEW DOCUMENT / IMAGE MODAL */}
      <Modal isOpen={previewDocModal} toggle={() => setPreviewDocModal(false)} className="modal-dialog-centered" size="lg">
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
    </React.Fragment>
  );
};

export default Details;
