import React, { useState } from "react";
import {
  Button,
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  UncontrolledDropdown,
} from "reactstrap";
import {
  BlockBetween,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Icon,
  BlockDes,
} from "../../../../components/Component";

import toast from "react-hot-toast";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  useFinanceUser,
  useGetSingleUser,
  useUpdateUserStatus,
  useUpdateWithdrawalRestriction,
  useUpdateUserType,
  useGetUserWalletTransactions,
  useGetUserServiceTransactions,
} from "../../../../api/users/user";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import FaqTable from "../faq/faqTable";
import AddModal from "./AddModal";
import UserTypeModal from "./userTypeModal";
import WithdrawalRestrictionModal from "./WithdrawalRestrictionModal";
import Details from "./details/details";
import ReferralUserList from "./details/referral-table";
import { formatter } from "../../../../utils/Utils";
import GiftcardTable from "../giftcards/table";
import WalletTxnTable from "../wallet/wallet-txn-table";
import { UserWalletFilterOptions } from "../wallet/data";
import { ServiceTransactionTable } from "../transactions/service-txns-table";
import { useGetGiftcardTransactions } from "../../../../api/giftcard";
import { useGetAssetsTransactions } from "../../../../api/assets";
import AssetsTable from "../assets/table";
import { usePermission } from "../../../../utils/usePermission";
import SendAnnouncementModal from "./SendAnnouncement";
import { useCreateAnnouncement } from "../../../../api/announcement";
import "./UserDetails.css";

