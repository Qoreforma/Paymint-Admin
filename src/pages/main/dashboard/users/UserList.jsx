import React, { useCallback, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Badge, DropdownItem, DropdownMenu, DropdownToggle, UncontrolledDropdown } from "reactstrap";
import {
  useFinanceUser,
  useGetAllUsers,
  useMarkAsFraud,
  useUpdateUserStatus,
  useUpdateWithdrawalRestriction,
  useUpdateUserType,
  useBlacklistUser,
  useRestrictUser,
  useGetUserStat,
} from "../../../../api/users/user";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Col,
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
  PreviewCard,
  Row,
  UserAvatar,
} from "../../../../components/Component";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import {
  findUpper,
  formatDate,
  formatDateWithTime,
  formatter,
  truncateText,
  tableNumbers,
  formatDateWithHyphen,
  formatDateOnly,
  formatTimeOnly,
  exportToCSV,
} from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import Search from "../tables/Search";
import SortToolTip from "../tables/SortTooltip";
import { FilterOptions } from "../tables/filter-select";
import DateRangeFilter from "../tables/date-range-filter";
import AddModal from "./AddModal";
import { filterStatus, userFilterOptions } from "./UserData";
import UserTypeModal from "./userTypeModal";
import WithdrawalRestrictionModal from "./WithdrawalRestrictionModal";
import { usePermission } from "../../../../utils/usePermission";
import SendAnnouncementModal from "./SendAnnouncement";
import { useCreateAnnouncement } from "../../../../api/announcement";
import UserChartModal from "./UserChartModal";

const PERIOD_OPTIONS = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "1m" },
  { label: "This Year", value: "1y" },
];

const userSortOptions = [
  { label: "Newest Joined", field: "createdAt", order: "desc", isDefault: true },
  { label: "Oldest Joined", field: "createdAt", order: "asc" },
  { label: "Highest Wallet Balance", field: "balance", order: "desc" },
  { label: "Lowest Wallet Balance", field: "balance", order: "asc" },
  { label: "Name (A-Z)", field: "firstname", order: "asc" },
  { label: "Name (Z-A)", field: "firstname", order: "desc" },
  { label: "KYC Tier (Highest)", field: "kycTier", order: "desc" },
  { label: "KYC Tier (Lowest)", field: "kycTier", order: "asc" },
  { label: "App Version", field: "appVersion", order: "desc" },
];

