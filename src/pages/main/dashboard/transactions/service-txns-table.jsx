import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Badge,
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  UncontrolledDropdown,
  Nav,
  NavItem,
  NavLink,
} from "reactstrap";
import { useGetServiceTransactionsOverview, useRequeryTransaction } from "../../../../api/transactions";
import {
  Block,
  Button,
  CodeBlock,
  Col,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
  Row,
  UserAvatar,
} from "../../../../components/Component";
import {
  findUpper,
  formatDateWithHyphen,
  formatDateWithTime,
  formatter,
  tableNumbers,
  truncateText,
} from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import Search from "../tables/Search";
import SortToolTip from "../tables/SortTooltip";
import { FilterOptions } from "../tables/filter-select";
import { ServicesFilterOptions, getServiceFilterOptions } from "./static-data";
import { useGetProviders } from "../../../../api/service-providers";
import { ServicesStatsCard } from "./stats-card";
import UpdateStatusModal from "./modals/update-status";
import ReverseModal from "./modals/reverse-transaction";
import { usePermission } from "../../../../utils/usePermission";
import { WalletAmountStatsCard } from "../wallet/stats-card";
import DateRangeFilter from "../tables/date-range-filter";
import TransactionChartModal from "./TransactionChartModal";
import TransactionProductModal from "./modals/transaction-product-modal";
import {
  TransactionFallbackBadges,
  TransactionFallbackDetails,
} from "./components/TransactionFallbackInsights";
import "../service-providers/modals/configure-fallback-modal.css";