const UserDetailsPage = () => {
  const { hasPermission } = usePermission();

  const [selected, setSelected] = useState([]);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);

  const { userId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "details";

  const itemsPerPage = searchParams.get("limit") ?? 100;
  const currentPage = searchParams.get("page") ?? 1;
  const status = searchParams.get("status") ?? "";
  const search = searchParams.get("search") ?? "";
  const type = searchParams.get("type") ?? "";
  const serviceType = searchParams.get("serviceType") ?? "";
  const service = searchParams.get("service") ?? "";
  const provider = searchParams.get("provider") ?? "";
  const channel = searchParams.get("channel") ?? "";
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? "";

  const { mutate: createAnnouncement } = useCreateAnnouncement();

  // Wallet Transactions (user-scoped endpoint with per-user summary)
  const { isLoading: fetchingTransactions, data: userWalletTransactions } = useGetUserWalletTransactions(
    userId,
    currentPage,
    itemsPerPage,
    {
      status,
      search,
      type,
      provider,
      startDate,
      endDate,
    },
    { enabled: Boolean(userId && activeTab === "wallet") },
  );

  // Service Transactions (user-scoped endpoint with per-user summary)
  const { isLoading: fetchingServiceTxns, data: userServiceTransactions } = useGetUserServiceTransactions(
    userId,
    currentPage,
    itemsPerPage,
    {
      status,
      search,
      type: serviceType || type,
      provider,
      channel,
      service,
      startDate,
      endDate,
    },
    { enabled: Boolean(userId && activeTab === "services") },
  );

  const { isLoading: fetchingGiftcards, data: giftcards } = useGetGiftcardTransactions(
    currentPage,
    itemsPerPage,
    status,
    search,
    channel,
    startDate,
    endDate,
    userId,
  );

  const { isLoading: fetchingAssets, data: assets } = useGetAssetsTransactions(
    currentPage,
    itemsPerPage,
    status,
    search,
    channel,
    startDate,
    endDate,
    userId,
  );

  const { data: user, isLoading } = useGetSingleUser(userId);

  const { mutate: financeUser } = useFinanceUser(userId);
  const { mutate: updateUserStatus } = useUpdateUserStatus(userId);
  const { mutate: updateWithdrawalRestriction, isLoading: isUpdatingWithdrawalRestriction } =
    useUpdateWithdrawalRestriction(userId);
  const { mutate: updateUserType } = useUpdateUserType(userId);

  const userSummary = user?.data?.summary;

  const copyAccountDetails = (id, data) => {
    let account = data?.find((item) => item?._id === id);
    if (account) {
      let text = `Account Name: ${account?.accountName}
                  Account Number: ${account?.accountNumber}
                  Bank Name: ${account.bankName}`;

      navigator.clipboard.writeText(text);
      toast("Copied to clipboard");
    }
  };

  const ActionOptions = ({ id }) => (
    <ul className="nk-tb-actions gx-1 my-n1">
      <li>
        <UncontrolledDropdown>
          <DropdownToggle tag="a" className="btn btn-trigger dropdown-toggle btn-icon me-n1">
            <Icon name="more-h"></Icon>
          </DropdownToggle>
          <DropdownMenu end>
            <ul className="link-list-opt no-bdr">
              <li>
                <DropdownItem
                  tag="a"
                  href="#"
                  onClick={(ev) => {
                    ev.preventDefault();
                    copyAccountDetails(id, user?.data?.bankAccounts);
                  }}
                >
                  <Icon name="copy"></Icon>
                  <span>Copy details</span>
                </DropdownItem>
              </li>
            </ul>
          </DropdownMenu>
        </UncontrolledDropdown>
      </li>
    </ul>
  );

  const StaticAccActionOptions = ({ id }) => (
    <ul className="nk-tb-actions gx-1 my-n1">
      <li>
        <UncontrolledDropdown>
          <DropdownToggle tag="a" className="btn btn-trigger dropdown-toggle btn-icon me-n1">
            <Icon name="more-h"></Icon>
          </DropdownToggle>
          <DropdownMenu end>
            <ul className="link-list-opt no-bdr">
              <li>
                <DropdownItem
                  tag="a"
                  href="#"
                  onClick={(ev) => {
                    ev.preventDefault();
                    copyAccountDetails(id, user?.data?.staticAccount);
                  }}
                >
                  <Icon name="copy"></Icon>
                  <span>Copy details</span>
                </DropdownItem>
              </li>
            </ul>
          </DropdownMenu>
        </UncontrolledDropdown>
      </li>
    </ul>
  );

  const VirtualAcActionOptions = ({ id }) => (
    <ul className="nk-tb-actions gx-1 my-n1">
      <li>
        <UncontrolledDropdown>
          <DropdownToggle tag="a" className="btn btn-trigger dropdown-toggle btn-icon me-n1">
            <Icon name="more-h"></Icon>
          </DropdownToggle>
          <DropdownMenu end>
            <ul className="link-list-opt no-bdr">
              <li>
                <DropdownItem
                  tag="a"
                  href="#"
                  onClick={(ev) => {
                    ev.preventDefault();
                    copyAccountDetails(id, user?.data?.virtualAccounts);
                  }}
                >
                  <Icon name="copy"></Icon>
                  <span>Copy details</span>
                </DropdownItem>
              </li>
            </ul>
          </DropdownMenu>
        </UncontrolledDropdown>
      </li>
    </ul>
  );

  const RestrictActionOptions = ({ id }) => (
    <ul className="nk-tb-actions gx-1 my-n1">
      <li>
        <UncontrolledDropdown>
          {(hasPermission("users.manage_wallet") ||
            hasPermission("users.suspend") ||
            hasPermission("users.update")) && (
            <DropdownToggle tag="a" className="btn btn-trigger dropdown-toggle btn-icon me-n1">
              <Icon name="more-v"></Icon>
            </DropdownToggle>
          )}
          <DropdownMenu end>
            <ul className="link-list-opt no-bdr">
              {hasPermission("users.manage_wallet") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#"
                    onClick={(ev) => {
                      ev.preventDefault();
                      toggleModal("finance");
                    }}
                  >
                    <Icon name="tranx-fill" /> <span>Finance User</span>
                  </DropdownItem>
                </li>
              )}
              {hasPermission("users.update") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#"
                    onClick={(ev) => {
                      ev.preventDefault();
                      toggleModal("userType");
                    }}
                  >
                    <Icon name="user-check-fill" /> <span>Change User Type</span>
                  </DropdownItem>
                </li>
              )}
              {hasPermission("alerts.create") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#view"
                    onClick={(ev) => {
                      ev.preventDefault();
                      setSelected([id]);
                      setShowAnnouncementModal(true);
                    }}
                  >
                    <Icon name="inbox-fill"></Icon>
                    <span>Send Announcement</span>
                  </DropdownItem>
                </li>
              )}
              {hasPermission("users.suspend") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#"
                    onClick={(ev) => {
                      ev.preventDefault();
                      updateUserStatus({
                        status: user?.data?.user?.status === "active" ? "inactive" : "active",
                      });
                    }}
                  >
                    <Icon name="na" className={`${user?.data?.user?.status === "active" && "text-danger"}`}></Icon>
                    <span className={`${user?.data?.user?.status === "active" && "text-danger"}`}>
                      {user?.data?.user?.status === "active" ? "Restrict" : "Unrestrict"}
                    </span>
                  </DropdownItem>
                </li>
              )}
              {hasPermission("users.suspend") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#"
                    onClick={(ev) => {
                      ev.preventDefault();
                      updateUserStatus({
                        status: user?.data?.user?.status === "shadow-banned" ? "active" : "shadow-banned",
                      });
                    }}
                  >
                    <Icon name="user-cross" className={`${user?.data?.user?.status !== "shadow-banned" && "text-warning"}`}></Icon>
                    <span className={`${user?.data?.user?.status !== "shadow-banned" && "text-warning"}`}>
                      {user?.data?.user?.status === "shadow-banned" ? "Unshadowban User" : "Shadowban User"}
                    </span>
                  </DropdownItem>
                </li>
              )}
              {hasPermission("users.suspend") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#withdrawal-restriction"
                    onClick={(ev) => {
                      ev.preventDefault();
                      toggleModal("withdrawalRestriction");
                    }}
                  >
                    <Icon
                      name={user?.data?.user?.withdrawalDisabled ? "unlock" : "lock"}
                      className={user?.data?.user?.withdrawalDisabled ? "text-success" : "text-warning"}
                    ></Icon>
                    <span className={user?.data?.user?.withdrawalDisabled ? "text-success" : "text-warning"}>
                      {user?.data?.user?.withdrawalDisabled ? "Enable Withdrawals" : "Disable Withdrawals"}
                    </span>
                  </DropdownItem>
                </li>
              )}
              {user?.data?.user?.status !== "fraudulent" && hasPermission("users.suspend") && (
                <li>
                  <DropdownItem
                    tag="a"
                    href="#suspend"
                    onClick={(ev) => {
                      ev.preventDefault();
                      updateUserStatus({ status: "fraudulent" });
                    }}
                  >
                    <Icon name="report"></Icon>
                    <span>Flag as Fraud.</span>
                  </DropdownItem>
                </li>
              )}
            </ul>
          </DropdownMenu>
        </UncontrolledDropdown>
      </li>
    </ul>
  );

  const onFormSubmit = () => {
    closeModal();
  };

  const [view, setView] = useState({
    finance: false,
    userType: false,
    withdrawalRestriction: false,
  });

  const toggleModal = (type) => {
    setView({
      finance: type === "finance",
      userType: type === "userType",
      withdrawalRestriction: type === "withdrawalRestriction",
    });
  };

  const userTypeFormData = {
    userType: user?.data?.user?.userType || "regular",
    influencerRules: {
      accountCompletion: {
        isActive: user?.data?.user?.influencerRules?.accountCompletion?.isActive ?? false,
        rewardAmount: user?.data?.user?.influencerRules?.accountCompletion?.rewardAmount ?? 0,
      },
      firstBillPayment: {
        isActive: user?.data?.user?.influencerRules?.firstBillPayment?.isActive ?? false,
        rewardAmount: user?.data?.user?.influencerRules?.firstBillPayment?.rewardAmount ?? 0,
        minTransactionAmount:
          user?.data?.user?.influencerRules?.firstBillPayment?.minTransactionAmount ?? 0,
        transactionTypes:
          user?.data?.user?.influencerRules?.firstBillPayment?.transactionTypes ?? [],
      },
      transactionVolumeTiers: {
        th1: {
          isActive:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th1?.isActive ?? false,
          targetVolume:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th1?.targetVolume ?? 0,
          rewardAmount:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th1?.rewardAmount ?? 0,
        },
        th2: {
          isActive:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th2?.isActive ?? false,
          targetVolume:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th2?.targetVolume ?? 0,
          rewardAmount:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th2?.rewardAmount ?? 0,
        },
        th3: {
          isActive:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th3?.isActive ?? false,
          targetVolume:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th3?.targetVolume ?? 0,
          rewardAmount:
            user?.data?.user?.influencerRules?.transactionVolumeTiers?.th3?.rewardAmount ?? 0,
        },
      },
      kycCompletion: {
        isActive: user?.data?.user?.influencerRules?.kycCompletion?.isActive ?? false,
        rewardAmount: user?.data?.user?.influencerRules?.kycCompletion?.rewardAmount ?? 0,
      },
      refereeFirstTransaction: {
        isActive: user?.data?.user?.influencerRules?.refereeFirstTransaction?.isActive ?? false,
        discountPercentage:
          user?.data?.user?.influencerRules?.refereeFirstTransaction?.discountPercentage ?? 10,
        cap: user?.data?.user?.influencerRules?.refereeFirstTransaction?.cap ?? 200,
        minTransactionAmount:
          user?.data?.user?.influencerRules?.refereeFirstTransaction?.minTransactionAmount ?? 0,
        expiryDays:
          user?.data?.user?.influencerRules?.refereeFirstTransaction?.expiryDays ?? 0,
      },
    },
    pendingInfluencerRules: user?.data?.user?.pendingInfluencerRules || null,
    influencerSocials: {
      instagram: user?.data?.user?.influencerSocials?.instagram || "",
      tiktok: user?.data?.user?.influencerSocials?.tiktok || "",
      youtube: user?.data?.user?.influencerSocials?.youtube || "",
      twitter: user?.data?.user?.influencerSocials?.twitter || "",
      facebook: user?.data?.user?.influencerSocials?.facebook || "",
      other: user?.data?.user?.influencerSocials?.other || "",
      notes: user?.data?.user?.influencerSocials?.notes || "",
    },
  };

  const onSubmitUserType = (data) => {
    const payload = {
      userType: data.userType,
    };
    if (data.userType === "influencer" || data.userType === "micro-influencer") {
      payload.influencerRules = data.influencerRules;
      if (data.influencerSocials) {
        payload.influencerSocials = data.influencerSocials;
      }
    }
    updateUserType(payload);
    closeModal();
  };

  // resets forms
  const resetForm = () => {
    // setFormData({
    //   name: "",
    //   status: "",
    // });
  };

  const closeModal = () => {
    setView({ finance: false, userType: false, withdrawalRestriction: false });
    resetForm();

    setShowAnnouncementModal(false);
    setSelected([]);
  };

  const handleWithdrawalRestrictionConfirm = (payload) => {
    updateWithdrawalRestriction(payload, {
      onSuccess: () => {
        closeModal();
      },
    });
  };

  return (
    <>
      <Head title="User Details"></Head>

      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockDes className="text-soft">
                <p className="fs-12px text-uppercase fw-bold text-muted mb-1">User Details</p>
              </BlockDes>
              <div className="d-flex align-items-center gap-2">
                <BlockTitle page className="mb-0">
                  {user?.data?.user?.firstname} {user?.data?.user?.lastname}
                </BlockTitle>
                {user?.data?.user?.status && (
                  <span
                    className={`badge badge-sm badge-dim rounded-pill ${
                      user?.data?.user?.status === "active"
                        ? "bg-success-dim text-success"
                        : user?.data?.user?.status === "suspended" || user?.data?.user?.status === "fraudulent"
                        ? "bg-danger-dim text-danger"
                        : "bg-warning-dim text-warning"
                    }`}
                  >
                    {user?.data?.user?.status}
                  </span>
                )}
                {(user?.data?.user?.isDeleted || user?.data?.user?.deletedAt) && (
                  <span className="badge badge-sm badge-dim rounded-pill bg-danger-dim text-danger">
                    Deleted
                  </span>
                )}
                {user?.data?.user?.withdrawalDisabled && (
                  <span className="badge badge-sm badge-dim rounded-pill bg-warning-dim text-warning">
                    Withdrawals Disabled
                  </span>
                )}
              </div>
            </BlockHeadContent>

            <BlockHeadContent>
              <Button color="light" outline className="bg-white d-none d-sm-inline-flex" onClick={() => navigate(-1)}>
                <Icon name="arrow-left"></Icon>
                <span>Back</span>
              </Button>
              <a
                href="#back"
                onClick={(ev) => {
                  ev.preventDefault();
                  navigate(-1);
                }}
                className="btn btn-icon btn-outline-light bg-white d-inline-flex d-sm-none"
              >
                <Icon name="arrow-left"></Icon>
              </a>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        {/* User Balances Strip */}
        <div className="ud-balance-strip mb-4">
          <div className="ud-balance-card ud-balance-card-main">
            <div className="ud-balance-icon">
              <Icon name="wallet" />
            </div>
            <div className="ud-balance-details">
              <span className="ud-balance-label">Wallet Balance</span>
              <span className="ud-balance-amount">
                {formatter("NGN").format(user?.data?.wallet?.mainBalance ?? 0)}
              </span>
            </div>
          </div>

          <div className="ud-balance-card ud-balance-card-bonus">
            <div className="ud-balance-icon">
              <Icon name="coins" />
            </div>
            <div className="ud-balance-details">
              <div className="ud-balance-label">
                <span>Bonus / Cashback</span>
                <span className="ud-balance-badge">Cashback</span>
              </div>
              <span className="ud-balance-amount text-success">
                {formatter("NGN").format(user?.data?.wallet?.bonusBalance ?? 0)}
              </span>
            </div>
          </div>

          {(user?.data?.user?.userType === "influencer" ||
            user?.data?.user?.userType === "micro-influencer" ||
            (user?.data?.wallet?.lockedReferralRewards ?? 0) > 0) && (
            <div className="ud-balance-card ud-balance-card-commission">
              <div className="ud-balance-icon">
                <Icon name="lock" />
              </div>
              <div className="ud-balance-details">
                <div className="ud-balance-label">
                  <span>Referral Escrow</span>
                  <span className="ud-balance-badge">Weekly</span>
                </div>
                <span className="ud-balance-amount text-warning">
                  {formatter("NGN").format(user?.data?.wallet?.lockedReferralRewards ?? 0)}
                </span>
              </div>
            </div>
          )}

          {(user?.data?.user?.clawbackFlagged || (user?.data?.user?.clawbackOwedBalance ?? 0) > 0) && (
            <div className="ud-balance-card ud-balance-card-pnl-negative">
              <div className="ud-balance-icon">
                <Icon name="alert-circle" />
              </div>
              <div className="ud-balance-details">
                <div className="ud-balance-label">
                  <span>Clawback Owed</span>
                  <span className="ud-balance-badge">Flagged</span>
                </div>
                <span className="ud-balance-amount text-danger">
                  {formatter("NGN").format(user?.data?.user?.clawbackOwedBalance ?? 0)}
                </span>
              </div>
            </div>
          )}

          {typeof user?.data?.wallet?.commissionBalance === "number" && user?.data?.wallet?.commissionBalance > 0 && (
            <div className="ud-balance-card ud-balance-card-commission">
              <div className="ud-balance-icon">
                <Icon name="growth" />
              </div>
              <div className="ud-balance-details">
                <span className="ud-balance-label">Commission Balance</span>
                <span className="ud-balance-amount text-primary">
                  {formatter("NGN").format(user?.data?.wallet?.commissionBalance ?? 0)}
                </span>
              </div>
            </div>
          )}

          {userSummary && (
            <>
              <div className="ud-balance-card ud-balance-card-deposits">
                <div className="ud-balance-icon">
                  <Icon name="arrow-down-left" />
                </div>
                <div className="ud-balance-details">
                  <span className="ud-balance-label">Total Deposits</span>
                  <span className="ud-balance-amount text-success">
                    {formatter("NGN").format(userSummary.totalDeposits ?? 0)}
                  </span>
                  <span className="ud-balance-subtext">
                    {(userSummary.totalDepositCount ?? 0).toLocaleString()} successful
                  </span>
                </div>
              </div>

              <div className="ud-balance-card ud-balance-card-withdrawals">
                <div className="ud-balance-icon">
                  <Icon name="arrow-up-right" />
                </div>
                <div className="ud-balance-details">
                  <span className="ud-balance-label">Total Withdrawals</span>
                  <span className="ud-balance-amount">
                    {formatter("NGN").format(userSummary.totalWithdrawals ?? 0)}
                  </span>
                  <span className="ud-balance-subtext">
                    {(userSummary.totalWithdrawalCount ?? 0).toLocaleString()} successful
                  </span>
                </div>
              </div>

              <div className="ud-balance-card ud-balance-card-traded">
                <div className="ud-balance-icon">
                  <Icon name="activity" />
                </div>
                <div className="ud-balance-details">
                  <span className="ud-balance-label">Service Traded</span>
                  <span className="ud-balance-amount text-primary">
                    {formatter("NGN").format(userSummary.totalServiceTraded ?? 0)}
                  </span>
                  <span className="ud-balance-subtext">
                    {(userSummary.totalServiceCount ?? 0).toLocaleString()} successful
                  </span>
                </div>
              </div>

              <div
                className={`ud-balance-card ${
                  (userSummary.totalProfitLoss ?? 0) < 0 ? "ud-balance-card-pnl-negative" : "ud-balance-card-pnl"
                }`}
              >
                <div className="ud-balance-icon">
                  <Icon name="bar-chart" />
                </div>
                <div className="ud-balance-details">
                  <span className="ud-balance-label">Total P/L</span>
                  <span
                    className={`ud-balance-amount ${
                      (userSummary.totalProfitLoss ?? 0) >= 0 ? "text-success" : "text-danger"
                    }`}
                  >
                    {formatter("NGN").format(userSummary.totalProfitLoss ?? 0)}
                  </span>
                  <span className="ud-balance-subtext">
                    Wallet: {formatter("NGN").format(userSummary.walletProfitLoss ?? 0)} &bull; Svc:{" "}
                    {formatter("NGN").format(userSummary.serviceProfitLoss ?? 0)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        <Card>
          <div className="card-aside-wrap" id="user-detail-block">
            <div className="card-content">
              <Nav tabs className="nav nav-tabs nav-tabs-card">
                <NavItem>
                  <NavLink
                    tag="a"
                    href="#tab"
                    className={activeTab === "details" ? "active" : ""}
                    onClick={(ev) => {
                      ev.preventDefault();
                      setSearchParams({ tab: "details" });
                    }}
                  >
                    Personal Information
                  </NavLink>
                </NavItem>
                {hasPermission("giftcards.view") && (
                  <NavItem>
                    <NavLink
                      tag="a"
                      href="#tab"
                      className={activeTab === "giftcard" ? "active" : ""}
                      onClick={(ev) => {
                        ev.preventDefault();
                        setSearchParams({ tab: "giftcard" });
                      }}
                    >
                      Giftcard Txns
                    </NavLink>
                  </NavItem>
                )}
                {hasPermission("crypto.view") && (
                  <NavItem>
                    <NavLink
                      tag="a"
                      href="#tab"
                      className={activeTab === "asset" ? "active" : ""}
                      onClick={(ev) => {
                        ev.preventDefault();
                        setSearchParams({ tab: "asset" });
                      }}
                    >
                      Asset Txns
                    </NavLink>
                  </NavItem>
                )}
                {hasPermission("transactions.view") && (
                  <NavItem>
                    <NavLink
                      tag="a"
                      href="#tab"
                      className={activeTab === "wallet" ? "active" : ""}
                      onClick={(ev) => {
                        ev.preventDefault();
                        setSearchParams({ tab: "wallet" });
                      }}
                    >
                      Wallet Txns
                    </NavLink>
                  </NavItem>
                )}
                {hasPermission("transactions.view") && (
                  <NavItem>
                    <NavLink
                      tag="a"
                      href="#tab"
                      className={activeTab === "services" ? "active" : ""}
                      onClick={(ev) => {
                        ev.preventDefault();
                        setSearchParams({ tab: "services" });
                      }}
                    >
                      Service Txns
                    </NavLink>
                  </NavItem>
                )}
                <NavItem>
                  <NavLink
                    tag="a"
                    href="#tab"
                    className={activeTab === "referral" ? "active" : ""}
                    onClick={(ev) => {
                      ev.preventDefault();
                      setSearchParams({ tab: "referral" });
                    }}
                  >
                    Referrals
                  </NavLink>
                </NavItem>
                <NavItem>
                  <NavLink
                    tag="a"
                    href="#tab"
                    className={activeTab === "accounts" ? "active" : ""}
                    onClick={(ev) => {
                      ev.preventDefault();
                      setSearchParams({ tab: "accounts" });
                    }}
                  >
                    Bank Account
                  </NavLink>
                </NavItem>

                <NavItem className="nav-item nav-item-trigger">
                  <RestrictActionOptions id={user?.data?.user?.id} />
                </NavItem>
              </Nav>
              <div className="card-inner">
                {/* {isLoading ? (
                  <LoadingSpinner />
                ) : (
                  <div> */}

                <TabContent activeTab={activeTab}>
                  <TabPane tabId="details">
                    <Details user={user} isLoading={isLoading} />
                  </TabPane>
                  <TabPane tabId="giftcard">
                    <GiftcardTable data={giftcards?.data} isLoading={fetchingGiftcards} />
                  </TabPane>
                  <TabPane tabId="asset">
                    <AssetsTable data={assets} isLoading={fetchingAssets} />
                  </TabPane>
                  <TabPane tabId="wallet">
                    <WalletTxnTable
                      data={userWalletTransactions?.data}
                      summary={userWalletTransactions?.data?.summary}
                      showUserSummary={true}
                      showStats={false}
                      filterOptions={UserWalletFilterOptions}
                      searchPlaceholder="reference, remark"
                      type={"all"}
                      isLoading={fetchingTransactions}
                    />
                  </TabPane>
                  <TabPane tabId="services">
                    <ServiceTransactionTable
                      showStats={false}
                      data={userServiceTransactions?.data}
                      summary={userServiceTransactions?.data?.summary}
                      showUserSummary={true}
                      searchPlaceholder="reference, phone, meter..."
                      isLoading={fetchingServiceTxns}
                    />
                  </TabPane>
                  <TabPane tabId="accounts">
                    <FaqTable
                      faqTitle={"Accounts"}
                      headers={["Account Name", "Account Number", "Bank Name"]}
                      dataKeys={["accountName", "accountNumber", "bankName"]}
                      defaultData={user?.data?.bankAccounts}
                      data={user?.data?.bankAccounts}
                      hidePagination={true}
                      hideFilters={true}
                      action={ActionOptions}
                    />
                    <div className="mt-5">
                      <FaqTable
                        faqTitle={"Virtual Account"}
                        headers={["Account Name", "Account Number", "Bank Name", "Type"]}
                        dataKeys={["accountName", "accountNumber", "bankName", "type"]}
                        defaultData={user?.data?.virtualAccounts}
                        data={user?.data?.virtualAccounts}
                        hidePagination={true}
                        hideFilters={true}
                        action={VirtualAcActionOptions}
                      />
                    </div>
                    <div className="mt-5">
                      <FaqTable
                        faqTitle={"Static Account"}
                        headers={["Account Name", "Account Number", "Bank Name", "Type"]}
                        dataKeys={["accountName", "accountNumber", "bankName", "type"]}
                        defaultData={user?.data?.staticAccount}
                        data={user?.data?.staticAccount}
                        hidePagination={true}
                        hideFilters={true}
                        action={StaticAccActionOptions}
                      />
                    </div>
                  </TabPane>
                  <TabPane tabId="referral">
                    <ReferralUserList
                      list={user?.data?.referrals?.data}
                      referralsData={user?.data?.referrals}
                      userId={userId}
                      userType={user?.data?.user?.userType}
                      hasUpdatePermission={
                        hasPermission("users.manage_wallet") ||
                        hasPermission("finance.approve_withdrawals")
                      }
                      isLoading={isLoading}
                    />
                  </TabPane>
                </TabContent>
              </div>
              {/* )} */}
              {/* </div> */}
            </div>
          </div>
        </Card>
        <AddModal modal={view.finance} closeModal={closeModal} userId={userId} onSubmit={onFormSubmit} />

        <UserTypeModal
          modal={view.userType}
          formData={userTypeFormData}
          closeModal={closeModal}
          onSubmit={onSubmitUserType}
        />

        <SendAnnouncementModal
          closeModal={closeModal}
          modal={showAnnouncementModal}
          createFunction={createAnnouncement}
          selectedUsers={selected}
        />

        <WithdrawalRestrictionModal
          isOpen={view.withdrawalRestriction}
          closeModal={closeModal}
          user={user?.data?.user || (userId ? { id: userId } : null)}
          onConfirm={handleWithdrawalRestrictionConfirm}
          isSubmitting={isUpdatingWithdrawalRestriction}
        />
      </Content>
    </>
  );
};
export default UserDetailsPage;