const UserList = () => {
  const { hasPermission } = usePermission();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [userId, setUserId] = useState(null);
  const [sm, updateSm] = useState(false);

  const [selected, setSelected] = useState([]);
  const [multiple, setMultiple] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [showChartModal, setShowChartModal] = useState(false);

  const itemsPerPage = parseInt(searchParams.get("limit") ?? 100);
  const currentPage = parseInt(searchParams.get("page") ?? 1);
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const period = searchParams.get("period") || "all";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const sortBy = searchParams.get("sortBy") || "";
  const sortOrder = searchParams.get("sortOrder") || "desc";
  const userType = searchParams.get("userType") || "";
  const bvnVerified = searchParams.get("bvnVerified") || "";
  const versionFilter = searchParams.get("versionFilter") || "";
  const includeDeleted = searchParams.get("includeDeleted") || "";
  const qualityFilter = searchParams.get("qualityFilter") || "";
  const kycTier = searchParams.get("kycTier") || "";
  const tier3Status = searchParams.get("tier3Status") || "";

  const { isLoading, data: users } = useGetAllUsers(
    currentPage,
    itemsPerPage,
    search,
    status,
    sortBy,
    sortOrder,
    startDate,
    endDate,
    period,
    userType,
    bvnVerified,
    versionFilter,
    includeDeleted,
    qualityFilter,
    kycTier,
    tier3Status,
  );
  const { isLoading: fetchingStat, data: userStat } = useGetUserStat(period, startDate, endDate);
  const { mutate: financeUser } = useFinanceUser(userId);
  const { mutate: updateUserStatus } = useUpdateUserStatus(userId);
  const { mutate: updateWithdrawalRestriction, isLoading: isUpdatingWithdrawalRestriction } =
    useUpdateWithdrawalRestriction(userId);

  const { mutate: updateUserType } = useUpdateUserType(userId);

  const { mutate: createAnnouncement } = useCreateAnnouncement();

  const [tablesm, updateTableSm] = useState(false);
  const [onSearch, setonSearch] = useState(false);

  const [view, setView] = useState({
    finance: false,
    userType: false,
    withdrawalRestriction: false,
  });
  const [restrictionTargetUser, setRestrictionTargetUser] = useState(null);

  const [formData, setFormData] = useState({
    userType: "regular",
    influencerRules: {
      accountCompletion: { isActive: false, rewardAmount: 0 },
      firstBillPayment: {
        isActive: false,
        rewardAmount: 0,
        minTransactionAmount: 0,
        transactionTypes: [],
      },
      transactionVolumeTiers: {
        th1: { isActive: false, targetVolume: 0, rewardAmount: 0 },
        th2: { isActive: false, targetVolume: 0, rewardAmount: 0 },
        th3: { isActive: false, targetVolume: 0, rewardAmount: 0 },
      },
      kycCompletion: { isActive: false, rewardAmount: 0 },
      refereeFirstTransaction: {
        isActive: false,
        discountPercentage: 10,
        cap: 200,
        minTransactionAmount: 0,
        expiryDays: 0,
      },
    },
    influencerSocials: {
      instagram: "",
      tiktok: "",
      youtube: "",
      twitter: "",
      facebook: "",
      other: "",
      notes: "",
    },
  });

  const hasCustomDate = Boolean(startDate && endDate);

  const handlePeriodChange = (newPeriod) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newPeriod === "all") {
        next.delete("period");
      } else {
        next.set("period", newPeriod);
      }
      next.delete("startDate");
      next.delete("endDate");
      next.set("page", "1");
      return next;
    });
  };

  const handleQualityFilterChange = (val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!val || val === "all") {
        next.delete("qualityFilter");
      } else {
        next.set("qualityFilter", val);
      }
      next.set("page", "1");
      return next;
    });
  };

  const handleKycTierFilterToggle = (tierValue) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      const valStr = String(tierValue || "");
      if (!valStr || next.get("kycTier") === valStr) {
        next.delete("kycTier");
      } else {
        next.set("kycTier", valStr);
      }
      next.set("page", "1");
      return next;
    });
  };

  const handleTier3StatusFilterToggle = (statusValue) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!statusValue || next.get("tier3Status") === statusValue) {
        next.delete("tier3Status");
      } else {
        next.set("tier3Status", statusValue);
      }
      next.set("page", "1");
      return next;
    });
  };

  const activePeriodLabel = useMemo(() => {
    if (hasCustomDate) return `Custom (${startDate} - ${endDate})`;
    const found = PERIOD_OPTIONS.find((p) => p.value === period);
    return found ? found.label : "All Time";
  }, [period, hasCustomDate, startDate, endDate]);

  const handleSort = (column) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (sortBy === column) {
        next.set("sortOrder", sortOrder === "asc" ? "desc" : "asc");
      } else {
        next.set("sortBy", column);
        next.set("sortOrder", "desc");
      }
      next.set("page", "1");
      return next;
    });
  };

  const renderSortIcon = (column) => {
    if (sortBy !== column) {
      return <Icon name="sort" className="text-soft ms-1" style={{ fontSize: "11px", opacity: 0.5 }} />;
    }
    return (
      <Icon
        name={sortOrder === "asc" ? "arrow-up" : "arrow-down"}
        className="text-primary ms-1"
        style={{ fontSize: "11px", fontWeight: "bold" }}
      />
    );
  };

  // function that loads the data of the user to be edited
  const onEditClick = (id) => {
    users?.data?.forEach((item) => {
      if (item?._id === id) {
        setFormData({
          userType: item?.userType || "regular",
          influencerRules: {
            accountCompletion: {
              isActive: item?.influencerRules?.accountCompletion?.isActive ?? false,
              rewardAmount: item?.influencerRules?.accountCompletion?.rewardAmount ?? 0,
            },
            firstBillPayment: {
              isActive: item?.influencerRules?.firstBillPayment?.isActive ?? false,
              rewardAmount: item?.influencerRules?.firstBillPayment?.rewardAmount ?? 0,
              minTransactionAmount:
                item?.influencerRules?.firstBillPayment?.minTransactionAmount ?? 0,
              transactionTypes:
                item?.influencerRules?.firstBillPayment?.transactionTypes ?? [],
            },
            transactionVolumeTiers: {
              th1: {
                isActive:
                  item?.influencerRules?.transactionVolumeTiers?.th1?.isActive ?? false,
                targetVolume:
                  item?.influencerRules?.transactionVolumeTiers?.th1?.targetVolume ?? 0,
                rewardAmount:
                  item?.influencerRules?.transactionVolumeTiers?.th1?.rewardAmount ?? 0,
              },
              th2: {
                isActive:
                  item?.influencerRules?.transactionVolumeTiers?.th2?.isActive ?? false,
                targetVolume:
                  item?.influencerRules?.transactionVolumeTiers?.th2?.targetVolume ?? 0,
                rewardAmount:
                  item?.influencerRules?.transactionVolumeTiers?.th2?.rewardAmount ?? 0,
              },
              th3: {
                isActive:
                  item?.influencerRules?.transactionVolumeTiers?.th3?.isActive ?? false,
                targetVolume:
                  item?.influencerRules?.transactionVolumeTiers?.th3?.targetVolume ?? 0,
                rewardAmount:
                  item?.influencerRules?.transactionVolumeTiers?.th3?.rewardAmount ?? 0,
              },
            },
            kycCompletion: {
              isActive: item?.influencerRules?.kycCompletion?.isActive ?? false,
              rewardAmount: item?.influencerRules?.kycCompletion?.rewardAmount ?? 0,
            },
            refereeFirstTransaction: {
              isActive: item?.influencerRules?.refereeFirstTransaction?.isActive ?? false,
              discountPercentage:
                item?.influencerRules?.refereeFirstTransaction?.discountPercentage ?? 10,
              cap: item?.influencerRules?.refereeFirstTransaction?.cap ?? 200,
              minTransactionAmount:
                item?.influencerRules?.refereeFirstTransaction?.minTransactionAmount ?? 0,
              expiryDays:
                item?.influencerRules?.refereeFirstTransaction?.expiryDays ?? 0,
            },
          },
          pendingInfluencerRules: item?.pendingInfluencerRules || null,
          influencerSocials: {
            instagram: item?.influencerSocials?.instagram || "",
            tiktok: item?.influencerSocials?.tiktok || "",
            youtube: item?.influencerSocials?.youtube || "",
            twitter: item?.influencerSocials?.twitter || "",
            facebook: item?.influencerSocials?.facebook || "",
            other: item?.influencerSocials?.other || "",
            notes: item?.influencerSocials?.notes || "",
          },
        });
      }
    });
    setUserId(id);
  };

  // Finance user form submit completion
  const onFormSubmit = () => {
    closeModal();
  };

  const onSubmitUserType = (data) => {
    // Build the payload expected by the backend updateUserType endpoint
    const payload = {
      targetUserId: userId,
      userType: data.userType,
    };
    // Only include influencerRules & socials when the type warrants it
    if (data.userType === "influencer" || data.userType === "micro-influencer") {
      payload.influencerRules = data.influencerRules;
      if (data.influencerSocials) {
        payload.influencerSocials = data.influencerSocials;
      }
    }
    updateUserType(payload);
    closeModal();
  };

  const toggleModal = (type) => {
    setView({
      finance: type === "finance" ? true : false,
      userType: type === "userType" ? true : false,
      withdrawalRestriction: type === "withdrawalRestriction" ? true : false,
    });
  };

  // function to toggle the search option
  const toggle = () => setonSearch(!onSearch);

  // resets forms
  const resetForm = () => {
    setFormData({
      userType: "regular",
      influencerRules: {
        accountCompletion: { isActive: false, rewardAmount: 0 },
        firstBillPayment: { isActive: false, rewardAmount: 0 },
        transactionVolume: { isActive: false, rewardAmount: 0, targetVolume: 0 },
        kycCompletion: { isActive: false, rewardAmount: 0 },
      },
    });
  };

  // function to close the form modal
  const closeModal = () => {
    setView({ finance: false, userType: false, withdrawalRestriction: false });
    setRestrictionTargetUser(null);
    resetForm();

    setShowAnnouncementModal(false);
    setSelected([]);
    setMultiple(false);
  };

  const handleWithdrawalRestrictionConfirm = (payload) => {
    updateWithdrawalRestriction(payload, {
      onSuccess: () => {
        closeModal();
      },
    });
  };

  // Change Page
  //paginate
  const paginate = (pageNumber) => {
    setSearchParams((searchParams) => {
      searchParams.set("page", pageNumber);
      return searchParams;
    });
  };

  // function to change the selected property of an item
  const onSelectChange = (e, id) => {
    if (e.currentTarget.checked) {
      setSelected([...selected, id]);
    } else {
      setSelected(selected.filter((a) => a !== id));
    }
  };

  const handleSelectMultiple = () => {
    if (!multiple) {
      setMultiple(true);
    } else {
      setSelected([]);
      setMultiple(false);
    }
  };

  const statusColor = useCallback((status) => {
    if (status === "inactive") {
      return "warning";
    } else if (status === "active") {
      return "success";
    } else {
      return "danger";
    }
  }, []);

  const getBvnStatus = useCallback((userItem) => {
    if (userItem?.bvnVerified) {
      return { label: "Verified", color: "success", title: "BVN Verified" };
    } else if (userItem?.bvnValidated) {
      return { label: "Validated", color: "warning", title: "BVN Validated in DB" };
    } else {
      return { label: "Unverified", color: "danger", title: "BVN Not Verified" };
    }
  }, []);

  const getKycTierInfo = useCallback((userItem) => {
    const rawTier = Number(userItem?.kycTier);
    const tier =
      Number.isInteger(rawTier) && [1, 2, 3].includes(rawTier)
        ? rawTier
        : userItem?.bvnVerified || userItem?.ninVerified
          ? 2
          : 1;
    const tier3State = userItem?.tier3Kyc?.status || "not_submitted";

    if (tier === 3) {
      return {
        tier,
        label: "Tier 3",
        name: "Enhanced",
        color: "success",
        tier3State,
        title: "Tier 3 (Enhanced KYC)",
      };
    }
    if (tier === 2) {
      return {
        tier,
        label: "Tier 2",
        name: "Verified",
        color: "primary",
        tier3State,
        title: "Tier 2 (BVN / NIN Verified)",
      };
    }
    return {
      tier: 1,
      label: "Tier 1",
      name: "Basic",
      color: "secondary",
      tier3State,
      title: "Tier 1 (Basic / Email)",
    };
  }, []);

  return (
    <React.Fragment>
      <Head title="User management"></Head>
      <Content>
        {/* Header with Title, Period Quick Filters, Date Picker, and Export */}
        <div className="nk-block-head nk-block-head-sm mb-4">
          <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
            <div>
              <h3 className="nk-block-title page-title mb-1">Users Lists</h3>
              <div className="text-muted small">
                {activePeriodLabel !== "All Time" ? (
                  <span>
                    Filtered for: <Badge color="primary" className="badge-dim ms-1">{activePeriodLabel}</Badge>
                    {" "}&bull; Total matching: <strong>{users?.pagination?.total?.toLocaleString() ?? 0}</strong> users
                  </span>
                ) : (
                  <span>You have a total of {users?.pagination?.total?.toLocaleString() ?? 0} users.</span>
                )}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              {/* Period quick filter buttons */}
              <div
                className="btn-group bg-white p-1 rounded-3 border shadow-sm"
                role="group"
                style={{ gap: 2 }}
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`btn btn-xs rounded-2 ${
                      period === opt.value && !hasCustomDate
                        ? "btn-primary shadow-sm"
                        : "btn-outline-light text-dark border-0"
                    }`}
                    style={{ fontSize: 12, padding: "6px 14px", fontWeight: 500 }}
                    onClick={() => handlePeriodChange(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Date range picker for custom intervals */}
              <div className="bg-white rounded border shadow-sm d-inline-flex align-items-center" style={{ height: "38px" }}>
                <DateRangeFilter />
              </div>

              {/* View Chart Button */}
              <button
                type="button"
                className="btn btn-white bg-white border rounded shadow-sm d-inline-flex align-items-center gap-1 px-3 text-dark"
                onClick={() => setShowChartModal(true)}
                style={{ height: "38px", fontSize: "13px", fontWeight: 500, whiteSpace: "nowrap" }}
                title="View User Registration Stats"
              >
                <Icon name="bar-chart" className="text-primary" style={{ fontSize: "15px" }} />
                <span>Stats</span>
              </button>

              {/* Export dropdown */}
              <UncontrolledDropdown>
                <DropdownToggle tag="a" className="btn btn-trigger btn-icon dropdown-toggle">
                  <div className="toggle-wrap nk-block-tools-toggle">
                    <Button color="primary">
                      <Icon name="download-cloud"></Icon>
                      <span>Export</span>
                    </Button>
                  </div>
                </DropdownToggle>
                <DropdownMenu end className="dropdown-menu-sm">
                  <ul className="link-list-opt no-bdr">
                    <li>
                      <DropdownItem
                        tag="a"
                        href="#view"
                        onClick={(ev) => {
                          ev.preventDefault();
                          exportToCSV(
                            users?.data?.map((user) => ({
                              Name: `${user?.firstname} ${user?.lastname}`,
                              Username: user?.username,
                              Email: user?.email,
                              Phone: user?.phone
                                ? `${user?.phoneCode ? user?.phoneCode : ""} ${user?.phone ?? ""}`
                                : null,
                              "User Type": user?.userType,
                              Gender: user?.gender,
                              State: user?.state,
                              Country: user?.country,
                              "Account Status": user?.status,
                              "KYC Tier": `Tier ${getKycTierInfo(user).tier} (${getKycTierInfo(user).name})`,
                              "Tier 3 Review": user?.tier3Kyc?.status || "not_submitted",
                              "BVN Status": getBvnStatus(user).label,
                              "Bank Accounts": user?.bankAccountsCount ?? 0,
                              "Date Joined": formatDateWithHyphen(user?.createdAt),
                            })) ?? [],
                            "user_data.csv",
                          );
                        }}
                      >
                        <span>Export All</span>
                      </DropdownItem>
                    </li>
                    <li>
                      <DropdownItem
                        tag="a"
                        href="#view"
                        onClick={(ev) => {
                          ev.preventDefault();
                          exportToCSV(
                            users?.data?.map((user) => ({
                              Email: user?.email,
                            })) ?? [],
                            "user_emails.csv",
                          );
                        }}
                      >
                        <span>Export Emails</span>
                      </DropdownItem>
                    </li>
                    <li>
                      <DropdownItem
                        tag="a"
                        href="#view"
                        onClick={(ev) => {
                          ev.preventDefault();
                          exportToCSV(
                            users?.data?.map((user) => ({
                              "Phone Number": user?.phone
                                ? `${user?.phoneCode ? user?.phoneCode : ""} ${user?.phone ?? ""}`
                                : null,
                            })) ?? [],
                            "user_phones_numbers.csv",
                          );
                        }}
                      >
                        <span>Export Phone No.s</span>
                      </DropdownItem>
                    </li>
                  </ul>
                </DropdownMenu>
              </UncontrolledDropdown>
            </div>
          </div>
        </div>

        {/* Stats Section with Period Sensitivity */}
        <Row className="g-3 mb-4 align-items-stretch">
          <Col lg={5}>
            <PreviewCard className="h-100">
              <div className="card-inner h-100 d-flex flex-column justify-content-between" style={{ padding: "20px" }}>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="text-uppercase text-muted fw-bold" style={{ fontSize: 11, letterSpacing: "0.4px" }}>
                    Platform Wallet Balances Breakdown
                  </span>
                  <Badge color="primary" className="badge-dim">
                    Combined: {formatter("NGN").format(userStat?.data?.walletBalances?.totalCombinedBalance || 0)}
                  </Badge>
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <div className="p-2 rounded bg-light">
                      <div className="text-muted" style={{ fontSize: 11 }}>Normal Balance</div>
                      <div className="fw-bold text-dark" style={{ fontSize: 15 }}>
                        {formatter("NGN").format(userStat?.data?.walletBalances?.totalBalance || 0)}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 rounded bg-light">
                      <div className="text-muted" style={{ fontSize: 11 }}>Cashback &amp; Bonus Balance</div>
                      <div className="fw-bold text-success" style={{ fontSize: 15 }}>
                        {formatter("NGN").format(userStat?.data?.walletBalances?.totalBonusBalance || 0)}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 rounded bg-light">
                      <div className="text-muted" style={{ fontSize: 11 }}>Spin Rewards Balance</div>
                      <div className="fw-bold text-info" style={{ fontSize: 15 }}>
                        {formatter("NGN").format(userStat?.data?.walletBalances?.totalRewardsBalance || 0)}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 rounded bg-light">
                      <div className="text-muted" style={{ fontSize: 11 }}>Locked / Commission</div>
                      <div className="fw-bold text-warning" style={{ fontSize: 15 }}>
                        {formatter("NGN").format(
                          (userStat?.data?.walletBalances?.totalLockedReferralRewards || 0) +
                            (userStat?.data?.walletBalances?.totalCommissionBalance || 0),
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </PreviewCard>
          </Col>
          <Col lg={7}>
            <PreviewCard className="h-100">
              <div className="card-inner h-100 d-flex flex-column justify-content-between" style={{ padding: "20px" }}>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <span className="text-uppercase text-muted fw-bold" style={{ fontSize: 11, letterSpacing: "0.4px" }}>
                    {activePeriodLabel !== "All Time" ? `User Breakdown (${activePeriodLabel})` : "User Quality & Spam Breakdown"}
                  </span>
                  <div className="d-flex align-items-center gap-2">
                    <select
                      className="form-select form-select-sm"
                      style={{ width: "auto", fontSize: 12 }}
                      value={qualityFilter || "all"}
                      onChange={(e) => handleQualityFilterChange(e.target.value)}
                      title="Filter users by quality or spam category"
                    >
                      <option value="all">All Quality ({userStat?.data?.total?.toLocaleString() || 0})</option>
                      <option value="real">Real / Verified ({userStat?.data?.qualityBreakdown?.realUsers?.toLocaleString() || 0})</option>
                      <option value="spam_or_burner">Spam / Unverified / Flagged ({userStat?.data?.qualityBreakdown?.spamOrSuspicious?.toLocaleString() || 0})</option>
                      <option value="disposable_email">Disposable / 1-Time Mail ({userStat?.data?.qualityBreakdown?.disposableEmail?.toLocaleString() || 0})</option>
                      <option value="unverified_email">Unverified Email ({userStat?.data?.qualityBreakdown?.unverifiedEmail?.toLocaleString() || 0})</option>
                      <option value="shared_device">Shared-Device Clusters ({userStat?.data?.qualityBreakdown?.sharedDeviceCluster?.toLocaleString() || 0})</option>
                      <option value="bot_pattern">Bot Pattern ({userStat?.data?.qualityBreakdown?.botPattern?.toLocaleString() || 0})</option>
                      <option value="flagged">Flagged / Fraud / Suspended ({userStat?.data?.qualityBreakdown?.flaggedOrBanned?.toLocaleString() || 0})</option>
                    </select>
                  </div>
                </div>
                <div className="row g-2">
                  <div className="col-6 col-sm-3">
                    <div
                      className="p-2 rounded bg-light"
                      style={{ cursor: "pointer" }}
                      onClick={() => handleQualityFilterChange("all")}
                    >
                      <div className="text-muted" style={{ fontSize: 11 }}>Total Users</div>
                      <div className="fw-bold text-dark" style={{ fontSize: 16 }}>
                        {userStat?.data?.total?.toLocaleString() || 0}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="p-2 rounded"
                      style={{ background: "#ecfdf5", cursor: "pointer" }}
                      onClick={() => handleQualityFilterChange("real")}
                      title="Click to filter Real / Verified Users"
                    >
                      <div style={{ fontSize: 11, color: "#047857" }}>Real Users</div>
                      <div className="fw-bold" style={{ fontSize: 16, color: "#059669" }}>
                        {userStat?.data?.qualityBreakdown?.realUsers?.toLocaleString() || 0}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="p-2 rounded"
                      style={{ background: "#fef2f2", cursor: "pointer" }}
                      onClick={() => handleQualityFilterChange("disposable_email")}
                      title="One-time / temporary email platforms — click to filter"
                    >
                      <div style={{ fontSize: 11, color: "#b91c1c" }}>Disposable / 1-Time Mail</div>
                      <div className="fw-bold" style={{ fontSize: 16, color: "#dc2626" }}>
                        {userStat?.data?.qualityBreakdown?.disposableEmail?.toLocaleString() || 0}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 col-sm-3">
                    <div
                      className="p-2 rounded"
                      style={{ background: "#fff7ed", cursor: "pointer" }}
                      onClick={() => handleQualityFilterChange("spam_or_burner")}
                      title="All spam, unverified, shared-device, or flagged accounts — click to filter"
                    >
                      <div style={{ fontSize: 11, color: "#c2410c" }}>Spam / Unverified / Risky</div>
                      <div className="fw-bold" style={{ fontSize: 16, color: "#ea580c" }}>
                        {userStat?.data?.qualityBreakdown?.spamOrSuspicious?.toLocaleString() || 0}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-3 mt-2 pt-2 border-top text-muted" style={{ fontSize: 12 }}>
                  <span>Active: <b>{userStat?.data?.byStatus?.active?.toLocaleString() || 0}</b></span>
                  <span>Inactive: <b>{userStat?.data?.byStatus?.inactive?.toLocaleString() || 0}</b></span>
                  <span>Suspended: <b>{userStat?.data?.byStatus?.suspended?.toLocaleString() || 0}</b></span>
                  <span className="text-danger">Fraud/Shadow: <b>{((userStat?.data?.byStatus?.fraudulent || 0) + (userStat?.data?.byStatus?.["shadow-banned"] || 0)).toLocaleString()}</b></span>
                  <span>Unverified Email: <b>{userStat?.data?.qualityBreakdown?.unverifiedEmail?.toLocaleString() || 0}</b></span>
                  <span>Shared Device: <b>{userStat?.data?.qualityBreakdown?.sharedDeviceCluster?.toLocaleString() || 0}</b></span>
                  <span>BVN Verified: <b>{userStat?.data?.bvnVerifiedCount?.toLocaleString() || 0}</b></span>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2 mt-2 pt-2 border-top" style={{ fontSize: 12 }}>
                  <span className="text-muted fw-medium">KYC Tiers:</span>
                  <Badge
                    color={kycTier === "1" ? "secondary" : "light"}
                    className={`badge-sm ${kycTier === "1" ? "" : "text-dark border"}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => handleKycTierFilterToggle("1")}
                    title="Click to filter Tier 1 (Basic) users"
                  >
                    Tier 1: <b>{userStat?.data?.kycTiers?.tier1?.toLocaleString() || 0}</b>
                  </Badge>
                  <Badge
                    color={kycTier === "2" ? "primary" : "light"}
                    className={`badge-sm ${kycTier === "2" ? "" : "text-primary border"}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => handleKycTierFilterToggle("2")}
                    title="Click to filter Tier 2 (Verified) users"
                  >
                    Tier 2: <b>{userStat?.data?.kycTiers?.tier2?.toLocaleString() || 0}</b>
                  </Badge>
                  <Badge
                    color={kycTier === "3" ? "success" : "light"}
                    className={`badge-sm ${kycTier === "3" ? "" : "text-success border"}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => handleKycTierFilterToggle("3")}
                    title="Click to filter Tier 3 (Enhanced) users"
                  >
                    Tier 3: <b>{userStat?.data?.kycTiers?.tier3?.toLocaleString() || 0}</b>
                  </Badge>
                  {(userStat?.data?.tier3Status?.pending > 0 || tier3Status === "pending") && (
                    <Badge
                      color={tier3Status === "pending" ? "warning" : "light"}
                      className={`badge-sm ${tier3Status === "pending" ? "" : "text-warning border"}`}
                      style={{ cursor: "pointer" }}
                      onClick={() => handleTier3StatusFilterToggle("pending")}
                      title="Click to filter users with pending Tier 3 review"
                    >
                      T3 Pending: <b>{userStat?.data?.tier3Status?.pending?.toLocaleString() || 0}</b>
                    </Badge>
                  )}
                  {(kycTier || tier3Status) && (
                    <a
                      href="#clear-kyc"
                      className="text-primary ms-1"
                      style={{ fontSize: 11 }}
                      onClick={(e) => {
                        e.preventDefault();
                        setSearchParams((prev) => {
                          const next = new URLSearchParams(prev);
                          next.delete("kycTier");
                          next.delete("tier3Status");
                          next.set("page", "1");
                          return next;
                        });
                      }}
                    >
                      Clear KYC filter
                    </a>
                  )}
                </div>
              </div>
            </PreviewCard>
          </Col>
        </Row>

        <Block>
          <Block className={"mb-2"}>
            <Button
              onClick={handleSelectMultiple}
              color={!multiple ? "primary" : "light"}
              size={"sm"}
              outline={multiple}
              className={`${!multiple ? "" : "bg-white"} btn-round`}
            >
              {multiple ? "Cancel" : "Select Multiple"}
            </Button>

            {selected?.length > 0 && (
              <>
                <Button
                  className={"btn-round ms-2"}
                  onClick={() => setShowAnnouncementModal(true)}
                  color={"primary"}
                  size={"sm"}
                >
                  Send Announcement
                </Button>
              </>
            )}
          </Block>

          {!!selected.length && (
            <div className="mb-2 mt-2 text-soft">
              {selected.length} user{selected.length > 1 ? "s" : ""} selected.
            </div>
          )}

          <DataTable className="card-stretch">
            <div className="card-inner position-relative card-tools-toggle">
              <div className="card-title-group">
                <h5 className="title">All Users</h5>
                <div className="card-tools me-n1">
                  <ul className="btn-toolbar gx-1">
                    <li>
                      <a
                        href="#search"
                        onClick={(ev) => {
                          ev.preventDefault();
                          toggle();
                        }}
                        className="btn btn-icon search-toggle toggle-search"
                      >
                        <Icon name="search"></Icon>
                      </a>
                    </li>
                    <li className="btn-toolbar-sep"></li>
                    <li>
                      <div className="toggle-wrap">
                        <Button
                          className={`btn-icon btn-trigger toggle ${tablesm ? "active" : ""}`}
                          onClick={() => updateTableSm(true)}
                        >
                          <Icon name="menu-right"></Icon>
                        </Button>
                        <div className={`toggle-content ${tablesm ? "content-active" : ""}`}>
                          <ul className="btn-toolbar gx-1">
                            <li className="toggle-close">
                              <Button className="btn-icon btn-trigger toggle" onClick={() => updateTableSm(false)}>
                                <Icon name="arrow-left"></Icon>
                              </Button>
                            </li>
                            <li>
                              <FilterOptions options={userFilterOptions} />
                            </li>
                            <li>
                              <UncontrolledDropdown>
                                <DropdownToggle tag="a" className="btn btn-trigger btn-icon dropdown-toggle">
                                  <Icon name="setting"></Icon>
                                </DropdownToggle>
                                <DropdownMenu end className="dropdown-menu-md dropdown-menu-sort">
                                  <SortToolTip sortOptions={userSortOptions} />
                                </DropdownMenu>
                              </UncontrolledDropdown>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </li>
                  </ul>
                </div>
                {/* Search component */}
                <Search onSearch={onSearch} setonSearch={setonSearch} placeholder="name, email, phone, username" />
              </div>
            </div>
            {isLoading ? (
              <LoadingSpinner />
            ) : users?.pagination?.total > 0 ? (
              <>
                <DataTableBody compact>
                  <DataTableHead>
                    <DataTableRow>
                      {multiple ? (
                        <div className="custom-control custom-control-sm custom-checkbox notext">
                          <input
                            type="checkbox"
                            className="custom-control-input"
                            checked={selected?.length === users?.data?.length}
                            id={"select-all"}
                            key={Math.random()}
                            onChange={(e) => {
                              const allIds = users?.data?.map((item) => item?._id);

                              setSelected(allIds.length === selected.length ? [] : allIds);
                            }}
                          />
                          <label className="custom-control-label" htmlFor={"select-all"}></label>
                        </div>
                      ) : (
                        <span className="tb-tnx-head bg-white text-secondary">S/N</span>
                      )}
                    </DataTableRow>
                    <DataTableRow>
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("firstname")}
                        title="Click to sort by User Name"
                      >
                        User {renderSortIcon("firstname")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="lg">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("username")}
                        title="Click to sort by Username"
                      >
                        Username {renderSortIcon("username")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span className="tb-tnx-head bg-white text-secondary">Phone</span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("balance")}
                        title="Click to sort by Wallet Balance"
                      >
                        Wallet {renderSortIcon("balance")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("createdAt")}
                        title="Click to sort by Date Joined"
                      >
                        Date Joined {renderSortIcon("createdAt")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("kycTier")}
                        title="Click to sort by KYC Tier"
                      >
                        KYC Tier {renderSortIcon("kycTier")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span className="tb-tnx-head bg-white text-secondary">BVN</span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span className="tb-tnx-head bg-white text-secondary">Bank Account</span>
                    </DataTableRow>
                    <DataTableRow size="sm">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("appVersion")}
                        title="Click to sort by App Version"
                      >
                        App Version {renderSortIcon("appVersion")}
                      </span>
                    </DataTableRow>
                    <DataTableRow size="md">
                      <span
                        className="tb-tnx-head bg-white text-secondary d-inline-flex align-items-center"
                        style={{ cursor: "pointer", userSelect: "none" }}
                        onClick={() => handleSort("status")}
                        title="Click to sort by Status"
                      >
                        Status {renderSortIcon("status")}
                      </span>
                    </DataTableRow>
                    <DataTableRow className="nk-tb-col-tools text-end">
                      <UncontrolledDropdown>
                        <DropdownToggle tag="a" className="btn btn-xs btn-outline-light btn-icon dropdown-toggle">
                          <Icon name="plus"></Icon>
                        </DropdownToggle>
                      </UncontrolledDropdown>
                    </DataTableRow>
                  </DataTableHead>
                  {/*Head*/}
                  {users?.data?.map((item, idx) => {
                    return (
                      <DataTableItem className="text-secondary" key={idx}>
                        <DataTableRow>
                          {multiple ? (
                            <div className="custom-control custom-control-sm custom-checkbox notext">
                              <input
                                type="checkbox"
                                className="custom-control-input"
                                checked={selected.includes(item?._id)}
                                id={item?._id + "uid1"}
                                key={Math.random()}
                                onChange={(e) => onSelectChange(e, item?._id)}
                              />
                              <label className="custom-control-label" htmlFor={item?._id + "uid1"}></label>
                            </div>
                          ) : (
                            <span> {tableNumbers(currentPage, itemsPerPage) + idx + 1}</span>
                          )}
                        </DataTableRow>
                        <DataTableRow>
                          <Link to={`/user-details/${item?._id}`}>
                            <div className="user-card">
                              <UserAvatar
                                theme={item?.avatar}
                                className="xs"
                                text={findUpper(`${item?.firstname} ${item?.lastname}`)}
                                image={item?.avatar}
                              />
                              <div className="user-name">
                                <span className="tb-lead ccap">
                                  {truncateText(`${item?.firstname} ${item?.lastname}`, 20)}{" "}
                                  {(item?.userType === "influencer" || item?.userType === "micro-influencer") && (
                                    <Badge className="badge-sm badge-dim ms-1" color="primary">
                                      {item.userType === "micro-influencer" ? "Micro-Inf." : "Influencer"}
                                    </Badge>
                                  )}
                                </span>
                                <p className="text-primary fw-normal ">{truncateText(item.email, 20)}</p>
                              </div>
                            </div>
                          </Link>
                        </DataTableRow>

                        <DataTableRow size="lg">
                          <span className="ccap ">{item?.username ? truncateText(item?.username, 15) : "Not set"}</span>
                        </DataTableRow>

                        <DataTableRow size="sm">
                          {item.phone ? (
                            <span className="">{`${item.phoneCode ? item.phoneCode : ""} ${item.phone ?? ""}`}</span>
                          ) : (
                            <span className="">Not set</span>
                          )}
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <span>{formatter("NGN").format(item?.wallet?.balance ?? 0)}</span>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <div style={{ lineHeight: 1.4 }}>
                            <span style={{ whiteSpace: "nowrap", display: "block" }}>
                              {formatDateOnly(item.createdAt)}
                            </span>
                            <span style={{ whiteSpace: "nowrap", display: "block", fontSize: "11px", color: "#8094ae" }}>
                              {formatTimeOnly(item.createdAt)}
                            </span>
                          </div>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          {(() => {
                            const kycInfo = getKycTierInfo(item);
                            return (
                              <div className="d-inline-flex align-items-center gap-1 flex-wrap" title={kycInfo.title}>
                                <Badge className="badge-sm badge-dim" color={kycInfo.color}>
                                  {kycInfo.label}
                                </Badge>
                                {kycInfo.tier3State === "pending" && kycInfo.tier < 3 && (
                                  <Badge className="badge-sm badge-dim" color="warning" title="Tier 3 KYC Pending Review">
                                    T3 Pending
                                  </Badge>
                                )}
                                {kycInfo.tier3State === "rejected" && kycInfo.tier < 3 && (
                                  <Badge className="badge-sm badge-dim" color="danger" title="Tier 3 KYC Rejected">
                                    T3 Rejected
                                  </Badge>
                                )}
                              </div>
                            );
                          })()}
                        </DataTableRow>
                        <DataTableRow size="sm">
                          {(() => {
                            const bvnInfo = getBvnStatus(item);
                            return (
                              <>
                                <span
                                  className={`dot bg-${bvnInfo.color} d-sm-none`}
                                  title={bvnInfo.title}
                                />
                                <Badge
                                  className="badge-sm badge-dot has-bg d-none d-sm-inline-flex"
                                  color={bvnInfo.color}
                                  title={bvnInfo.title}
                                >
                                  <span className="ccap">{bvnInfo.label}</span>
                                </Badge>
                              </>
                            );
                          })()}
                        </DataTableRow>
                        <DataTableRow size="sm">
                          {(() => {
                            const count = item?.bankAccountsCount ?? 0;
                            return count > 0 ? (
                              <Badge className="badge-sm badge-dim" color="primary">
                                {count} {count === 1 ? "Account" : "Accounts"}
                              </Badge>
                            ) : (
                              <span className="text-muted" style={{ fontSize: "12px" }}>
                                0 Accounts
                              </span>
                            );
                          })()}
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <div style={{ lineHeight: 1.5 }}>
                            {item?.appVersion ? (
                              <Badge className="badge-sm badge-dim" color="info">
                                v{item.appVersion}
                              </Badge>
                            ) : (
                              <span className="text-muted" style={{ fontSize: "12px" }}>
                                No Version
                              </span>
                            )}
                            {item?.channel && (
                              <span style={{ display: "block", fontSize: "11px", color: "#8094ae", textTransform: "capitalize", marginTop: "2px" }}>
                                {item.channel}
                              </span>
                            )}
                          </div>
                        </DataTableRow>
                        <DataTableRow size={"md"}>
                          <span className={`dot bg-${statusColor(item.status)} d-sm-none`}></span>
                          <div className="d-inline-flex align-items-center gap-1 flex-wrap">
                            <Badge
                              className="badge-sm badge-dot has-bg d-none d-sm-inline-flex "
                              color={statusColor(item.status)}
                            >
                              <span className="ccap ">{item.status}</span>
                            </Badge>
                            {item?.deletedAt && (
                              <Badge className="badge-sm badge-dim" color="danger">
                                Deleted
                              </Badge>
                            )}
                            {item?.withdrawalDisabled && (
                              <Badge className="badge-sm badge-dim" color="warning">
                                No Withdrawals
                              </Badge>
                            )}
                          </div>
                        </DataTableRow>
                        <DataTableRow className="nk-tb-col-tools">
                          <ul className="nk-tb-actions gx-1">
                            <li>
                              <UncontrolledDropdown>
                                <DropdownToggle tag="a" className="dropdown-toggle btn btn-icon btn-trigger">
                                  <Icon name="more-h"></Icon>
                                </DropdownToggle>
                                <DropdownMenu end>
                                  <ul className="link-list-opt no-bdr">
                                    <li>
                                      <DropdownItem
                                        tag="a"
                                        href="#view"
                                        onClick={(ev) => {
                                          ev.preventDefault();
                                          navigate(`/user-details/${item?._id}`);
                                        }}
                                      >
                                        <Icon name="eye"></Icon>
                                        <span>View user</span>
                                      </DropdownItem>
                                    </li>
                                    {hasPermission("alerts.create") && (
                                      <li>
                                        <DropdownItem
                                          tag="a"
                                          href="#view"
                                          onClick={(ev) => {
                                            ev.preventDefault();
                                            setSelected([item?._id]);
                                            setShowAnnouncementModal(true);
                                          }}
                                        >
                                          <Icon name="inbox-fill"></Icon>
                                          <span>Send Announcement</span>
                                        </DropdownItem>
                                      </li>
                                    )}
                                    {hasPermission("users.manage_wallet") && (
                                      <li>
                                        <DropdownItem
                                          tag="a"
                                          href="#view"
                                          onClick={(ev) => {
                                            ev.preventDefault();
                                            setUserId(item?._id);
                                            onEditClick(item?._id);
                                            toggleModal("finance");
                                          }}
                                        >
                                          <Icon name="tranx-fill"></Icon>
                                          <span>Finance User</span>
                                        </DropdownItem>
                                      </li>
                                    )}
                                    {hasPermission("users.update") && (
                                      <li>
                                        <DropdownItem
                                          tag="a"
                                          href="#type"
                                          onClick={(ev) => {
                                            ev.preventDefault();
                                            setUserId(item?._id);
                                            onEditClick(item?._id);
                                            toggleModal("userType");
                                          }}
                                        >
                                          <Icon name="user-check-fill"></Icon>
                                          <span>Change User Type</span>
                                        </DropdownItem>
                                      </li>
                                    )}

                                    {hasPermission("users.suspend") && (
                                      <>
                                        <li className="divider"></li>

                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#suspend"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setUserId(item?._id);
                                              updateUserStatus({
                                                status: item.status === "active" ? "inactive" : "active",
                                              });
                                            }}
                                          >
                                            <Icon name="na"></Icon>
                                            <span>{item.status === "active" ? "Restrict" : "Unrestrict"} User</span>
                                          </DropdownItem>
                                        </li>
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#withdrawal-restriction"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setUserId(item?._id);
                                              setRestrictionTargetUser(item);
                                              toggleModal("withdrawalRestriction");
                                            }}
                                          >
                                            <Icon name={item?.withdrawalDisabled ? "unlock" : "lock"}></Icon>
                                            <span>{item?.withdrawalDisabled ? "Enable" : "Disable"} Withdrawals</span>
                                          </DropdownItem>
                                        </li>
                                      </>
                                    )}
                                    {item?.status !== "fraudulent" && hasPermission("users.suspend") && (
                                      <li
                                        onClick={() => {
                                          setUserId(item?._id);
                                          updateUserStatus({ status: "fraudulent" });
                                        }}
                                      >
                                        <DropdownItem
                                          tag="a"
                                          href="#suspend"
                                          onClick={(ev) => {
                                            ev.preventDefault();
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
                        </DataTableRow>
                      </DataTableItem>
                    );
                  })}
                </DataTableBody>
                <div className="card-inner">
                  {users?.pagination?.total > 0 && (
                    <PaginationComponent
                      itemPerPage={itemsPerPage}
                      totalItems={users?.pagination?.total}
                      paginate={paginate}
                      currentPage={Number(currentPage)}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="text-center" style={{ paddingBlock: "1rem" }}>
                <span className="text-silent">No users record found</span>
              </div>
            )}
          </DataTable>
        </Block>
        <AddModal modal={view.finance} closeModal={closeModal} userId={userId} onSubmit={onFormSubmit} />

        <UserTypeModal
          modal={view.userType}
          formData={formData}
          setFormData={setFormData}
          closeModal={closeModal}
          onSubmit={onSubmitUserType}
          filterStatus={filterStatus}
        />

        <SendAnnouncementModal
          closeModal={closeModal}
          modal={showAnnouncementModal}
          createFunction={createAnnouncement}
          selectedUsers={selected}
        />

        <UserChartModal
          modal={showChartModal}
          closeModal={() => setShowChartModal(false)}
          period={period}
          startDate={startDate}
          endDate={endDate}
        />

        <WithdrawalRestrictionModal
          isOpen={view.withdrawalRestriction}
          closeModal={closeModal}
          user={restrictionTargetUser}
          onConfirm={handleWithdrawalRestrictionConfirm}
          isSubmitting={isUpdatingWithdrawalRestriction}
        />
      </Content>
    </React.Fragment>
  );
};
export default UserList;