export const formatTransactionType = (serviceNameOrNetwork, rawType) => {
  if (!rawType && !serviceNameOrNetwork) return "-";

  const formatTypeName = (t) => {
    if (!t) return "";
    switch (t.toLowerCase()) {
      case "airtime_epin":
        return "Airtime E-PIN";
      case "data_epin":
        return "Data E-PIN";
      case "airtime_cash":
        return "Airtime To Cash";
      case "internationalairtime":
        return "Int. Airtime";
      case "internationaldata":
        return "Int. Data";
      case "cable_tv":
        return "Cable TV";
      default:
        return t
          .split(/[_\s]+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
    }
  };

  const typeStr = formatTypeName(rawType);
  const prefixStr = (serviceNameOrNetwork || "").trim();

  if (!prefixStr) return typeStr;
  if (!typeStr) return prefixStr;

  const prefixLower = prefixStr.toLowerCase();
  const typeWords = typeStr.split(/[\s-]+/);

  // Filter out words from type that are already present in prefix (e.g. "Airtime", "Data")
  const remainingTypeWords = typeWords.filter(
    (word) => !prefixLower.includes(word.toLowerCase())
  );

  if (remainingTypeWords.length === 0) {
    return prefixStr;
  }

  // If some words remain (e.g. "E-PIN" from "Airtime E-PIN"), join with hyphen
  const remainingSuffix = remainingTypeWords.join(" ");
  return `${prefixStr} - ${remainingSuffix}`;
};

export const getProviderDisplay = (item) => {
  const p = (item?.provider || "").trim();
  const sName = (item?.meta?.serviceName || "").toLowerCase().trim();
  const sCode = (item?.meta?.serviceCode || "").toLowerCase().trim();
  const net = (item?.meta?.network || "").toLowerCase().trim();
  const pLower = p.toLowerCase();

  // Known real providers
  const knownProviders = [
    "pairgate",
    "clubkonnect",
    "coolsub",
    "bilalsadasub",
    "vtpass",
    "safehaven",
    "savehaven",
    "xixapay",
    "nigeriasmm",
    "monnify",
    "flutterwave",
    "paystack",
  ];
  if (knownProviders.includes(pLower)) {
    return p;
  }

  // Check if provider is wrongly carrying the service name, network, or service code
  const isErroneous =
    !p ||
    (sName && pLower === sName) ||
    (sCode && pLower === sCode) ||
    (net && pLower === net) ||
    pLower.includes("airtime") ||
    pLower.includes("data");

  if (isErroneous) {
    // Try to extract actual provider from metadata
    const metaProvider =
      item?.meta?.providerResponse?.providerCode ||
      item?.meta?.providerResponse?.provider ||
      item?.meta?.providerCode ||
      item?.meta?.provider?.code ||
      item?.meta?.provider?.name ||
      item?.meta?.serviceProvider?.code ||
      item?.meta?.serviceProvider?.name;

    if (
      metaProvider &&
      !metaProvider.toLowerCase().includes("airtime") &&
      !metaProvider.toLowerCase().includes("data")
    ) {
      return metaProvider;
    }

    // If it's an EPIN transaction, Pairgate is the primary EPIN processor
    if (item?.type === "airtime_epin" || item?.type === "data_epin") {
      return "Pairgate";
    }
  }

  return p || "-";
};

export const ServiceTransactionTable = ({
  type,
  purpose,
  data,
  isLoading,
  showStats,
  hideFilter = false,
  showType = true,
  summary = null,
  showUserSummary = false,
  searchPlaceholder = "reference",
}) => {
  const { hasPermission } = usePermission();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const itemsPerPage = searchParams.get("limit") ?? 100;
  const currentPage = searchParams.get("page") ?? 1;
  const status = searchParams.get("status") ?? "";
  const period = searchParams.get("period") ?? "custom";
  const startDate = searchParams.get("startDate") ?? "";
  const endDate = searchParams.get("endDate") ?? "";
  const provider = searchParams.get("provider") ?? "";
  const service = searchParams.get("service") ?? "";
  const serviceType = searchParams.get("serviceType") ?? "";
  const channel = searchParams.get("channel") ?? "";
  const search = searchParams.get("search") ?? "";

  const { data: serviceTxnsOverview, isLoading: fetchingOverview } = useGetServiceTransactionsOverview(
    period,
    startDate,
    endDate,
  );

  const [editedId, setEditedId] = useState(null);
  const [showChartModal, setShowChartModal] = useState(false);

  const [formData, setFormData] = useState({
    reference: "",
    amount: "",
    type: "",
    provider: "",
    remark: "",
    status: "",
    fullName: "",
    email: "",
    phone: "",
    date: "",
    channel: "",
    balanceBefore: "",
    balanceAfter: "",
    meta: {},
  });
  const [view, setView] = useState({
    edit: false,
    add: false,
    details: false,
  });
  const [showStatus, setShowStatus] = useState(false);
  const [showReverse, setShowReverse] = useState(false);
  const [statusToUpdate, setStatusToUpdate] = useState("");
  const [onSearch, setonSearch] = useState(false);
  const [filters, setfilters] = useState({});
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [selectedProductRef, setSelectedProductRef] = useState(null);

  const handleCloseProductModal = useCallback(() => {
    setIsProductModalOpen(false);
    setSelectedProductRef(null);
  }, []);
  const { mutate: requeryTransaction, isLoading: isRequerying } = useRequeryTransaction();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  // function to close the form modal
  const onFormCancel = () => {
    setView({ edit: false, add: false, details: false });
    setTimeout(() => {
      resetForm();
    }, 500);
  };

  const resetForm = () => {
    setFormData({
      reference: "",
      amount: "",
      type: "",
      provider: "",
      remark: "",
      status: "",
      fullName: "",
      email: "",
      phone: "",
      channel: "",
      date: "",
      balanceBefore: "",
      balanceAfter: "",
    });
    reset({});
  };

  // function that loads the want to editted data
  const onEditClick = (id) => {
    data?.transactions?.forEach((item) => {
      let customerDetails;
      if (item?._id === id) {
        if (item.type === "electricity") {
          customerDetails = {
            meterName: item?.meta?.serviceName,
            meterNumber: item?.meta?.meterNumber,
            meterType: item?.meta?.meterType,
            token: item?.meta?.token,
          };
        }
        if (item.type === "airtime") {
          customerDetails = {
            customerPhone: item?.meta?.phone,
            network: item?.meta?.serviceName,
          };
        }
        if (item.type === "data") {
          customerDetails = {
            customerPhone: item?.meta?.phone,
            network: item?.meta?.serviceName,
            bundle: item?.meta?.productName,
          };
        }
        if (item.type === "betting") {
          customerDetails = {
            bettingId: item?.meta?.customerId,
            bettingProvider: item?.meta?.serviceCode,
          };
        }
        if (item.type === "cable_tv") {
          customerDetails = {
            smartCardNumber: item?.meta?.smartCardNumber,
            productName: item?.meta?.productName,
            serviceName: item?.meta?.serviceName,
          };
        }
        if (item.type === "education") {
          customerDetails = {
            productName: item?.meta?.productName,
            serviceName: item?.meta?.serviceName,
          };
        }

        setFormData({
          _id: item?._id,
          id: item?._id,
          reference: item?.reference,
          amount: item?.amount,
          type: item?.type,
          purpose: item?.purpose,
          provider: item?.provider,
          remark: item?.remark,
          status: item?.status,
          fullName: `${item?.userId?.firstname} ${item?.userId?.lastname}`,
          email: item?.userId?.email,
          phone: item?.userId?.phone,
          channel: item?.channel,
          meta: item?.meta,
          date: item?.createdAt,
          balanceBefore: item?.balanceBefore,
          balanceAfter: item?.balanceAfter,
          profit: item?.profit,
          transactableId: item?.transactableId,
          transactableType: item?.transactableType,
          ...customerDetails,
        });
      }
    });
    setEditedId(id);
    setView({ add: false, edit: true });
  };

  // function to filter data
  const filterData = useCallback(() => {
    return;
  }, []);

  // toggle function to view product details
  const toggle = (type) => {
    setView({
      edit: type === "edit" ? true : false,
      add: type === "add" ? true : false,
      details: type === "details" ? true : false,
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

  const statusColor = useCallback((status) => {
    if (status === "pending") {
      return "warning";
    } else if (status === "processing") {
      return "info";
    } else if (status === "success") {
      return "success";
    } else if (status === "reversed") {
      return "secondary";
    } else {
      return "danger";
    }
  }, []);

  const hasDateFilter = startDate && endDate;

  const formatDateDisplay = (dateString) => {
    if (!dateString) return "";
    const cleanDate = dateString.includes("T") ? dateString : `${dateString}T00:00:00`;
    const date = new Date(cleanDate);
    return isNaN(date.getTime())
      ? dateString
      : date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
  };

  const resetDateFilter = () => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.delete("startDate");
      newParams.delete("endDate");
      newParams.delete("period");
      newParams.set("page", "1");
      return newParams;
    });
  };

  const serviceLabel = (() => {
    const t = (type || purpose || "").toLowerCase();
    if (t.includes("data") || t.includes("airtime")) return "Network";
    if (t.includes("elect")) return "DisCo";
    if (t.includes("cable") || t.includes("tv")) return "Operator";
    if (t.includes("bet")) return "Platform";
    if (t.includes("edu")) return "Board";
    return "Service";
  })();

  const { data: providersData } = useGetProviders(1, 200);

  const dynamicProviderOptions = useMemo(() => {
    const list = providersData?.data || [];
    if (!list || list.length === 0) return null;
    return [
      { value: "", label: "All Providers" },
      ...list.map((p) => ({
        value: p.code || p.name.toLowerCase(),
        label: p.name,
      })),
    ];
  }, [providersData]);

  const filterOptions = useMemo(
    () => getServiceFilterOptions(type, purpose, dynamicProviderOptions),
    [type, purpose, dynamicProviderOptions],
  );
  const hasActiveFilterPills = Boolean(
    provider || service || serviceType || channel || search || hasDateFilter,
  );

  const removeFilter = (key) => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.delete(key);
      newParams.set("page", "1");
      return newParams;
    });
  };

  const clearAllFilters = () => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams();
      if (prev.get("limit")) newParams.set("limit", prev.get("limit"));
      newParams.set("page", "1");
      return newParams;
    });
  };

  useEffect(() => {
    reset(formData);
  }, [formData, reset]);

  //scroll off when sidebar shows
  useEffect(() => {
    view.add ? document.body.classList.add("toggle-shown") : document.body.classList.remove("toggle-shown");
  }, [view.add]);

  return (
    <>
      {/* Date Range & Period Filter Section */}
      {showStats && (
        <div className="mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            {/* Quick Period Buttons */}
            <div
              className="btn-group bg-white p-1 rounded border shadow-sm"
              role="group"
              style={{ gap: 2 }}
            >
              {[
                { label: "All Time", value: "all" },
                { label: "Today", value: "today" },
                { label: "7 Days", value: "7d" },
                { label: "30 Days", value: "1m" },
              ].map((opt) => {
                const isSelected =
                  (!period || period === "all" || period === "custom") && opt.value === "all" && !hasDateFilter
                    ? true
                    : period === opt.value && !hasDateFilter;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`btn btn-xs rounded ${
                      isSelected
                        ? "btn-primary shadow-sm"
                        : "btn-outline-light text-dark border-0"
                    }`}
                    style={{ fontSize: 12, padding: "5px 12px", fontWeight: 500 }}
                    onClick={() => {
                      setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        if (opt.value === "all") {
                          next.delete("period");
                        } else {
                          next.set("period", opt.value);
                        }
                        next.delete("startDate");
                        next.delete("endDate");
                        next.set("page", "1");
                        return next;
                      });
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="d-flex align-items-center gap-2">
              {hasDateFilter && (
                <div
                  className="d-inline-flex align-items-center fw-medium px-3 bg-white rounded border text-primary small shadow-sm"
                  style={{ height: "38px" }}
                >
                  <Icon name="calendar" className="me-1" />
                  <span>
                    {startDate === endDate || !endDate
                      ? formatDateDisplay(startDate)
                      : `${formatDateDisplay(startDate)} - ${formatDateDisplay(endDate)}`}
                  </span>
                </div>
              )}
              {hasDateFilter && (
                <button
                  type="button"
                  className="btn btn-outline-danger bg-white border rounded shadow-sm d-inline-flex align-items-center gap-1 px-2 text-danger"
                  style={{ height: "38px", fontSize: "12px", fontWeight: 500 }}
                  onClick={resetDateFilter}
                >
                  <Icon name="cross-sm" />
                  <span>Reset</span>
                </button>
              )}
              <div
                className="bg-white rounded border shadow-sm d-inline-flex align-items-center"
                style={{ height: "38px" }}
              >
                <DateRangeFilter />
              </div>

              {/* View Chart Button */}
              <button
                type="button"
                className="btn btn-white bg-white border rounded shadow-sm d-inline-flex align-items-center gap-1 px-3 text-dark"
                onClick={() => setShowChartModal(true)}
                style={{ height: "38px", fontSize: "13px", fontWeight: 500, whiteSpace: "nowrap" }}
                title="View Transaction Statistics Chart"
              >
                <Icon name="bar-chart" className="text-primary" style={{ fontSize: "15px" }} />
                <span>Stats</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showStats &&
        (fetchingOverview ? (
          <LoadingSpinner />
        ) : (
          <Row className="g-3 mb-4 align-items-stretch">
            <Col lg={5}>
              <WalletAmountStatsCard
                data={serviceTxnsOverview?.data?.overview?.totals?.totalAmount ?? 0}
                successful={
                  serviceTxnsOverview?.data?.overview?.typeBreakdown?.find((stat) => stat?._id === type)
                    ?.successAmount ?? serviceTxnsOverview?.data?.overview?.totals?.successAmount
                }
                profit={
                  serviceTxnsOverview?.data?.overview?.typeBreakdown?.find((stat) => stat?._id === type)?.totalProfit ??
                  serviceTxnsOverview?.data?.overview?.totals?.totalProfit
                }
              />
            </Col>
            <Col lg={7}>
              <ServicesStatsCard
                tradeTypeStat={serviceTxnsOverview?.data?.overview?.typeBreakdown?.find(
                  (tradeType) => tradeType?._id === type,
                )}
                data={serviceTxnsOverview?.data?.overview?.totals}
              />
            </Col>
          </Row>
        ))}

      <Block>
        <Card>
          {showUserSummary && summary && (
            <div className="ud-tab-summary-strip">
              <div className="ud-tab-summary-item">
                <span className="ud-tab-summary-label">Total Traded</span>
                <span className="ud-tab-summary-value text-primary">
                  {formatter("NGN").format(summary.totalTraded ?? 0)}
                </span>
                <span className="ud-tab-summary-meta">Successful service volume</span>
              </div>
              <div className="ud-tab-summary-item">
                <span className="ud-tab-summary-label">Service Transactions</span>
                <span className="ud-tab-summary-value">
                  {(summary.successfulCount ?? 0).toLocaleString()} / {(summary.totalCount ?? 0).toLocaleString()}
                </span>
                <span className="ud-tab-summary-meta">Successful vs total matching</span>
              </div>
              <div className="ud-tab-summary-item">
                <span className="ud-tab-summary-label">Service P/L</span>
                <span
                  className={`ud-tab-summary-value ${
                    (summary.totalProfitLoss ?? 0) >= 0 ? "text-success" : "text-danger"
                  }`}
                >
                  {formatter("NGN").format(summary.totalProfitLoss ?? 0)}
                </span>
                <span className="ud-tab-summary-meta">Across successful service transactions</span>
              </div>
            </div>
          )}
          {!hideFilter && (
            <Nav tabs className="nav nav-tabs nav-tabs-card">
              {ServicesFilterOptions[0]?.options?.map((item, index) => (
                <NavItem key={index}>
                  <NavLink
                    tag="a"
                    href="#tab"
                    className={status === item?.value ? "active" : ""}
                    onClick={(ev) => {
                      ev.preventDefault();
                      setSearchParams((prev) => {
                        const newParams = new URLSearchParams(prev);
                        newParams.set("status", item?.value);
                        newParams.set("page", "1");
                        return newParams;
                      });
                    }}
                  >
                    {item.label}
                  </NavLink>
                </NavItem>
              ))}
            </Nav>
          )}
          <div className="card-inner border-bottom">
            <div className="card-title-group">
              <div className="card-title">
                <h5 className="title">Transactions</h5>
              </div>
              <div className="card-tools me-n1">
                <ul className="btn-toolbar gx-1">
                  <li>
                    <Button
                      href="#search"
                      onClick={(ev) => {
                        ev.preventDefault();
                        setonSearch(true);
                      }}
                      className="btn-icon search-toggle toggle-search"
                    >
                      <Icon name="search"></Icon>
                    </Button>
                  </li>
                  <li className="btn-toolbar-sep"></li>
                  <li>
                    <FilterOptions options={filterOptions} showDate />
                  </li>
                  <li>
                    <UncontrolledDropdown>
                      <DropdownToggle tag="a" className="btn btn-trigger btn-icon dropdown-toggle">
                        <Icon name="setting"></Icon>
                      </DropdownToggle>
                      <DropdownMenu end className="dropdown-menu-xs">
                        <SortToolTip />
                      </DropdownMenu>
                    </UncontrolledDropdown>
                  </li>
                </ul>
              </div>
              {/* Search component */}
              <Search onSearch={onSearch} setonSearch={setonSearch} placeholder={searchPlaceholder} />
            </div>
          </div>
          {hasActiveFilterPills && (
            <div className="card-inner py-2 px-4 bg-lighter border-bottom d-flex flex-wrap align-items-center gap-2">
              <span className="text-muted fs-12px fw-medium me-1">
                <Icon name="filter" className="me-1" /> Active Filters:
              </span>
              {provider && (
                <Badge color="primary" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>Provider: <strong>{provider}</strong></span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-primary d-inline-flex align-items-center"
                    onClick={() => removeFilter("provider")}
                    title="Remove provider filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              {service && (
                <Badge color="info" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>{serviceLabel}: <strong>{service}</strong></span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-info d-inline-flex align-items-center"
                    onClick={() => removeFilter("service")}
                    title="Remove service filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              {serviceType && (
                <Badge color="info" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>Type: <strong>{serviceType}</strong></span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-info d-inline-flex align-items-center"
                    onClick={() => removeFilter("serviceType")}
                    title="Remove service type filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              {channel && (
                <Badge color="secondary" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>Channel: <strong>{channel.toUpperCase()}</strong></span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-secondary d-inline-flex align-items-center"
                    onClick={() => removeFilter("channel")}
                    title="Remove channel filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              {search && (
                <Badge color="light" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>Search: <strong>{search}</strong></span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-dark d-inline-flex align-items-center"
                    onClick={() => removeFilter("search")}
                    title="Remove search filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              {hasDateFilter && (
                <Badge color="warning" className="badge-dim d-inline-flex align-items-center gap-1 py-1 px-2">
                  <span>
                    Date:{" "}
                    <strong>
                      {startDate === endDate || !endDate
                        ? formatDateDisplay(startDate)
                        : `${formatDateDisplay(startDate)} - ${formatDateDisplay(endDate)}`}
                    </strong>
                  </span>
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 ms-1 text-warning d-inline-flex align-items-center"
                    onClick={resetDateFilter}
                    title="Remove date filter"
                  >
                    <Icon name="cross-sm" />
                  </button>
                </Badge>
              )}
              <Button
                color="link"
                size="sm"
                className="btn-link text-danger text-decoration-none py-0 px-1 ms-auto fs-12px"
                onClick={clearAllFilters}
              >
                Clear all
              </Button>
            </div>
          )}
          <div className="card-inner-group">
            <div className="card-inner p-0">
              {isLoading ? (
                <LoadingSpinner />
              ) : data?.pagination?.total > 0 ? (
                <>
                  <DataTableBody className="is-compact">
                    <DataTableHead className="tb-tnx-head bg-white fw-bold text-secondary">
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">S/N</span>
                      </DataTableRow>
                      <DataTableRow>
                        <span className="tb-tnx-head bg-white text-secondary">Fullname</span>
                      </DataTableRow>
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">Reference Number</span>
                      </DataTableRow>
                      {/* {(purpose === "data" || purpose === "international-data") && (
                        <DataTableRow>
                          <span className="tb-tnx-head bg-white text-secondary">Bundle</span>
                        </DataTableRow>
                      )} */}
                      <DataTableRow>
                        <span className="tb-tnx-head bg-white text-secondary">Amount</span>
                      </DataTableRow>
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">P/L</span>
                      </DataTableRow>
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">Balance After</span>
                      </DataTableRow>
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">Provider</span>
                      </DataTableRow>
                      {showType && (
                        <DataTableRow size="md">
                          <span className="tb-tnx-head bg-white text-secondary">Type</span>
                        </DataTableRow>
                      )}
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">Channel</span>
                      </DataTableRow>
                      <DataTableRow size="md">
                        <span className="tb-tnx-head bg-white text-secondary">Date</span>
                      </DataTableRow>
                      <DataTableRow>
                        <span className="tb-tnx-head bg-white text-secondary">Status</span>
                      </DataTableRow>

                      <DataTableRow className="nk-tb-col-tools">
                        <ul className="nk-tb-actions gx-1 my-n1">
                          <li className="me-n1">
                            <UncontrolledDropdown>
                              <DropdownToggle
                                tag="a"
                                href="#toggle"
                                onClick={(ev) => ev.preventDefault()}
                                className="dropdown-toggle btn btn-icon btn-trigger disabled"
                              >
                                <Icon name="more-h"></Icon>
                              </DropdownToggle>
                            </UncontrolledDropdown>
                          </li>
                        </ul>
                      </DataTableRow>
                    </DataTableHead>
                    {data?.transactions?.map((item, index) => {
                      return (
                        <DataTableItem key={item?._id} className="text-secondary">
                          <DataTableRow size="md">
                            <span className="text-capitalize">
                              {tableNumbers(currentPage, itemsPerPage) + index + 1}
                            </span>
                          </DataTableRow>
                          <DataTableRow>
                            <Link to={`/user-details/${item?.userId?._id}`}>
                              <div className="user-card">
                                <div className="user-name">
                                  <span className="tb-lead text-primary text-capitalize fw-bold">
                                    {truncateText(`${item?.userId?.firstname} ${item?.userId?.lastname}`, 20)}{" "}
                                  </span>
                                </div>
                              </div>
                            </Link>
                          </DataTableRow>
                          {/* {(purpose === "data" || purpose === "international-data") && (
                            <DataTableRow>
                              <span className="text-capitalize">{item?.meta?.product?.name}</span>
                            </DataTableRow>
                          )} */}
                          <DataTableRow size="md">
                            <span>{item?.reference}</span>
                          </DataTableRow>
                          <DataTableRow>
                            <span>{formatter("NGN").format(item?.amount)}</span>
                          </DataTableRow>
                          <DataTableRow size="md">
                            <span
                              className="fw-bold"
                              style={{
                                color: (item?.profit ?? 0) > 0 ? "#16a34a" : (item?.profit ?? 0) < 0 ? "#dc2626" : "#64748b",
                                fontSize: 12,
                              }}
                            >
                              {(item?.profit ?? 0) > 0 ? "+" : ""}
                              {formatter("NGN").format(item?.profit ?? 0)}
                            </span>
                          </DataTableRow>

                          <DataTableRow size="md">
                            <span className="text-capitalize">{formatter("NGN").format(item?.balanceAfter)}</span>
                          </DataTableRow>
                          <DataTableRow size="md">
                            <span className="text-capitalize">{getProviderDisplay(item)}</span>
                          </DataTableRow>
                          {showType && (
                            <DataTableRow size="md">
                              <span className="text-capitalize">
                                {formatTransactionType(
                                  item?.meta?.serviceName || item?.meta?.network,
                                  item?.type,
                                )}
                              </span>
                            </DataTableRow>
                          )}
                          <DataTableRow size="md">
                            <span className="text-capitalize"> {item?.channel}</span>
                          </DataTableRow>

                          <DataTableRow size="md">
                            <span>{formatDateWithHyphen(item?.createdAt)}</span>
                          </DataTableRow>
                          <DataTableRow>
                            <div className="d-inline-flex align-items-center flex-wrap gap-1">
                              <Badge
                                className="badge-sm badge-dot has-bg  d-sm-inline-flex"
                                color={statusColor(item.status)}
                              >
                                <span className="ccap">{item.status}</span>
                              </Badge>
                              <TransactionFallbackBadges meta={item?.meta} status={item?.status} />
                            </div>
                          </DataTableRow>
                          <DataTableRow className="nk-tb-col-tools">
                            <ul className="nk-tb-actions gx-1 my-n1">
                              <li className="me-n1">
                                <UncontrolledDropdown>
                                  <DropdownToggle
                                    tag="a"
                                    href="#more"
                                    onClick={(ev) => ev.preventDefault()}
                                    className="dropdown-toggle btn btn-icon btn-trigger"
                                  >
                                    <Icon name="more-h"></Icon>
                                  </DropdownToggle>
                                  <DropdownMenu end>
                                    <ul className="link-list-opt no-bdr">
                                      <li>
                                        <DropdownItem
                                          tag="a"
                                          href="#edit"
                                          onClick={(ev) => {
                                            ev.preventDefault();
                                            onEditClick(item?._id);
                                            toggle("details");
                                          }}
                                        >
                                          <Icon name="eye"></Icon>
                                          <span>View</span>
                                        </DropdownItem>
                                      </li>
                                      {(item?.status === "pending" || item?.status === "processing") && hasPermission("transactions.update") && (
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#requery"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              requeryTransaction(item?._id);
                                            }}
                                          >
                                            <Icon name="reload"></Icon>
                                            <span>Requery Provider</span>
                                          </DropdownItem>
                                        </li>
                                      )}
                                      {item?.status === "pending" && hasPermission("transactions.update") && (
                                        <>
                                          <li>
                                            <DropdownItem
                                              tag="a"
                                              href="#edit"
                                              onClick={(ev) => {
                                                ev.preventDefault();

                                                setEditedId(item?._id);
                                                setStatusToUpdate("success");
                                                setShowStatus(true);
                                              }}
                                            >
                                              <Icon name="check"></Icon>
                                              <span>Mark as successful</span>
                                            </DropdownItem>
                                          </li>

                                          <li>
                                            <DropdownItem
                                              tag="a"
                                              href="#edit"
                                              onClick={(ev) => {
                                                ev.preventDefault();

                                                setEditedId(item?._id);
                                                setStatusToUpdate("failed");
                                                setShowStatus(true);
                                              }}
                                            >
                                              <Icon name="cross"></Icon>
                                              <span>Mark as Failed</span>
                                            </DropdownItem>
                                          </li>
                                        </>
                                      )}

                                      {item?.status === "failed" && hasPermission("transactions.reverse") && (
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#edit"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setEditedId(item?._id);
                                              setShowReverse(true);
                                            }}
                                          >
                                            <Icon name="curve-up-left"></Icon>
                                            <span>Reverse</span>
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
                    {data?.pagination?.total > 0 && (
                      <PaginationComponent
                        itemPerPage={itemsPerPage}
                        totalItems={data?.pagination?.total}
                        paginate={paginate}
                        currentPage={Number(currentPage)}
                      />
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center" style={{ paddingBlock: "1rem" }}>
                  <span className="text-silent">No transaction record found</span>
                </div>
              )}
            </div>
          </div>
        </Card>
      </Block>

      <Modal isOpen={view.details} toggle={() => onFormCancel()} className="modal-dialog-centered" size="lg">
        <ModalBody>
          <a href="#cancel" className="close">
            {" "}
            <Icon
              name="cross-sm"
              onClick={(ev) => {
                ev.preventDefault();
                onFormCancel();
              }}
            ></Icon>
          </a>
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="nk-modal-head">
              <h4 className="nk-modal-title title">Transaction Details</h4>
            </div>
            {(formData?.status === "pending" || formData?.status === "processing") && hasPermission("transactions.update") && (
              <div>
                <Button
                  color="primary"
                  size="sm"
                  className="btn-dim d-inline-flex align-items-center gap-1"
                  disabled={isRequerying}
                  onClick={(ev) => {
                    ev.preventDefault();
                    const targetId = editedId || formData?._id || formData?.id;
                    requeryTransaction(targetId, {
                      onSuccess: (res) => {
                        const outcome = res?.data?.outcome;
                        if (outcome === "success" || outcome === "failed") {
                          setFormData((prev) =>
                            prev && (prev._id === targetId || prev.id === targetId)
                              ? { ...prev, status: outcome }
                              : prev,
                          );
                        }
                      },
                    });
                  }}
                >
                  <Icon name="reload" className={isRequerying ? "icon-spin" : ""} />
                  <span>{isRequerying ? "Requerying..." : "Requery Provider"}</span>
                </Button>
              </div>
            )}
            {(formData?.transactableId || formData?.bundle || formData?.productName) && (
              <div>
                <button
                  type="button"
                  className="pf-cfg-btn pf-cfg-btn-active"
                  onClick={(ev) => {
                    ev.preventDefault();
                    setSelectedProductRef({
                      productId: formData?.transactableId,
                      productName: formData?.bundle || formData?.productName,
                      serviceCode: formData?.meta?.serviceCode,
                      provider: formData?.provider,
                    });
                    setIsProductModalOpen(true);
                  }}
                  title="View & Edit Product"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pf-cfg-btn-icon">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span>View / Edit Product</span>
                </button>
              </div>
            )}
            <p
              style={{
                fontSize: "24px",
              }}
              className="fw-bold text-primary mb-0 ms-auto"
            >
              Total:{" "}
              {formatter("NGN").format(
                formData?.meta?.chargeInfo?.totalAmount ||
                  formData.meta?.chargeInfo?.baseAmount ||
                  formData?.amount ||
                  0,
              )}
            </p>
          </div>
          <div className="nk-tnx-details mt-sm-3">
            <Row className="gy-2">
              <Col lg={4}>
                <span className="sub-text">Transaction Reference</span>
                <span className="caption-text">{formData.reference}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Amount</span>
                <span className="caption-text">
                  {formatter("NGN").format(formData.meta?.chargeInfo?.baseAmount || formData?.amount || 0)}
                </span>
              </Col>

              <Col size={4}>
                <span className="sub-text">Service Charge</span>
                <span className="caption-text">
                  {formatter("NGN").format(formData?.meta?.chargeInfo?.serviceCharge || 0)}
                </span>
              </Col>
              {formData?.meta?.discountCode && (
                <Col size={4}>
                  <span className="sub-text">Coupon Code</span>
                  <span className="caption-text">{formData?.meta?.discountCode}</span>
                </Col>
              )}
              <Col size={4}>
                <span className="sub-text">Cashback</span>
                <span className="caption-text text-success fw-bold">
                  {formatter("NGN").format(
                    formData?.cashback ||
                    formData?.meta?.cashbackAmount ||
                    formData?.meta?.cashbackInfo?.amount ||
                    formData?.meta?.chargeInfo?.cashbackAmount ||
                    formData?.meta?.amountSaved ||
                    0
                  )}
                </span>
              </Col>
              <Col size={4}>
                <span className="sub-text">Total Amount</span>
                <span className="caption-text fw-bold">
                  {formatter("NGN").format(formData?.meta?.chargeInfo?.totalAmount || formData?.amount || 0)}
                </span>
              </Col>
              <Col size={4}>
                <span className="sub-text">Balance Before</span>
                <span className="caption-text">
                  {formData?.balanceBefore ? formatter("NGN").format(formData?.balanceBefore) : "N/A"}
                </span>
              </Col>
              <Col size={4}>
                <span className="sub-text">Balance After</span>
                <span className="caption-text">
                  {formData?.balanceAfter ? formatter("NGN").format(formData?.balanceAfter) : "N/A"}
                </span>
              </Col>
              <Col size={4}>
                <span className="sub-text">Profit/Loss</span>
                <span
                  className="caption-text fw-bold"
                  style={{
                    color: (formData?.profit || 0) > 0 ? "#16a34a" : (formData?.profit || 0) < 0 ? "#dc2626" : "#64748b",
                  }}
                >
                  {(formData?.profit || 0) > 0 ? "+" : ""}
                  {formatter("NGN").format(formData?.profit || 0)}
                </span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Type</span>
                <span className="caption-text ccap">{formData.type?.replaceAll("_", " ")}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Channel</span>
                <span className="caption-text ccap">{formData.channel}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Provider</span>
                <span className="caption-text ccap">{getProviderDisplay(formData)}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Status</span>
                <span className="caption-text d-inline-flex align-items-center flex-wrap gap-1">
                  <Badge className="badge-sm badge-dot has-bg d-inline-flex" color={statusColor(formData.status)}>
                    <span className="ccap">{formData.status}</span>
                  </Badge>
                  <TransactionFallbackBadges meta={formData?.meta} status={formData?.status} />
                </span>
              </Col>

              {formData?.type === "airtime" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Recharged Number</span>
                    <span className="caption-text">{formData.customerPhone}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Network</span>
                    <span className="caption-text">{formData.network?.replace("Airtime", "")}</span>
                  </Col>
                </>
              )}

              {formData?.type === "data" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Recharged Number</span>
                    <span className="caption-text">{formData.customerPhone}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Network</span>
                    <span className="caption-text">{formData.network}</span>
                  </Col>
                  <Col lg={12}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        backgroundColor: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      <div>
                        <span className="sub-text mb-0" style={{ fontSize: "11px", color: "#64748b" }}>Data Bundle</span>
                        <span className="caption-text fw-bold text-dark" style={{ fontSize: "13px" }}>{formData.bundle}</span>
                      </div>
                      {(formData?.transactableId || formData?.bundle) && (
                        <button
                          type="button"
                          className="pf-cfg-btn pf-cfg-btn-active"
                          onClick={() => {
                            setSelectedProductRef({
                              productId: formData?.transactableId,
                              productName: formData?.bundle,
                              serviceCode: formData?.meta?.serviceCode,
                              provider: formData?.provider,
                            });
                            setIsProductModalOpen(true);
                          }}
                          title="View & Edit Product"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pf-cfg-btn-icon">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          <span>View Product</span>
                        </button>
                      )}
                    </div>
                  </Col>
                </>
              )}
              {formData?.type === "electricity" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Meter Number</span>
                    <span className="caption-text">{formData.meterNumber}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Meter Name</span>
                    <span className="caption-text">{formData.meterName}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Meter Type</span>
                    <span className="caption-text">{formData.meterType}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Token</span>
                    <span className="caption-text ccap">{formData.token?.replace("Token : ", "")}</span>
                  </Col>
                </>
              )}
              {formData?.type === "betting" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Betting ID</span>
                    <span className="caption-text">{formData.bettingId}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Betting Provider</span>
                    <span className="caption-text">{formData.bettingProvider}</span>
                  </Col>
                </>
              )}
              {formData?.type === "cable_tv" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Smart Card Number</span>
                    <span className="caption-text">{formData.smartCardNumber}</span>
                  </Col>
                  <Col lg={4}>
                    <span className="sub-text">Service Name</span>
                    <span className="caption-text">{formData.serviceName}</span>
                  </Col>
                  <Col lg={12}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        backgroundColor: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      <div>
                        <span className="sub-text mb-0" style={{ fontSize: "11px", color: "#64748b" }}>Product Name</span>
                        <span className="caption-text fw-bold text-dark" style={{ fontSize: "13px" }}>{formData.productName}</span>
                      </div>
                      {(formData?.transactableId || formData?.productName) && (
                        <button
                          type="button"
                          className="pf-cfg-btn pf-cfg-btn-active"
                          onClick={() => {
                            setSelectedProductRef({
                              productId: formData?.transactableId,
                              productName: formData?.productName,
                              serviceCode: formData?.meta?.serviceCode,
                              provider: formData?.provider,
                            });
                            setIsProductModalOpen(true);
                          }}
                          title="View & Edit Product"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pf-cfg-btn-icon">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          <span>View Product</span>
                        </button>
                      )}
                    </div>
                  </Col>
                </>
              )}
              {formData?.type === "education" && (
                <>
                  <Col lg={4}>
                    <span className="sub-text">Service Name</span>
                    <span className="caption-text">{formData.serviceName}</span>
                  </Col>
                  <Col lg={12}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        backgroundColor: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                      }}
                    >
                      <div>
                        <span className="sub-text mb-0" style={{ fontSize: "11px", color: "#64748b" }}>Product Name</span>
                        <span className="caption-text fw-bold text-dark" style={{ fontSize: "13px" }}>{formData.productName}</span>
                      </div>
                      {(formData?.transactableId || formData?.productName) && (
                        <button
                          type="button"
                          className="pf-cfg-btn pf-cfg-btn-active"
                          onClick={() => {
                            setSelectedProductRef({
                              productId: formData?.transactableId,
                              productName: formData?.productName,
                              serviceCode: formData?.meta?.serviceCode,
                              provider: formData?.provider,
                            });
                            setIsProductModalOpen(true);
                          }}
                          title="View & Edit Product"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pf-cfg-btn-icon">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          <span>View Product</span>
                        </button>
                      )}
                    </div>
                  </Col>
                </>
              )}
              <Col lg={12}>
                <span className="sub-text">Remark</span>
                <span className="caption-text ccap">{formData.remark}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Date & Time</span>
                <span className="caption-text ccap">{formatDateWithHyphen(formData?.date)}</span>
              </Col>

              <Col lg={12} className="mt-2">
                <h6 className="overline-title text-primary-alt">User Details</h6>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Fullname</span>
                <span className="caption-text">{formData.fullName}</span>
              </Col>

              <Col lg={4}>
                <span className="sub-text">Phone</span>
                <span className="caption-text">{formData.phone ?? "N/A"}</span>
              </Col>
              <Col lg={4}>
                <span className="sub-text">Email</span>
                <span className="caption-text">{formData.email}</span>
              </Col>
              <Col lg={12}>
                <TransactionFallbackDetails
                  meta={formData?.meta}
                  status={formData?.status}
                  reference={formData?.reference}
                />
              </Col>
              <Col lg={12}>
                <CodeBlock title={"Transaction Meta"} language={"JSON"}>
                  {JSON.stringify(formData.meta, null, 2)}
                </CodeBlock>
              </Col>
            </Row>
          </div>
        </ModalBody>
      </Modal>

      <UpdateStatusModal modal={showStatus} closeModal={setShowStatus} editedId={editedId} status={statusToUpdate} />
      <ReverseModal modal={showReverse} closeModal={setShowReverse} editedId={editedId} />
      <TransactionChartModal 
        modal={showChartModal} 
        closeModal={() => setShowChartModal(false)}
        period={period}
        startDate={startDate}
        endDate={endDate}
        type={type}
      />
      <TransactionProductModal
        isOpen={isProductModalOpen}
        toggle={handleCloseProductModal}
        productRef={selectedProductRef}
      />
    </>
  );
};
