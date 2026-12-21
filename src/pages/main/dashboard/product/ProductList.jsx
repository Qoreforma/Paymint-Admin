import React, { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Badge,
  Card,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Modal,
  ModalBody,
  UncontrolledDropdown,
} from "reactstrap";
import {
  Block,
  BlockBetween,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Col,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
  PaginationComponent,
  Row,
} from "../../../../components/Component";
import NoIcon from "../../../../images/no-image-icon.png";
import Content from "../../../../layout/content/Content";
import Head from "../../../../layout/head/Head";
import { formatter } from "../../../../utils/Utils";
import LoadingSpinner from "../../../components/spinner";
import {
  useGetAllProducts,
  useGetProductFilterOptions,
  useToggleProductHot,
  useToggleProductStatus,
  useUpdateProduct,
  useBulkToggleProductStatus,
  useBulkToggleProductHot,
} from "../../../../api/product/products";
import { useGetProviders, useGetServiceTypes } from "../../../../api/service-providers";
import { useGetServices } from "../../../../api/services";
import ConfigureFallbackModal from "../service-providers/modals/configure-fallback-modal";
import "../service-providers/modals/configure-fallback-modal.css";
import ProductViewModal from "./modals/product-view-modal";

// ─── Constants ─────────────────────────────────────────────────────────────
const DATA_TYPES = [
  "SME",
  "SME2",
  "GIFTING",
  "DIRECT",
  "AWOOF DATA",
  "CORPORATE GIFTING",
  "DIRECT COUPON",
  "SOCIAL",
  "NIGHT",
  "WEEKEND",
  "BROADBAND",
  "ALWAYSON",
  "SPECIAL",
];
const DATA_CATEGORIES = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "night",
  "social",
  "broadband",
  "alwayson",
  "weekend",
  "other",
];
const VALIDITY_OPTIONS = [
  { label: "1 Day", value: "1" },
  { label: "7 Days", value: "7" },
  { label: "14 Days", value: "14" },
  { label: "30 Days", value: "30" },
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
  { label: "Monthly", value: "monthly" },
  { label: "Weekly", value: "weekly" },
  { label: "Daily", value: "daily" },
  { label: "Yearly", value: "yearly" },
];
const SIZE_OPTIONS = [
  "500MB", "1GB", "1.5GB", "2GB", "2.5GB", "3GB", "4GB", "5GB",
  "6GB", "7GB", "8GB", "10GB", "15GB", "20GB", "25GB", "30GB",
  "40GB", "50GB", "75GB", "100GB",
];
const SORT_OPTIONS = [
  { label: "Newest First", value: "createdAt", order: "desc", icon: "calendar" },
  { label: "Oldest First", value: "createdAt", order: "asc", icon: "calendar" },
  { label: "Data Size (A-Z)", value: "dataSize", order: "asc", icon: "db" },
  { label: "Data Size (Z-A)", value: "dataSize", order: "desc", icon: "db" },
  { label: "Name (A-Z)", value: "name", order: "asc", icon: "sort-v" },
  { label: "Name (Z-A)", value: "name", order: "desc", icon: "sort-v" },
  { label: "Validity (A-Z)", value: "validity", order: "asc", icon: "clock" },
  { label: "Validity (Z-A)", value: "validity", order: "desc", icon: "clock" },
  { label: "Validity Period (Daily → Yearly)", value: "validityPeriod", order: "asc", icon: "calender-date" },
  { label: "Price (Lowest → Highest)", value: "amount", order: "asc", icon: "money" },
  { label: "Price (Highest → Lowest)", value: "amount", order: "desc", icon: "money" },
  { label: "Provider Cost (Lowest → Highest)", value: "providerAmount", order: "asc", icon: "coins" },
  { label: "🔥 Hot Products First", value: "isHot", order: "desc", icon: "fire" },
];

// ─── Stat Card ─────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color, icon }) => (
  <div className="col-12 col-sm-6 col-xl-3">
    <div
      className="card h-100"
      style={{
        borderRadius: 16,
        border: "none",
        boxShadow: "0 2px 14px rgba(0,0,0,0.05)",
        overflow: "hidden",
      }}
    >
      <div className="card-body d-flex align-items-center gap-3 p-4 p-xl-4" style={{ minHeight: 120 }}>
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 16,
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontSize: 28,
          }}
        >
          {icon}
        </div>
        <div>
          <div className="fw-bold fs-3 lh-1 text-dark" style={{ letterSpacing: "-0.5px" }}>
            {value !== undefined && value !== null && value !== "—"
              ? typeof value === "number"
                ? value.toLocaleString()
                : value
              : "—"}
          </div>
          <div className="text-muted small mt-2 fw-medium">{label}</div>
        </div>
      </div>
    </div>
  </div>
);

// ─── Filter Pill ────────────────────────────────────────────────────────────
const FilterPill = ({ label, onClear }) => (
  <span
    className="badge d-inline-flex align-items-center gap-2"
    style={{
      background: "#dbeafe",
      color: "#1e40af",
      borderRadius: 8,
      padding: "10px 16px",
      fontWeight: 600,
      fontSize: 13,
      border: "1px solid #bfdbfe",
      display: "inline-flex",
      alignItems: "center",
      whiteSpace: "nowrap",
    }}
  >
    {label}
    <span
      style={{
        cursor: "pointer",
        fontWeight: 800,
        fontSize: 16,
        lineHeight: 1,
        marginLeft: 4,
        opacity: 0.7,
        transition: "opacity 0.2s",
      }}
      onMouseEnter={(e) => (e.target.style.opacity = "1")}
      onMouseLeave={(e) => (e.target.style.opacity = "0.7")}
      onClick={onClear}
    >
      ×
    </span>
  </span>
);

// ─── Hot Toggle ─────────────────────────────────────────────────────────────
const HotToggle = ({ productId, isHot }) => {
  const { mutate: toggleHot, isLoading } = useToggleProductHot(productId);

  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: isLoading ? "wait" : "pointer" }}
      onClick={() => !isLoading && toggleHot(!isHot)}
      title={isHot ? "Remove from Hot Products" : "Mark as Hot Product"}
    >
      <div
        style={{
          width: 36,
          height: 20,
          borderRadius: 10,
          background: isHot ? "linear-gradient(135deg,#ff6b35,#f7c59f)" : "#e5e7eb",
          position: "relative",
          transition: "background 0.2s",
          flexShrink: 0,
          boxShadow: isHot ? "0 0 6px 1px rgba(255,107,53,0.35)" : "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 2,
            left: isHot ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#fff",
            boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
            transition: "left 0.2s",
          }}
        />
      </div>
      {isHot && (
        <span style={{ fontSize: 14, filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.2))" }}>🔥</span>
      )}
    </div>
  );
};

// ─── Status Toggle ──────────────────────────────────────────────────────────
const StatusToggle = ({ productId, isActive }) => {
  const { mutate: toggleStatus, isLoading } = useToggleProductStatus(productId);

  return (
    <div className="custom-control-sm custom-switch">
      <input
        type="checkbox"
        className="custom-control-input"
        checked={!!isActive}
        onChange={() => !isLoading && toggleStatus(!isActive)}
        id={`status-${productId}`}
        disabled={isLoading}
      />
      <label className="custom-control-label" htmlFor={`status-${productId}`}>
        <span className={`ccap fw-medium d-none d-md-inline ${isActive ? "text-success" : "text-muted"}`}>
          {isActive ? "Active" : "Inactive"}
        </span>
      </label>
    </div>
  );
};

// ─── Product Detail Modal ───────────────────────────────────────────────────
const ProductDetailModal = ({ isOpen, toggle, product, onEdit, onConfigureFallback }) => {
  return (
    <ProductViewModal
      isOpen={isOpen}
      toggle={toggle}
      product={product}
      onEdit={onEdit}
      onConfigureFallback={onConfigureFallback}
    />
  );
};

// ─── Adaptive Product Edit Modal ────────────────────────────────────────────
const ProductEditModal = ({ isOpen, toggle, product }) => {
  const { mutate: updateProduct, isLoading } = useUpdateProduct(product?._id);

  const isDataProduct = useMemo(() => {
    if (!product) return false;
    const typeCode = product.serviceId?.serviceTypeId?.code?.toLowerCase();
    const serviceCode = product.serviceId?.code?.toLowerCase();
    const name = product.name?.toLowerCase();
    return (
      typeCode === "data" ||
      serviceCode?.includes("data") ||
      name?.includes("data") ||
      !!product.attributes?.dataType ||
      !!product.attributes?.category ||
      !!product.category ||
      !!product.dataSizeDisplay
    );
  }, [product]);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    amount: "",
    providerAmount: "",
    description: "",
    dataSizeDisplay: "",
    dataType: "",
    category: "",
    validity: "",
    validityPeriod: "",
    isHot: false,
    isActive: true,
    allowBelowCost: false,
    isProviderAmountLocked: false,
    isFallbackAvailable: true,
  });

  // Sync state when product opens
  React.useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || "",
        code: product.code || "",
        amount: product.amount || "",
        providerAmount: product.providerAmount || "",
        description: product.description || "",
        dataSizeDisplay: product.dataSizeDisplay || "",
        dataType: product.attributes?.dataType || product.productType || "",
        category: product.category || product.attributes?.category || "",
        validity: product.validity || "",
        validityPeriod: product.attributes?.validityPeriod || "",
        isHot: !!product.isHot,
        isActive: product.isActive !== false,
        allowBelowCost: !!product.allowBelowCost,
        isProviderAmountLocked: !!product.isProviderAmountLocked,
        isFallbackAvailable: product.isFallbackAvailable !== false,
      });
    }
  }, [product]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      if (name === "isProviderAmountLocked" && !checked) {
        return {
          ...prev,
          isProviderAmountLocked: false,
          providerAmount: product?.providerAmount ?? "",
        };
      }
      return {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
    });
  };

  const sellingPrice = Number(formData.amount || 0);
  const providerCost =
    formData.providerAmount !== "" ? Number(formData.providerAmount) : 0;
  const isProviderCostInvalid =
    formData.isProviderAmountLocked &&
    (!Number.isFinite(providerCost) || providerCost <= 0);
  const minAllowedSellingPrice = providerCost > 0 ? Math.floor(providerCost * 0.97 * 100) / 100 : 0;
  const isBelowCost = providerCost > 0 && sellingPrice > 0 && sellingPrice < providerCost;
  const isBelowCostNotAllowed = isBelowCost && !formData.allowBelowCost;
  const isDiscountExceeded = providerCost > 0 && sellingPrice > 0 && sellingPrice < minAllowedSellingPrice;
  const diffFromCost = sellingPrice - providerCost;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!product) return;

    if (isProviderCostInvalid || isBelowCostNotAllowed || isDiscountExceeded) {
      return;
    }

    const payload = {
      name: formData.name,
      code: formData.code,
      amount: Number(formData.amount),
      description: formData.description,
      isHot: formData.isHot,
      isActive: formData.isActive,
      allowBelowCost: formData.allowBelowCost,
      isProviderAmountLocked: formData.isProviderAmountLocked,
      isFallbackAvailable: formData.isFallbackAvailable,
    };

    if (formData.isProviderAmountLocked) {
      payload.providerAmount = Number(formData.providerAmount);
    }

    if (isDataProduct) {
      payload.dataSizeDisplay = formData.dataSizeDisplay;
      payload.validity = formData.validity;
      if (formData.category) {
        payload.category = formData.category;
      }
      if (formData.dataType) {
        payload.productType = formData.dataType;
      }
      payload.attributes = {
        ...product.attributes,
        dataType: formData.dataType,
        category: formData.category,
        validityPeriod: formData.validityPeriod,
      };
    }

    updateProduct(payload, {
      onSuccess: () => {
        toggle();
      },
    });
  };

  if (!product) return null;

  return (
    <Modal isOpen={isOpen} toggle={toggle} size="lg" centered>
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          maxHeight: "90vh",
          margin: 0,
        }}
      >
        <div
          className="d-flex align-items-center justify-content-between border-bottom flex-shrink-0"
          style={{
            padding: "20px 28px",
            background: "#ffffff",
            borderTopLeftRadius: "12px",
            borderTopRightRadius: "12px",
          }}
        >
          <div>
            <h5 className="modal-title fw-bold text-dark mb-1" style={{ fontSize: "1.15rem", lineHeight: 1.3 }}>
              Edit Product
            </h5>
            <span className="text-muted small fw-medium">
              {product.name} ({product.serviceId?.name || "VAS Product"})
            </span>
          </div>
          <button
            type="button"
            className="btn-close"
            onClick={toggle}
            aria-label="Close"
            style={{ padding: "8px", cursor: "pointer" }}
          />
        </div>

        <ModalBody style={{ padding: "20px 28px 24px 28px", overflowY: "auto", flex: "1 1 auto" }}>
          <div className="row g-3">
            {/* Name */}
            <div className="col-md-6">
              <label className="form-label fw-bold small">Product Name *</label>
              <input
                type="text"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            {/* Code */}
            <div className="col-md-6">
              <label className="form-label fw-bold small">Product Code *</label>
              <input
                type="text"
                name="code"
                className="form-control"
                value={formData.code}
                onChange={handleChange}
                required
                disabled
              />
            </div>

            {/* Selling Amount */}
            <div className="col-md-6">
              <label className="form-label fw-bold small">Selling Amount (₦) *</label>
              <input
                type="number"
                name="amount"
                className={`form-control ${isBelowCostNotAllowed || isDiscountExceeded ? "is-invalid" : ""}`}
                value={formData.amount}
                onChange={handleChange}
                required
                min="0"
                step="any"
              />
              {isBelowCostNotAllowed && (
                <div className="invalid-feedback d-block">
                  Selling amount is below provider cost. Check &quot;Allow Selling Below Provider Cost&quot; below to enable this.
                </div>
              )}
              {isDiscountExceeded && (
                <div className="invalid-feedback d-block">
                  Selling amount cannot be more than 3% below provider cost (Min: ₦{minAllowedSellingPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                </div>
              )}
              {isBelowCost && formData.allowBelowCost && !isDiscountExceeded && (
                <div className="text-warning small mt-1">
                  Discount: ₦{Math.abs(diffFromCost).toLocaleString()} ({providerCost > 0 ? ((Math.abs(diffFromCost) / providerCost) * 100).toFixed(1) : 0}% off cost)
                </div>
              )}
              {diffFromCost > 0 && (
                <div className="text-success small mt-1">
                  Margin: +₦{diffFromCost.toLocaleString()} (+{providerCost > 0 ? ((diffFromCost / providerCost) * 100).toFixed(1) : 0}%)
                </div>
              )}
            </div>

            {/* Provider Amount */}
            <div className="col-md-6">
              <label className="form-label fw-bold small">
                Provider Amount / Cost (₦) *
                {formData.isProviderAmountLocked && (
                  <span
                    className="badge ms-2"
                    style={{
                      background: "#e0f2fe",
                      color: "#0369a1",
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "2px 6px",
                      borderRadius: 4,
                    }}
                  >
                    🔒 Locked
                  </span>
                )}
              </label>
              <input
                type="number"
                name="providerAmount"
                className={`form-control ${isProviderCostInvalid ? "is-invalid" : ""}`}
                value={formData.providerAmount}
                onChange={handleChange}
                required={formData.isProviderAmountLocked}
                min="0.01"
                step="any"
                disabled={!formData.isProviderAmountLocked}
              />
              {isProviderCostInvalid && (
                <div className="invalid-feedback d-block">
                  Provider cost must be greater than 0.
                </div>
              )}
              {formData.isProviderAmountLocked ? (
                <span className="text-info small d-block mt-1">
                  Manual override active — sync will not overwrite this cost.
                  {product.providerCatalogAmount !== undefined && (
                    <span className="text-muted ms-1">
                      (Catalog estimate: ₦{Number(product.providerCatalogAmount).toLocaleString()})
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-muted small d-block mt-1">
                  Synchronized from provider catalog (enable Override &amp; Lock below to edit)
                </span>
              )}
            </div>

            {/* Data-Specific Fields */}
            {isDataProduct && (
              <>
                <div className="col-md-4">
                  <label className="form-label fw-bold small">Data Size (e.g. 1GB, 2.5GB)</label>
                  <input
                    type="text"
                    name="dataSizeDisplay"
                    className="form-control"
                    placeholder="e.g. 1GB"
                    value={formData.dataSizeDisplay}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold small">Data Type</label>
                  <select
                    name="dataType"
                    className="form-select"
                    value={formData.dataType}
                    onChange={handleChange}
                  >
                    <option value="">Select Data Type</option>
                    {formData.dataType && !DATA_TYPES.includes(formData.dataType) && (
                      <option value={formData.dataType}>{formData.dataType}</option>
                    )}
                    {DATA_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-bold small">Category</label>
                  <select
                    name="category"
                    className="form-select text-capitalize"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="">Select Category</option>
                    {formData.category && !DATA_CATEGORIES.includes(formData.category.toLowerCase()) && (
                      <option value={formData.category}>{formData.category}</option>
                    )}
                    {DATA_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Validity (Days)</label>
                  <input
                    type="text"
                    name="validity"
                    className="form-control"
                    placeholder="e.g. 30"
                    value={formData.validity}
                    onChange={handleChange}
                    min="1"
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold small">Validity Period</label>
                  <select
                    name="validityPeriod"
                    className="form-select"
                    value={formData.validityPeriod}
                    onChange={handleChange}
                  >
                    <option value="">Select Period</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </>
            )}

            {/* Description */}
            <div className="col-12 mt-4">
              <label className="form-label fw-bold small">Description</label>
              <textarea
                name="description"
                className="form-control"
                rows="2"
                value={formData.description}
                onChange={handleChange}
                placeholder="Product description (optional)"
              />
            </div>

            {/* Switches: Hot & Active */}
            <div className="col-md-6">
              <div className="custom-control custom-switch mt-2">
                <input
                  type="checkbox"
                  className="custom-control-input"
                  id="edit-is-hot"
                  name="isHot"
                  checked={formData.isHot}
                  onChange={handleChange}
                />
                <label className="custom-control-label fw-bold text-dark" htmlFor="edit-is-hot" style={{ cursor: "pointer" }}>
                  🔥 Mark as Hot Product
                </label>
              </div>
            </div>

            <div className="col-md-6">
              <div className="custom-control custom-switch mt-2">
                <input
                  type="checkbox"
                  className="custom-control-input"
                  id="edit-is-active"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                />
                <label className="custom-control-label fw-bold text-dark" htmlFor="edit-is-active" style={{ cursor: "pointer" }}>
                  Product Active Status (Storefront)
                </label>
              </div>
            </div>

            {/* Fallback Availability Switch Card */}
            <div className="col-12">
              <div
                className="rounded border d-flex align-items-center justify-content-between p-3 mt-2"
                style={{
                  background: formData.isFallbackAvailable ? "#f0fdf4" : "#fef2f2",
                  borderColor: formData.isFallbackAvailable ? "#bbf7d0" : "#fecaca",
                }}
              >
                <div className="pe-3" style={{ flex: 1 }}>
                  <label
                    className="fw-bold text-dark d-block mb-1"
                    htmlFor="edit-is-fallback-available"
                    style={{ fontSize: "0.875rem", cursor: "pointer" }}
                  >
                    🔄 Eligible as Fallback for Other Products
                  </label>
                  <div className="text-muted small">
                    When enabled, other products can use this product as an automatic backup fallback. When disabled, other products will skip this product in their fallback chains.
                  </div>
                </div>
                <div className="custom-control custom-switch flex-shrink-0" style={{ margin: 0, paddingLeft: "2.75rem" }}>
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="edit-is-fallback-available"
                    name="isFallbackAvailable"
                    checked={formData.isFallbackAvailable}
                    onChange={handleChange}
                  />
                  <label
                    className="custom-control-label"
                    htmlFor="edit-is-fallback-available"
                    style={{ cursor: "pointer" }}
                  />
                </div>
              </div>
            </div>

            {/* Override & Lock Provider Cost Switch */}
            <div className="col-12">
              <div
                className="rounded border d-flex align-items-center justify-content-between p-3 mt-1"
                style={{
                  background: formData.isProviderAmountLocked ? "#f0f9ff" : "#f8fafc",
                  borderColor: formData.isProviderAmountLocked ? "#bae6fd" : "#e2e8f0",
                }}
              >
                <div className="pe-3" style={{ flex: 1 }}>
                  <label
                    className="fw-bold text-dark d-block mb-1"
                    htmlFor="edit-lock-provider-amount"
                    style={{ fontSize: "0.875rem", cursor: "pointer" }}
                  >
                    🔒 Override &amp; Lock Provider Cost
                  </label>
                  <div className="text-muted small">
                    Enable for data automation providers (e.g. QuicklySIM, SMEData) where the catalog price is only an estimate. Prevents sync and live cost guards from overwriting your manual unit cost.
                  </div>
                </div>
                <div className="custom-control custom-switch flex-shrink-0" style={{ margin: 0, paddingLeft: "2.75rem" }}>
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="edit-lock-provider-amount"
                    name="isProviderAmountLocked"
                    checked={formData.isProviderAmountLocked}
                    onChange={handleChange}
                  />
                  <label
                    className="custom-control-label"
                    htmlFor="edit-lock-provider-amount"
                    style={{ cursor: "pointer" }}
                  />
                </div>
              </div>
            </div>

            {/* Allow Selling Below Cost Switch */}
            <div className="col-12">
              <div
                className="rounded border d-flex align-items-center justify-content-between p-3 mt-1"
                style={{
                  background: formData.allowBelowCost ? "#fffbeb" : "#f8fafc",
                  borderColor: formData.allowBelowCost ? "#fde68a" : "#e2e8f0",
                }}
              >
                <div className="pe-3" style={{ flex: 1 }}>
                  <label
                    className="fw-bold text-dark d-block mb-1"
                    htmlFor="edit-allow-below-cost"
                    style={{ fontSize: "0.875rem", cursor: "pointer" }}
                  >
                    Allow Selling Below Provider Cost (Max 3% Wholesale Discount)
                  </label>
                  <div className="text-muted small">
                    Enable only when the provider gives wholesale discount. Allows selling amount to drop down to -3% below cost.
                  </div>
                </div>
                <div className="custom-control custom-switch flex-shrink-0" style={{ margin: 0, paddingLeft: "2.75rem" }}>
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="edit-allow-below-cost"
                    name="allowBelowCost"
                    checked={formData.allowBelowCost}
                    onChange={handleChange}
                  />
                  <label
                    className="custom-control-label"
                    htmlFor="edit-allow-below-cost"
                    style={{ cursor: "pointer" }}
                  />
                </div>
              </div>
            </div>
          </div>
        </ModalBody>

        <div
          className="d-flex align-items-center justify-content-end gap-2 border-top flex-shrink-0"
          style={{
            padding: "16px 28px",
            background: "#f8fafc",
            borderBottomLeftRadius: "12px",
            borderBottomRightRadius: "12px",
          }}
        >
          <button
            type="button"
            className="btn btn-outline-secondary"
            style={{ borderRadius: "8px", padding: "8px 20px", fontWeight: 600, fontSize: "0.875rem" }}
            onClick={toggle}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ borderRadius: "8px", padding: "8px 20px", fontWeight: 600, fontSize: "0.875rem" }}
            disabled={
              isLoading ||
              isProviderCostInvalid ||
              isBelowCostNotAllowed ||
              isDiscountExceeded
            }
          >
            {isLoading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const ProductList = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 100);

  // ── Filter state ──
  const [filters, setFilters] = useState({
    search: "",
    providerId: [],
    serviceTypeId: "",
    serviceId: "",
    dataType: "",
    category: "",
    validity: "",
    dataSize: "",
    isHot: "all",
    status: "all",
    allowBelowCost: "all",
    isProviderAmountLocked: "all",
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const [pendingSearch, setPendingSearch] = useState("");

  // ── Selection & Modals ──
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailProduct, setDetailProduct] = useState(null);
  const [editProduct, setEditProduct] = useState(null);
  const [fallbackProduct, setFallbackProduct] = useState(null);

  // ── Bulk mutations ──
  const { mutate: bulkToggleStatus, isLoading: isBulkingStatus } = useBulkToggleProductStatus();
  const { mutate: bulkToggleHot, isLoading: isBulkingHot } = useBulkToggleProductHot();

  // ── Data fetching ──
  const { isLoading, data } = useGetAllProducts(page, limit, {
    search: filters.search,
    providerId: Array.isArray(filters.providerId) ? (filters.providerId.length > 0 ? filters.providerId.join(",") : "") : filters.providerId,
    serviceTypeId: filters.serviceTypeId,
    serviceId: filters.serviceId,
    dataType: filters.dataType,
    category: filters.category,
    validity: filters.validity,
    dataSize: filters.dataSize,
    isHot: filters.isHot,
    status: filters.status,
    allowBelowCost: filters.allowBelowCost,
    isProviderAmountLocked: filters.isProviderAmountLocked,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  });

  const { data: providersData } = useGetProviders(1, 200);
  const { data: serviceTypesData } = useGetServiceTypes();
  const { data: servicesData } = useGetServices();
  const { data: filterOptionsData } = useGetProductFilterOptions();

  const availableDataTypes = useMemo(() => {
    const apiTypes = filterOptionsData?.data?.dataTypes || [];
    return Array.from(new Set([...DATA_TYPES, ...apiTypes]));
  }, [filterOptionsData]);

  const availableCategories = useMemo(() => {
    const apiCats = filterOptionsData?.data?.categories || [];
    return Array.from(new Set([...DATA_CATEGORIES, ...apiCats]));
  }, [filterOptionsData]);

  const products = data?.data?.products ?? [];
  const pagination = data?.data?.pagination ?? {};
  const stats = data?.data?.stats;

  // ── Dropdown options ──
  const providerOptions = useMemo(() => {
    const all = providersData?.data ?? [];
    const syncProviders = all.filter((p) => p.hasSync === true);
    const list = syncProviders.length > 0 ? syncProviders : all;
    return list.map((p) => ({ label: p.name, value: p._id }));
  }, [providersData]);
  const serviceTypeOptions = useMemo(
    () => serviceTypesData?.data?.map((st) => ({ label: st.name, value: st._id, code: st.code })) ?? [],
    [serviceTypesData]
  );
  const serviceOptions = useMemo(() => {
    const all = servicesData?.data ?? [];
    if (!filters.serviceTypeId) return all.map((s) => ({ label: s.name, value: s._id }));
    return all
      .filter((s) => s.serviceTypeId === filters.serviceTypeId || s.serviceTypeId?._id === filters.serviceTypeId)
      .map((s) => ({ label: s.name, value: s._id }));
  }, [servicesData, filters.serviceTypeId]);

  const selectedProviderIds = useMemo(() => {
    if (!filters.providerId) return [];
    if (Array.isArray(filters.providerId)) return filters.providerId;
    return String(filters.providerId).split(",").filter(Boolean);
  }, [filters.providerId]);

  const toggleProvider = (id) => {
    setFilters((prev) => {
      const current = Array.isArray(prev.providerId)
        ? prev.providerId
        : (prev.providerId ? String(prev.providerId).split(",").filter(Boolean) : []);
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return { ...prev, providerId: next };
    });
    setSelectedIds([]);
    setSearchParams((sp) => { sp.set("page", 1); return sp; });
  };

  // ── Filter helpers ──
  const setFilter = (key, val) => {
    setFilters((f) => {
      const next = { ...f, [key]: val };
      if (key === "serviceTypeId") {
        next.serviceId = "";
        const selectedType = serviceTypeOptions.find((st) => st.value === val);
        const isData = selectedType && (selectedType.code === "data" || selectedType.label?.toLowerCase() === "data");
        if (isData) {
          next.sortBy = "dataSize";
          next.sortOrder = "asc";
        }
      } else if (key === "serviceId") {
        const selectedService = servicesData?.data?.find((s) => s._id === val);
        const serviceTypeCode = selectedService?.serviceTypeId?.code || selectedService?.serviceType?.code;
        const serviceName = selectedService?.name || "";
        if (serviceTypeCode === "data" || serviceName.toLowerCase().includes("data")) {
          next.sortBy = "dataSize";
          next.sortOrder = "asc";
        }
      }
      return next;
    });
    setSelectedIds([]);
    setSearchParams((sp) => { sp.set("page", 1); return sp; });
  };

  const handleSort = (sortBy, sortOrder) => {
    setFilters((prev) => {
      let nextOrder = sortOrder;
      if (!nextOrder) {
        if (prev.sortBy === sortBy) {
          nextOrder = prev.sortOrder === "asc" ? "desc" : "asc";
        } else {
          nextOrder = (sortBy === "dataSize" || sortBy === "name" || sortBy === "validity" || sortBy === "amount" || sortBy === "providerAmount") ? "asc" : "desc";
        }
      }
      return {
        ...prev,
        sortBy,
        sortOrder: nextOrder,
      };
    });
    setSelectedIds([]);
    setSearchParams((sp) => {
      sp.set("page", 1);
      return sp;
    });
  };

  const currentSortOption = useMemo(() => {
    return (
      SORT_OPTIONS.find(
        (opt) => opt.value === filters.sortBy && opt.order === filters.sortOrder
      ) ||
      SORT_OPTIONS.find((opt) => opt.value === filters.sortBy) ||
      SORT_OPTIONS[0]
    );
  }, [filters.sortBy, filters.sortOrder]);

  const clearFilter = (key) => {
    if (key === "sortBy") {
      handleSort("createdAt", "desc");
      return;
    }
    if (key === "providerId") {
      setFilter("providerId", []);
      return;
    }
    setFilter(
      key,
      key === "isHot" ||
        key === "status" ||
        key === "allowBelowCost" ||
        key === "isProviderAmountLocked"
        ? "all"
        : ""
    );
  };

  const activeFilters = Object.entries(filters).filter(([k, v]) => {
    if (k === "sortBy" && v === "createdAt" && filters.sortOrder === "desc") return false;
    if (k === "sortOrder") return false;
    if (k === "providerId" && Array.isArray(v) && v.length === 0) return false;
    return v && v !== "all" && v !== "";
  });

  const handleSearch = () => setFilter("search", pendingSearch);

  // Filtered products from server
  const filteredProducts = products;

  // ── Selection Handlers ──
  const isAllSelected = products.length > 0 && products.every((p) => selectedIds.includes(p._id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allCurrentIds = products.map((p) => p._id);
      setSelectedIds((prev) => [...new Set([...prev, ...allCurrentIds])]);
    } else {
      const currentIdsSet = new Set(products.map((p) => p._id));
      setSelectedIds((prev) => prev.filter((id) => !currentIdsSet.has(id)));
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // ── Bulk Actions ──
  const handleBulkStatus = (isActive) => {
    if (!selectedIds.length) return;
    bulkToggleStatus(
      { productIds: selectedIds, isActive },
      { onSuccess: () => setSelectedIds([]) }
    );
  };

  const handleBulkHot = (isHot) => {
    if (!selectedIds.length) return;
    bulkToggleHot(
      { productIds: selectedIds, isHot },
      { onSuccess: () => setSelectedIds([]) }
    );
  };

  // ── Stats ──
  const totalCount = stats?.total ?? pagination.total ?? products.length;
  const activeCount = stats?.active;
  const inactiveCount = stats?.inactive;
  const hotCount = stats?.hot;

  return (
    <React.Fragment>
      <Head title="Products Management" />
      <Content className="px-4 px-xl-5 py-4">
        <div className="container-fluid px-0">
          <BlockHead size="sm" className="mb-4">
            <BlockBetween>
              <BlockHeadContent>
                <BlockTitle page>Products Management</BlockTitle>
                <p className="text-muted small mt-1">
                  Manage all VAS products — toggle hot status, activate/deactivate, and filter by any dimension.
                </p>
              </BlockHeadContent>
            </BlockBetween>
          </BlockHead>

          {/* ── Stat Cards (Enhanced padding, larger icons, bigger gaps) ── */}
          <Block>
            <div className="row g-4 mb-4">
              <StatCard
                label="Total Products"
                value={totalCount}
                color="linear-gradient(135deg,#e0e7ff,#c7d2fe)"
                icon="📦"
              />
              <StatCard
                label="Active Products"
                value={activeCount}
                color="linear-gradient(135deg,#d1fae5,#a7f3d0)"
                icon="✅"
              />
              <StatCard
                label="Inactive Products"
                value={inactiveCount}
                color="linear-gradient(135deg,#fee2e2,#fecaca)"
                icon="⛔"
              />
              <StatCard
                label="Hot Products 🔥"
                value={hotCount}
                color="linear-gradient(135deg,#fff7ed,#fed7aa)"
                icon="🔥"
              />
            </div>

            {/* ── Filter Panel Card (Flexible Height & Spacing) ── */}
            <Card
              className="filter-panel-card mb-4"
              style={{
                borderRadius: 16,
                border: "none",
                boxShadow: "0 2px 14px rgba(0,0,0,0.05)",
                position: "relative",
                zIndex: 30,
                overflow: "visible",
                height: "auto",
                minHeight: "auto",
              }}
            >
              <div className="card-body" style={{ overflow: "visible", height: "auto", minHeight: "auto" }}>
                {/* Top Row: Search, Sort & Quick Selects */}
                <div className="row g-3 align-items-center mb-3">
                  <div className="col-12 col-md-5 col-lg-4">
                    <div className="input-group">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Search by name, code, description…"
                        value={pendingSearch}
                        onChange={(e) => setPendingSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        id="products-search"
                        style={{ fontSize: 13, height: 44, paddingLeft: 16 }}
                      />
                      <button className="btn btn-primary px-3" onClick={handleSearch} id="products-search-btn">
                        <Icon name="search" />
                      </button>
                    </div>
                  </div>

                  {/* Sort By Dropdown */}
                  <div className="col-12 col-sm-6 col-md-3 col-lg-3">
                    <UncontrolledDropdown className="w-100">
                      <DropdownToggle
                        tag="button"
                        className="btn btn-outline-light text-dark border w-100 d-flex align-items-center justify-content-between text-truncate"
                        id="sort-dropdown-toggle"
                        style={{ height: 44, fontSize: 13, borderRadius: 8, background: "#ffffff" }}
                      >
                        <div className="d-flex align-items-center text-truncate me-2">
                          <Icon name={currentSortOption.icon || "sort-v"} className="me-1 text-primary flex-shrink-0" />
                          <span className="text-truncate">
                            Sort: <strong>{currentSortOption.label}</strong>
                          </span>
                        </div>
                        <Icon name="chevron-down" className="flex-shrink-0 ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 320, overflowY: "auto", minWidth: 260, zIndex: 1060 }}>
                        <div className="px-3 py-1 text-muted small fw-bold text-uppercase" style={{ fontSize: 10, letterSpacing: 0.5 }}>
                          Sort Options
                        </div>
                        <DropdownItem divider className="my-1" />
                        {SORT_OPTIONS.map((opt) => (
                          <DropdownItem
                            key={`${opt.value}-${opt.order}`}
                            onClick={() => handleSort(opt.value, opt.order)}
                            className={filters.sortBy === opt.value && filters.sortOrder === opt.order ? "fw-bold text-primary bg-light" : ""}
                            style={{ fontSize: 13, padding: "8px 16px" }}
                          >
                            <Icon name={opt.icon || "sort-v"} className="me-2 text-secondary" />
                            {opt.label}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>
                  </div>

                  <div className="col-6 col-sm-3 col-md-2 col-lg-2">
                    <select
                      className="form-select"
                      value={filters.isHot}
                      onChange={(e) => setFilter("isHot", e.target.value)}
                      id="filter-hot"
                      style={{ fontSize: 13, height: 44 }}
                    >
                      <option value="all">🔥 All (Hot & Regular)</option>
                      <option value="true">🔥 Hot Products Only</option>
                      <option value="false">Regular Products Only</option>
                    </select>
                  </div>

                  <div className="col-6 col-sm-3 col-md-2 col-lg-3 d-flex align-items-center gap-2">
                    <select
                      className="form-select flex-grow-1"
                      value={filters.status}
                      onChange={(e) => setFilter("status", e.target.value)}
                      id="filter-status"
                      style={{ fontSize: 13, height: 44 }}
                    >
                      <option value="all">All Statuses</option>
                      <option value="true">Active Only</option>
                      <option value="false">Inactive Only</option>
                    </select>
                  </div>
                </div>

                {/* Second Row: Dimension Dropdown Chips (Flexible wrap container with clean separator) */}
                <div className="filter-chips-container mt-3 pt-3 border-top" style={{ height: "auto", minHeight: "auto" }}>
                    {/* Provider */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${selectedProviderIds.length > 0 ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-provider-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="rss" className="me-1" />
                        {selectedProviderIds.length === 0
                          ? "Provider"
                          : selectedProviderIds.length === 1
                            ? providerOptions.find((p) => p.value === selectedProviderIds[0])?.label ?? "1 Provider"
                            : `${selectedProviderIds.length} Providers`}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", minWidth: 220, zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("providerId", [])} className={selectedProviderIds.length === 0 ? "fw-bold" : ""}>
                          All Providers
                        </DropdownItem>
                        <DropdownItem divider />
                        {providerOptions.map((p) => {
                          const isSelected = selectedProviderIds.includes(p.value);
                          return (
                            <DropdownItem
                              key={p.value}
                              onClick={(e) => {
                                e.preventDefault();
                                toggleProvider(p.value);
                              }}
                              className={isSelected ? "fw-bold text-primary d-flex align-items-center justify-content-between" : "d-flex align-items-center justify-content-between"}
                            >
                              <span>{p.label}</span>
                              {isSelected && <Icon name="check" className="text-primary ms-2" />}
                            </DropdownItem>
                          );
                        })}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Service Type */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.serviceTypeId ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-service-type-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="shield-star-fill" className="me-1" />
                        {filters.serviceTypeId
                          ? serviceTypeOptions.find((st) => st.value === filters.serviceTypeId)?.label ?? "Service Type"
                          : "Service Type"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", minWidth: 200, zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("serviceTypeId", "")} className={!filters.serviceTypeId ? "fw-bold" : ""}>
                          All Service Types
                        </DropdownItem>
                        <DropdownItem divider />
                        {serviceTypeOptions.map((st) => (
                          <DropdownItem key={st.value} onClick={() => setFilter("serviceTypeId", st.value)} className={filters.serviceTypeId === st.value ? "fw-bold text-primary" : ""}>
                            {st.label}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Service */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.serviceId ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-service-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="network" className="me-1" />
                        {filters.serviceId
                          ? serviceOptions.find((s) => s.value === filters.serviceId)?.label ?? "Service"
                          : "Service"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", minWidth: 200, zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("serviceId", "")} className={!filters.serviceId ? "fw-bold" : ""}>
                          All Services
                        </DropdownItem>
                        <DropdownItem divider />
                        {serviceOptions.map((s) => (
                          <DropdownItem key={s.value} onClick={() => setFilter("serviceId", s.value)} className={filters.serviceId === s.value ? "fw-bold text-primary" : ""}>
                            {s.label}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Data Type */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.dataType ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-datatype-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="signal" className="me-1" />
                        {filters.dataType || "Data Type"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("dataType", "")} className={!filters.dataType ? "fw-bold" : ""}>
                          All Data Types
                        </DropdownItem>
                        <DropdownItem divider />
                        {availableDataTypes.map((dt) => (
                          <DropdownItem key={dt} onClick={() => setFilter("dataType", dt)} className={filters.dataType === dt ? "fw-bold text-primary" : ""}>
                            {dt}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Category */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.category ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-category-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="layers" className="me-1" />
                        {filters.category
                          ? filters.category.charAt(0).toUpperCase() + filters.category.slice(1)
                          : "Category"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("category", "")} className={!filters.category ? "fw-bold" : ""}>
                          All Categories
                        </DropdownItem>
                        <DropdownItem divider />
                        {availableCategories.map((cat) => (
                          <DropdownItem
                            key={cat}
                            onClick={() => setFilter("category", cat)}
                            className={filters.category === cat ? "fw-bold text-primary" : ""}
                          >
                            {cat.charAt(0).toUpperCase() + cat.slice(1)}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Validity */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.validity ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-validity-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="clock" className="me-1" />
                        {filters.validity
                          ? VALIDITY_OPTIONS.find((v) => v.value === filters.validity)?.label ?? filters.validity
                          : "Validity"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("validity", "")} className={!filters.validity ? "fw-bold" : ""}>
                          All Durations
                        </DropdownItem>
                        <DropdownItem divider />
                        {VALIDITY_OPTIONS.map((v) => (
                          <DropdownItem key={v.value} onClick={() => setFilter("validity", v.value)} className={filters.validity === v.value ? "fw-bold text-primary" : ""}>
                            {v.label}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Data Size */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${filters.dataSize ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-datasize-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="db" className="me-1" />
                        {filters.dataSize || "Data Size"}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ maxHeight: 260, overflowY: "auto", zIndex: 1060 }}>
                        <DropdownItem onClick={() => setFilter("dataSize", "")} className={!filters.dataSize ? "fw-bold" : ""}>
                          All Sizes
                        </DropdownItem>
                        <DropdownItem divider />
                        {SIZE_OPTIONS.map((s) => (
                          <DropdownItem key={s} onClick={() => setFilter("dataSize", s)} className={filters.dataSize === s ? "fw-bold text-primary" : ""}>
                            {s}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </UncontrolledDropdown>

                    {/* Pricing / Below Cost / Locked Cost */}
                    <UncontrolledDropdown>
                      <DropdownToggle
                        tag="button"
                        className={`btn btn-sm ${(filters.allowBelowCost && filters.allowBelowCost !== "all") || (filters.isProviderAmountLocked && filters.isProviderAmountLocked !== "all") ? "btn-primary" : "btn-outline-light text-dark border"}`}
                        id="filter-pricing-toggle"
                        style={{ padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 8 }}
                      >
                        <Icon name="tag" className="me-1" />
                        {(() => {
                          const hasBelow = filters.allowBelowCost && filters.allowBelowCost !== "all";
                          const hasLock = filters.isProviderAmountLocked && filters.isProviderAmountLocked !== "all";
                          if (hasBelow && hasLock) return "Pricing (2)";
                          if (hasLock) return filters.isProviderAmountLocked === "true" ? "Manual Cost" : "Synced Cost";
                          if (hasBelow) return filters.allowBelowCost === "true" ? "Below Cost Only" : "Standard Cost";
                          return "Pricing";
                        })()}
                        <Icon name="chevron-down" className="ms-1" />
                      </DropdownToggle>
                      <DropdownMenu container="body" style={{ minWidth: 190, zIndex: 1060 }}>
                        <DropdownItem
                          onClick={() => {
                            setFilter("allowBelowCost", "all");
                            setFilter("isProviderAmountLocked", "all");
                          }}
                          className={filters.allowBelowCost === "all" && filters.isProviderAmountLocked === "all" ? "fw-bold" : ""}
                        >
                          All Pricing
                        </DropdownItem>
                        <DropdownItem divider />
                        <DropdownItem onClick={() => setFilter("allowBelowCost", "true")} className={filters.allowBelowCost === "true" ? "fw-bold text-primary" : ""}>
                          🏷️ Below Cost Only
                        </DropdownItem>
                        <DropdownItem onClick={() => setFilter("allowBelowCost", "false")} className={filters.allowBelowCost === "false" ? "fw-bold text-primary" : ""}>
                          Standard Cost Only
                        </DropdownItem>
                        <DropdownItem divider />
                        <DropdownItem onClick={() => setFilter("isProviderAmountLocked", "true")} className={filters.isProviderAmountLocked === "true" ? "fw-bold text-primary" : ""}>
                          🔒 Manual Cost Only
                        </DropdownItem>
                        <DropdownItem onClick={() => setFilter("isProviderAmountLocked", "false")} className={filters.isProviderAmountLocked === "false" ? "fw-bold text-primary" : ""}>
                          Synced Cost Only
                        </DropdownItem>
                      </DropdownMenu>
                    </UncontrolledDropdown>
                </div>

                {/* Active Filter Pills – Clean Spacious Box without stray horizontal hairline */}
                {activeFilters.length > 0 && (
                  <div
                    className="mt-3 p-3 rounded-3"
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-2">
                      <span className="text-dark fw-bold small">
                        Active filters & sort ({activeFilters.length}):
                      </span>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        style={{ padding: "6px 14px", fontSize: 12, fontWeight: 600, borderRadius: 6, flexShrink: 0 }}
                        onClick={() => {
                          setFilters({ search: "", providerId: [], serviceTypeId: "", serviceId: "", dataType: "", category: "", validity: "", dataSize: "", isHot: "all", status: "all", allowBelowCost: "all", isProviderAmountLocked: "all", sortBy: "createdAt", sortOrder: "desc" });
                          setPendingSearch("");
                          setSearchParams((sp) => { sp.set("page", 1); return sp; });
                        }}
                      >
                        <Icon name="cross" className="me-1" />
                        Reset All Filters & Sort
                      </button>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {activeFilters.map(([key, val]) => {
                        let label = `${key}: ${val}`;
                        if (key === "sortBy") label = `Sort: ${currentSortOption.label}`;
                        if (key === "providerId") {
                          const ids = Array.isArray(val) ? val : String(val).split(",").filter(Boolean);
                          const names = ids.map((id) => providerOptions.find((p) => p.value === id)?.label ?? id).join(", ");
                          label = `Provider: ${names || "All"}`;
                        }
                        if (key === "serviceTypeId") label = `Type: ${serviceTypeOptions.find((st) => st.value === val)?.label ?? val}`;
                        if (key === "serviceId") label = `Service: ${serviceOptions.find((s) => s.value === val)?.label ?? val}`;
                        if (key === "dataType") label = `Data Type: ${val}`;
                        if (key === "category") label = `Category: ${val.charAt(0).toUpperCase() + val.slice(1)}`;
                        if (key === "dataSize") label = `Size: ${val}`;
                        if (key === "validity") label = `Validity: ${VALIDITY_OPTIONS.find((v) => v.value === val)?.label ?? val}`;
                        if (key === "isHot") label = val === "true" ? "🔥 Hot Only" : "Regular Only";
                        if (key === "status") label = val === "true" ? "✅ Active" : "⛔ Inactive";
                        if (key === "allowBelowCost") label = val === "true" ? "🏷️ Below Cost Only" : "Standard Cost Only";
                        if (key === "isProviderAmountLocked") label = val === "true" ? "🔒 Manual Cost Only" : "Synced Cost Only";
                        if (key === "search") label = `Search: "${val}"`;
                        return <FilterPill key={key} label={label} onClear={() => clearFilter(key)} />;
                      })}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* ── Bulk Actions Floating Toolbar (Generous padding, bold badge, distinct action groups) ── */}
            {selectedIds.length > 0 && (
              <div
                className="p-4 mb-4 rounded-3 d-flex flex-wrap align-items-center justify-content-between gap-3 shadow-lg"
                style={{
                  background: "#0f172a",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: 16,
                  boxShadow: "0 12px 36px rgba(15, 23, 42, 0.45)",
                  minHeight: 72,
                }}
              >
                {/* Left: Bold Enclosed Counter Badge */}
                <div className="d-flex align-items-center gap-3">
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                      color: "#ffffff",
                      fontWeight: 900,
                      fontSize: 18,
                      minWidth: 46,
                      height: 46,
                      borderRadius: "50%",
                      boxShadow: "0 0 20px rgba(59, 130, 246, 0.75)",
                    }}
                  >
                    {selectedIds.length}
                  </span>
                  <span style={{ color: "#f8fafc", fontWeight: 800, fontSize: 16, letterSpacing: "-0.2px" }}>
                    {selectedIds.length === 1 ? "Product Selected" : "Products Selected"}
                  </span>
                </div>

                {/* Right: Grouped Action Buttons with 14px gaps and dividers */}
                <div className="d-flex flex-wrap align-items-center" style={{ gap: 16 }}>
                  {/* Group 1: Hot Actions */}
                  <div className="d-flex align-items-center" style={{ gap: 12 }}>
                    <button
                      type="button"
                      className="btn d-inline-flex align-items-center justify-content-center gap-1"
                      style={{
                        background: "linear-gradient(135deg, #f97316, #ea580c)",
                        color: "#ffffff",
                        border: "none",
                        fontWeight: 600,
                        padding: "9px 20px",
                        borderRadius: 9,
                        fontSize: 13,
                        boxShadow: "0 2px 10px rgba(249, 115, 22, 0.45)",
                        lineHeight: 1.4,
                      }}
                      onClick={() => handleBulkHot(true)}
                      disabled={isBulkingHot}
                    >
                      🔥 Mark as Hot
                    </button>

                    <button
                      type="button"
                      className="btn d-inline-flex align-items-center justify-content-center gap-1"
                      style={{
                        background: "transparent",
                        color: "#ffffff",
                        border: "1.5px solid #ffffff",
                        fontWeight: 600,
                        padding: "9px 20px",
                        borderRadius: 9,
                        fontSize: 13,
                        lineHeight: 1.4,
                      }}
                      onClick={() => handleBulkHot(false)}
                      disabled={isBulkingHot}
                    >
                      Remove from Hot
                    </button>
                  </div>

                  {/* Vertical Divider */}
                  <div
                    className="d-none d-lg-block"
                    style={{
                      width: 1.5,
                      height: 34,
                      background: "rgba(255, 255, 255, 0.25)",
                      margin: "0 4px",
                    }}
                  />

                  {/* Group 2: Status Actions */}
                  <div className="d-flex align-items-center" style={{ gap: 12 }}>
                    <button
                      type="button"
                      className="btn d-inline-flex align-items-center justify-content-center gap-1"
                      style={{
                        background: "linear-gradient(135deg, #10b981, #059669)",
                        color: "#ffffff",
                        border: "none",
                        fontWeight: 600,
                        padding: "9px 20px",
                        borderRadius: 9,
                        fontSize: 13,
                        boxShadow: "0 2px 10px rgba(16, 185, 129, 0.45)",
                        lineHeight: 1.4,
                      }}
                      onClick={() => handleBulkStatus(true)}
                      disabled={isBulkingStatus}
                    >
                      ✅ Activate
                    </button>

                    <button
                      type="button"
                      className="btn d-inline-flex align-items-center justify-content-center gap-1"
                      style={{
                        background: "linear-gradient(135deg, #ef4444, #dc2626)",
                        color: "#ffffff",
                        border: "none",
                        fontWeight: 600,
                        padding: "9px 20px",
                        borderRadius: 9,
                        fontSize: 13,
                        boxShadow: "0 2px 10px rgba(239, 68, 68, 0.45)",
                        lineHeight: 1.4,
                      }}
                      onClick={() => handleBulkStatus(false)}
                      disabled={isBulkingStatus}
                    >
                      ⛔ Deactivate
                    </button>
                  </div>

                  {/* Vertical Divider */}
                  <div
                    className="d-none d-lg-block"
                    style={{
                      width: 1.5,
                      height: 34,
                      background: "rgba(255, 255, 255, 0.25)",
                      margin: "0 4px",
                    }}
                  />

                  {/* Group 3: Deselect All (Prominent secondary button with X icon) */}
                  <button
                    type="button"
                    className="btn d-inline-flex align-items-center justify-content-center gap-2"
                    style={{
                      background: "rgba(255, 255, 255, 0.1)",
                      color: "#ffffff",
                      border: "1.5px solid rgba(255, 255, 255, 0.35)",
                      fontWeight: 600,
                      padding: "9px 20px",
                      borderRadius: 9,
                      fontSize: 13,
                      lineHeight: 1.4,
                    }}
                    onClick={() => setSelectedIds([])}
                  >
                    <span style={{ fontWeight: 800, fontSize: 14 }}>✕</span> Deselect All
                  </button>
                </div>
              </div>
            )}

            {/* ── Products Table ── */}
            <Card
              className="products-table-card mb-4"
              style={{
                borderRadius: 16,
                border: "none",
                boxShadow: "0 2px 14px rgba(0,0,0,0.05)",
                position: "relative",
                zIndex: 10,
              }}
            >
              <div className="card-inner border-bottom d-flex align-items-center justify-content-between py-4 px-4 px-xl-5">
                <h6 className="title mb-0 fs-5 fw-bold">
                  All Products
                  {totalCount > 0 && (
                    <Badge color="light" className="ms-2 text-primary fw-bold" style={{ fontSize: 12 }}>
                      {totalCount.toLocaleString()}
                    </Badge>
                  )}
                </h6>
              </div>

              <div className="card-inner p-0">
                {isLoading ? (
                  <LoadingSpinner />
                ) : filteredProducts.length > 0 ? (
                  <>
                    <div className="nk-tb-scroll-wrap">
                    <DataTableBody className="is-compact">
                      <DataTableHead className="tb-tnx-head bg-white fw-bold text-secondary">
                        {/* Checkbox column with generous left edge padding */}
                        <DataTableRow style={{ width: 60 }}>
                          <div className="custom-control custom-control-sm custom-checkbox ps-2">
                            <input
                              type="checkbox"
                              className="custom-control-input"
                              id="select-all-products"
                              checked={isAllSelected}
                              onChange={handleSelectAll}
                            />
                            <label className="custom-control-label" htmlFor="select-all-products" />
                          </div>
                        </DataTableRow>

                        <DataTableRow>
                          <div
                            className="d-flex align-items-center gap-1 user-select-none"
                            onClick={() => handleSort("name")}
                            title="Sort by Name (Click to toggle A-Z / Z-A)"
                            style={{ cursor: "pointer" }}
                          >
                            <span className={filters.sortBy === "name" ? "text-primary fw-bold" : ""}>Product</span>
                            <Icon
                              name={filters.sortBy === "name" ? (filters.sortOrder === "asc" ? "arrow-up" : "arrow-down") : "sort-v"}
                              className={filters.sortBy === "name" ? "text-primary" : "text-muted opacity-50"}
                              style={{ fontSize: 11 }}
                            />
                          </div>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <span>Service / Type</span>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <span>Provider</span>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <div
                            className="d-flex align-items-center gap-1 user-select-none"
                            onClick={() => handleSort("dataSize")}
                            title="Sort by Data Size (Click to toggle Smallest / Largest)"
                            style={{ cursor: "pointer" }}
                          >
                            <span className={filters.sortBy === "dataSize" ? "text-primary fw-bold" : ""}>Size / Validity</span>
                            <Icon
                              name={filters.sortBy === "dataSize" ? (filters.sortOrder === "asc" ? "arrow-up" : "arrow-down") : "sort-v"}
                              className={filters.sortBy === "dataSize" ? "text-primary" : "text-muted opacity-50"}
                              style={{ fontSize: 11 }}
                            />
                          </div>
                        </DataTableRow>
                        <DataTableRow size="sm">
                          <div
                            className="d-flex align-items-center gap-1 user-select-none"
                            onClick={() => handleSort("amount")}
                            title="Sort by Price (Click to toggle Lowest / Highest)"
                            style={{ cursor: "pointer" }}
                          >
                            <span className={filters.sortBy === "amount" ? "text-primary fw-bold" : ""}>Amount</span>
                            <Icon
                              name={filters.sortBy === "amount" ? (filters.sortOrder === "asc" ? "arrow-up" : "arrow-down") : "sort-v"}
                              className={filters.sortBy === "amount" ? "text-primary" : "text-muted opacity-50"}
                              style={{ fontSize: 11 }}
                            />
                          </div>
                        </DataTableRow>
                        <DataTableRow className="text-center" style={{ width: 100 }}>
                          <div
                            className="d-flex align-items-center justify-content-center gap-1 user-select-none"
                            onClick={() => handleSort("isHot", filters.sortBy === "isHot" && filters.sortOrder === "desc" ? "asc" : "desc")}
                            title="Sort by Hot Products"
                            style={{ cursor: "pointer" }}
                          >
                            <span className={filters.sortBy === "isHot" ? "text-warning fw-bold" : ""}>🔥 Hot</span>
                            <Icon
                              name={filters.sortBy === "isHot" ? (filters.sortOrder === "desc" ? "arrow-down" : "arrow-up") : "sort-v"}
                              className={filters.sortBy === "isHot" ? "text-warning" : "text-muted opacity-50"}
                              style={{ fontSize: 11 }}
                            />
                          </div>
                        </DataTableRow>
                        <DataTableRow style={{ width: 110 }}>
                          <div
                            className="d-flex align-items-center gap-1 user-select-none"
                            onClick={() => handleSort("status", filters.sortBy === "status" && filters.sortOrder === "desc" ? "asc" : "desc")}
                            title="Sort by Status"
                            style={{ cursor: "pointer" }}
                          >
                            <span className={filters.sortBy === "status" ? "text-primary fw-bold" : ""}>Status</span>
                            <Icon
                              name={filters.sortBy === "status" ? (filters.sortOrder === "desc" ? "arrow-down" : "arrow-up") : "sort-v"}
                              className={filters.sortBy === "status" ? "text-primary" : "text-muted opacity-50"}
                              style={{ fontSize: 11 }}
                            />
                          </div>
                        </DataTableRow>
                        <DataTableRow className="text-center" style={{ minWidth: 105 }}>
                          <span>Fallbacks</span>
                        </DataTableRow>
                        <DataTableRow className="nk-tb-col-tools">
                          <span></span>
                        </DataTableRow>
                      </DataTableHead>

                      {filteredProducts.map((item) => {
                        const service = item.serviceId;
                        const serviceType = service?.serviceTypeId;
                        const provider = item.providerId;
                        const margin = (item.amount || 0) - (item.providerAmount || 0);
                        const isSelected = selectedIds.includes(item._id);

                        return (
                          <DataTableItem
                            key={item._id}
                            className={`text-secondary ${isSelected ? "product-row-selected" : ""}`}
                          >
                            {/* Checkbox */}
                            <DataTableRow style={{ width: 60 }}>
                              <div className="custom-control custom-control-sm custom-checkbox ps-2">
                                <input
                                  type="checkbox"
                                  className="custom-control-input"
                                  id={`select-prod-${item._id}`}
                                  checked={isSelected}
                                  onChange={() => handleSelectOne(item._id)}
                                />
                                <label className="custom-control-label" htmlFor={`select-prod-${item._id}`} />
                              </div>
                            </DataTableRow>

                            {/* Product info */}
                            <DataTableRow>
                              <div className="d-flex align-items-center gap-2">
                                <img
                                  src={item.logo || service?.logo || NoIcon}
                                  alt={item.name}
                                  style={{ width: 36, height: 36, borderRadius: 8, objectFit: "contain", flexShrink: 0 }}
                                />
                                <div>
                                  <div
                                    className="fw-medium text-dark"
                                    style={{ fontSize: 13, lineHeight: 1.3, cursor: "pointer" }}
                                    onClick={() => setDetailProduct(item)}
                                  >
                                    {item.name}
                                  </div>
                                  <div className="text-muted" style={{ fontSize: 11 }}>
                                    {item.code}
                                  </div>
                                </div>
                              </div>
                            </DataTableRow>

                            {/* Service / Type */}
                            <DataTableRow size="sm">
                              {(() => {
                                const serviceName = service?.name;
                                const typeName = serviceType?.name;
                                const rawDataType = item.attributes?.dataType || item.productType;
                                // Deduplicate: don't show rawDataType if it matches serviceType or service name
                                const showDataType =
                                  rawDataType &&
                                  (!typeName || rawDataType.trim().toLowerCase() !== typeName.trim().toLowerCase()) &&
                                  (!serviceName || rawDataType.trim().toLowerCase() !== serviceName.trim().toLowerCase());
                                const categoryName = item.category || item.attributes?.category;
                                const showCategory =
                                  categoryName &&
                                  (!typeName || categoryName.trim().toLowerCase() !== typeName.trim().toLowerCase()) &&
                                  (!serviceName || categoryName.trim().toLowerCase() !== serviceName.trim().toLowerCase()) &&
                                  (!rawDataType || categoryName.trim().toLowerCase() !== rawDataType.trim().toLowerCase());

                                return (
                                  <div className="prod-service-type-cell" style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start", minWidth: 140 }}>
                                    {serviceName && (
                                      <div className="badge-row" style={{ display: "flex", flexWrap: "wrap", gap: "4px 6px", alignItems: "center" }}>
                                        <span
                                          className="badge text-secondary border bg-light"
                                          style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 6, lineHeight: 1.2, display: "inline-flex", alignItems: "center" }}
                                        >
                                          {serviceName}
                                        </span>
                                      </div>
                                    )}
                                    {(typeName || showDataType || showCategory) && (
                                      <div className="badge-row" style={{ display: "flex", flexWrap: "wrap", gap: "4px 6px", alignItems: "center" }}>
                                        {typeName && (
                                          <span
                                            className="badge"
                                            style={{
                                              background: "#ede9fe",
                                              color: "#7c3aed",
                                              fontSize: 10,
                                              fontWeight: 600,
                                              padding: "3px 8px",
                                              borderRadius: 6,
                                              lineHeight: 1.2,
                                              display: "inline-flex",
                                              alignItems: "center",
                                            }}
                                          >
                                            {typeName}
                                          </span>
                                        )}
                                        {showDataType && (
                                          <span
                                            className="badge"
                                            style={{
                                              background: "#ecfdf5",
                                              color: "#059669",
                                              fontSize: 10,
                                              fontWeight: 600,
                                              padding: "3px 8px",
                                              borderRadius: 6,
                                              lineHeight: 1.2,
                                              display: "inline-flex",
                                              alignItems: "center",
                                            }}
                                          >
                                            {rawDataType}
                                          </span>
                                        )}
                                        {showCategory && (
                                          <span
                                            className="badge"
                                            style={{
                                              background: "#fef3c7",
                                              color: "#b45309",
                                              fontSize: 10,
                                              fontWeight: 600,
                                              textTransform: "capitalize",
                                              padding: "3px 8px",
                                              borderRadius: 6,
                                              lineHeight: 1.2,
                                              display: "inline-flex",
                                              alignItems: "center",
                                            }}
                                          >
                                            {categoryName}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </DataTableRow>

                            {/* Provider */}
                            <DataTableRow size="sm">
                              {provider?.name ? (
                                <div className="d-flex align-items-center gap-1">
                                  <img
                                    src={provider?.logo || NoIcon}
                                    alt={provider.name}
                                    style={{ width: 24, height: 24, borderRadius: 4, objectFit: "contain" }}
                                  />
                                  <span style={{ fontSize: 12, fontWeight: 500 }}>{provider.name}</span>
                                </div>
                              ) : (
                                <span className="text-muted small">—</span>
                              )}
                            </DataTableRow>

                            {/* Size / Validity */}
                            <DataTableRow size="sm">
                              <div style={{ fontSize: 12 }}>
                                {item.dataSizeDisplay && (
                                  <div className="fw-medium text-dark">{item.dataSizeDisplay}</div>
                                )}
                                {(item.validity || item.attributes?.validityPeriod) && (
                                  <div className="text-muted small">
                                    {item.validity || item.attributes?.validityPeriod}
                                  </div>
                                )}
                              </div>
                            </DataTableRow>

                            {/* Amount */}
                            <DataTableRow size="sm">
                              <div>
                                <div className="fw-bold text-dark d-flex align-items-center gap-1" style={{ fontSize: 13 }}>
                                  <span>{formatter("NGN").format(item.amount)}</span>
                                  {item.isProviderAmountLocked && (
                                    <span
                                      title={`Manual cost locked (₦${Number(item.providerAmount || 0).toLocaleString()}${item.providerCatalogAmount !== undefined ? `, catalog: ₦${Number(item.providerCatalogAmount).toLocaleString()}` : ""})`}
                                      style={{
                                        background: "#e0f2fe",
                                        color: "#0369a1",
                                        fontSize: 9,
                                        fontWeight: 700,
                                        padding: "1px 5px",
                                        borderRadius: 4,
                                        lineHeight: 1.4,
                                      }}
                                    >
                                      🔒 Manual
                                    </span>
                                  )}
                                </div>
                                {margin > 0 && (
                                  <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 500 }}>
                                    +{formatter("NGN").format(margin)} margin
                                  </div>
                                )}
                                {margin < 0 && (
                                  <div style={{ fontSize: 11, color: "#d97706", fontWeight: 500 }}>
                                    {formatter("NGN").format(margin)} discount
                                  </div>
                                )}
                              </div>
                            </DataTableRow>

                            {/* Hot Toggle */}
                            <DataTableRow className="text-center">
                              <HotToggle productId={item._id} isHot={!!item.isHot} />
                            </DataTableRow>

                            {/* Status Toggle */}
                            <DataTableRow>
                              <StatusToggle productId={item._id} isActive={!!item.isActive} />
                            </DataTableRow>

                            {/* Fallback Action */}
                            <DataTableRow className="text-center" style={{ minWidth: 105 }}>
                              <button
                                type="button"
                                className={`pf-cfg-btn ${
                                  item.fallbackProducts && item.fallbackProducts.length > 0
                                    ? "pf-cfg-btn-active"
                                    : ""
                                }`}
                                onClick={() => setFallbackProduct(item)}
                                title="Configure Provider Fallback Chain"
                              >
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="pf-cfg-btn-icon"
                                >
                                  <polyline points="17 1 21 5 17 9" />
                                  <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                                  <polyline points="7 23 3 19 7 15" />
                                  <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                                </svg>
                                <span>
                                  {item.fallbackProducts && item.fallbackProducts.length > 0
                                    ? `${item.fallbackProducts.length} in Chain`
                                    : "Configure"}
                                </span>
                              </button>
                            </DataTableRow>

                            {/* Actions */}
                            <DataTableRow className="nk-tb-col-tools">
                              <ul className="nk-tb-actions gx-1 my-n1">
                                <li>
                                  <UncontrolledDropdown>
                                    <DropdownToggle
                                      tag="a"
                                      className="btn btn-trigger dropdown-toggle btn-icon me-n1"
                                    >
                                      <Icon name="more-h" />
                                    </DropdownToggle>
                                    <DropdownMenu end style={{ zIndex: 1060 }}>
                                      <ul className="link-list-opt no-bdr">
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#details"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setDetailProduct(item);
                                            }}
                                          >
                                            <Icon name="eye" />
                                            <span>View Details</span>
                                          </DropdownItem>
                                        </li>
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#edit"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setEditProduct(item);
                                            }}
                                          >
                                            <Icon name="edit" />
                                            <span>Edit Product</span>
                                          </DropdownItem>
                                        </li>
                                        <li>
                                          <DropdownItem
                                            tag="a"
                                            href="#fallback"
                                            onClick={(ev) => {
                                              ev.preventDefault();
                                              setFallbackProduct(item);
                                            }}
                                          >
                                            <Icon name="swap-alt" />
                                            <span>Manage Fallbacks</span>
                                          </DropdownItem>
                                        </li>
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
                    </div>

                    <div className="card-inner py-4 px-4 px-xl-5 d-flex flex-wrap align-items-center justify-content-between gap-3">
                      {pagination.total > 0 && (
                        <PaginationComponent
                          itemPerPage={limit}
                          totalItems={pagination.total}
                          paginate={(p) =>
                            setSearchParams((sp) => {
                              sp.set("page", p);
                              return sp;
                            })
                          }
                          currentPage={page}
                        />
                      )}
                      
                      <div className="d-flex align-items-center gap-2">
                        <span className="text-muted small">Show</span>
                        <select
                          className="form-select form-select-sm"
                          style={{ width: "80px", cursor: "pointer" }}
                          value={limit}
                          onChange={(e) => {
                            setSearchParams((sp) => {
                              sp.set("limit", e.target.value);
                              sp.set("page", 1);
                              return sp;
                            });
                          }}
                        >
                          <option value="10">10</option>
                          <option value="20">20</option>
                          <option value="50">50</option>
                          <option value="100">100</option>
                          <option value="200">200</option>
                        </select>
                        <span className="text-muted small">per page</span>
                      </div>

                      {filters.dataSize && filteredProducts?.length === 0 && (
                        <p className="text-muted small mt-2 mb-0 w-100">
                          No products match size <strong>{filters.dataSize}</strong> on this page. Try a different page or clear the size filter.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-5">
                    <div style={{ fontSize: 48, marginBottom: 12 }}>📦</div>
                    <p className="text-muted mb-1">No products found</p>
                    <small className="text-muted">Try adjusting your filters or search term</small>
                  </div>
                )}
              </div>
            </Card>
          </Block>
        </div>

        {/* Detail Modal */}
        <ProductDetailModal
          isOpen={!!detailProduct}
          toggle={() => setDetailProduct(null)}
          product={detailProduct}
          onEdit={(prod) => setEditProduct(prod)}
          onConfigureFallback={(prod) => setFallbackProduct(prod)}
        />

        {/* Adaptive Edit Modal */}
        <ProductEditModal
          isOpen={!!editProduct}
          toggle={() => setEditProduct(null)}
          product={editProduct}
        />

        {/* Fallback Configuration Modal */}
        <ConfigureFallbackModal
          isOpen={!!fallbackProduct}
          toggle={() => setFallbackProduct(null)}
          product={fallbackProduct}
        />
      </Content>
    </React.Fragment>
  );
};

export default ProductList;
