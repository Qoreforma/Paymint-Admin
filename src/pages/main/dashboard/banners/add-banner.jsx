import React, { useEffect, useState } from "react";
import Dropzone from "react-dropzone";
import {
  Badge,
  Form,
  Modal,
  ModalBody,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
} from "reactstrap";
import toast from "react-hot-toast";
import { Button, Col, Icon, Row } from "../../../../components/Component";
import { useCreateBanners, useEditBanners } from "../../../../api/banners";
import { generateSignature, useUploadImages } from "../../../../api/uploadimage";
import { isValidUrl } from "../../../../utils/Utils";
import {
  BANNER_AUDIENCES,
  BANNER_CTA_ACTIONS,
  BANNER_DISPLAY_MODES,
  BANNER_FREQUENCIES,
  BANNER_KYC_TIERS,
  BANNER_PLACEMENTS,
  BANNER_PRIORITIES,
  BANNER_STATUSES,
  BANNER_TYPES,
  BANNER_USER_TYPES,
} from "./bannerConstants";

const toDateTimeLocal = (isoValue) => {
  if (!isoValue) return "";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

const buildInitialState = (banner) => ({
  title: banner?.title || "",
  heading: banner?.heading || "",
  description: banner?.description || "",
  type: banner?.type || "promotional",
  displayMode: banner?.displayMode || "image_only",
  imageUrl: banner?.imageUrl || "",
  mobileImageUrl: banner?.mobileImageUrl || "",
  themeColor: banner?.themeColor || "#1C3FB5",
  cta: {
    text: banner?.cta?.text || "",
    actionType: banner?.cta?.actionType || "none",
    actionValue: banner?.cta?.actionValue || "",
  },
  placements:
    Array.isArray(banner?.placements) && banner.placements.length > 0
      ? banner.placements
      : ["dashboard"],
  priority: banner?.priority || "normal",
  targeting: {
    audience: banner?.targeting?.audience || "all",
    userTypes: Array.isArray(banner?.targeting?.userTypes)
      ? banner.targeting.userTypes
      : [],
    kycTiers: Array.isArray(banner?.targeting?.kycTiers)
      ? banner.targeting.kycTiers
      : [],
  },
  status: banner?.status || "draft",
  startDate: toDateTimeLocal(banner?.startDate),
  endDate: toDateTimeLocal(banner?.endDate),
  frequency: banner?.frequency || "always",
  isDismissible: banner?.isDismissible !== undefined ? banner.isDismissible : true,
});

const ImageUploadField = ({
  label,
  helperText,
  imageUrl,
  isUploading,
  onUploadFile,
  onClear,
}) => {
  const [rejected, setRejected] = useState([]);

  return (
    <div className="form-group">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <label className="form-label mb-0">{label}</label>
        {imageUrl && (
          <button
            type="button"
            className="btn btn-link btn-sm text-danger p-0"
            onClick={onClear}
          >
            Remove
          </button>
        )}
      </div>
      <Dropzone
        onDrop={(files) => {
          setRejected([]);
          if (files[0]) onUploadFile(files[0]);
        }}
        accept={[".jpg", ".jpeg", ".png", ".webp"]}
        maxFiles={1}
        disabled={isUploading}
        onDropRejected={(files) => setRejected(files)}
      >
        {({ getRootProps, getInputProps }) => (
          <div
            {...getRootProps()}
            className="dropzone upload-zone dz-clickable"
            style={{ minHeight: "145px", padding: "14px" }}
          >
            <input {...getInputProps()} />
            {isUploading ? (
              <div className="dz-message">
                <span className="dz-message-text">Uploading image...</span>
              </div>
            ) : imageUrl ? (
              <div className="text-center">
                <img
                  src={imageUrl}
                  alt={label}
                  style={{
                    maxHeight: "130px",
                    maxWidth: "100%",
                    borderRadius: "8px",
                    objectFit: "cover",
                  }}
                />
                <div className="mt-1">
                  <small className="text-muted">Click or drop to replace</small>
                </div>
              </div>
            ) : (
              <div className="dz-message my-2">
                <span className="dz-message-text">Drag & drop image or click to select</span>
                <p className="text-muted small mb-0 mt-1">{helperText}</p>
              </div>
            )}
          </div>
        )}
      </Dropzone>
      {rejected.map(({ file, errors }) => (
        <div key={file.path} className="mt-1">
          {errors.map((err) => (
            <small key={err.code} className="text-danger d-block">
              {err.message}
            </small>
          ))}
        </div>
      ))}
    </div>
  );
};

const AddBanner = ({ modal, closeModal, banner = null, isEdit = false }) => {
  const { mutateAsync: createBanner, isLoading: isCreating } = useCreateBanners();
  const { mutateAsync: updateBanner, isLoading: isUpdating } = useEditBanners(banner?._id);

  const [activeTab, setActiveTab] = useState("content");
  const [form, setForm] = useState(() => buildInitialState(banner));

  const { isLoading: isUploadingDesktop, mutate: uploadDesktop } = useUploadImages((data) => {
    setForm((prev) => ({ ...prev, imageUrl: data.url }));
  });

  const { isLoading: isUploadingMobile, mutate: uploadMobile } = useUploadImages((data) => {
    setForm((prev) => ({ ...prev, mobileImageUrl: data.url }));
  });

  useEffect(() => {
    if (modal) {
      setForm(buildInitialState(banner));
      setActiveTab("content");
    }
  }, [banner, modal]);

  const uploadToImageKit = async (file, mutateUpload) => {
    try {
      const sig = await generateSignature();
      if (!sig?.token || !sig?.signature) {
        toast.error("Could not initialize image upload");
        return;
      }
      const fd = new FormData();
      fd.append("publicKey", import.meta.env.VITE_APP_IMAGEKIT_PUBLIC_KEY);
      fd.append("file", file);
      fd.append("fileName", file.name);
      fd.append("useUniqueFileName", "true");
      fd.append("expire", sig.expire);
      fd.append("token", sig.token);
      fd.append("signature", sig.signature);
      mutateUpload(fd, {
        onError: (err) => {
          const message =
            (typeof err === "object" && err?.message) ||
            (typeof err === "string" && err) ||
            "Image upload failed";
          toast.error(message);
        },
      });
    } catch {
      toast.error("Failed to upload image");
    }
  };

  const toggleArrayValue = (list, value) => {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  };

  const validateBeforeSubmit = () => {
    if (!form.title.trim()) {
      setActiveTab("content");
      toast.error("Banner internal title is required");
      return false;
    }

    if (form.displayMode === "image_only" && !form.imageUrl) {
      setActiveTab("content");
      toast.error("Desktop/main image is required for Image Only banners");
      return false;
    }

    if (form.displayMode === "text_overlay" && !form.heading.trim()) {
      setActiveTab("content");
      toast.error("Heading is required for Text Overlay banners");
      return false;
    }

    if (form.cta.actionType === "external_url") {
      if (!form.cta.actionValue.trim() || !isValidUrl(form.cta.actionValue.trim())) {
        setActiveTab("content");
        toast.error("Please enter a valid external URL (https://...)");
        return false;
      }
    }

    if (form.cta.actionType === "internal_route") {
      const route = form.cta.actionValue.trim();
      if (!route || !route.startsWith("/")) {
        setActiveTab("content");
        toast.error("Internal route must start with / (e.g. /dashboard/services/electricity)");
        return false;
      }
    }

    if (!form.placements.length) {
      setActiveTab("targeting");
      toast.error("Select at least one placement");
      return false;
    }

    if (form.startDate && form.endDate && new Date(form.endDate) <= new Date(form.startDate)) {
      setActiveTab("schedule");
      toast.error("End date must be after start date");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateBeforeSubmit()) return;

    const payload = {
      title: form.title.trim(),
      heading: form.heading.trim() || "",
      description: form.description.trim() || "",
      type: form.type,
      displayMode: form.displayMode,
      imageUrl: form.imageUrl || null,
      mobileImageUrl: form.mobileImageUrl || null,
      themeColor: form.themeColor || "#1C3FB5",
      cta: {
        text: form.cta.actionType === "none" ? "" : form.cta.text.trim(),
        actionType: form.cta.actionType,
        actionValue:
          form.cta.actionType === "external_url" || form.cta.actionType === "internal_route"
            ? form.cta.actionValue.trim()
            : "",
      },
      placements: form.placements,
      priority: form.priority,
      targeting: form.targeting,
      status: form.status,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
      frequency: form.frequency,
      isDismissible: form.isDismissible,
    };

    try {
      if (isEdit) {
        await updateBanner(payload);
      } else {
        await createBanner(payload);
      }
      closeModal();
    } catch {
      // Handled by react-query toast.promise
    }
  };

  const isBusy = isCreating || isUpdating || isUploadingDesktop || isUploadingMobile;
  const needsActionValue =
    form.cta.actionType === "external_url" || form.cta.actionType === "internal_route";

  return (
    <Modal isOpen={modal} toggle={closeModal} className="modal-dialog-centered" size="xl">
      <ModalBody>
        <a
          href="#cancel"
          onClick={(ev) => {
            ev.preventDefault();
            closeModal();
          }}
          className="close"
        >
          <Icon name="cross-sm" />
        </a>

        <div className="p-2">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h5 className="title mb-1">{isEdit ? "Edit Banner" : "Create New Banner"}</h5>
              <p className="text-muted small mb-0">
                Configure content, placement targeting, scheduling, and display behavior.
              </p>
            </div>
            <Badge color={form.status === "published" ? "success" : form.status === "archived" ? "warning" : "secondary"}>
              {form.status.toUpperCase()}
            </Badge>
          </div>

          <Nav tabs className="mb-4">
            <NavItem>
              <NavLink
                href="#content"
                className={activeTab === "content" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("content");
                }}
              >
                <Icon name="img" className="me-1" />
                1. Content & CTA
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                href="#targeting"
                className={activeTab === "targeting" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("targeting");
                }}
              >
                <Icon name="users" className="me-1" />
                2. Placement & Targeting
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink
                href="#schedule"
                className={activeTab === "schedule" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("schedule");
                }}
              >
                <Icon name="calendar" className="me-1" />
                3. Schedule & Preview
              </NavLink>
            </NavItem>
          </Nav>

          <Form noValidate onSubmit={handleSubmit}>
            <TabContent activeTab={activeTab}>
              {/* TAB 1: CONTENT & CTA */}
              <TabPane tabId="content">
                <Row className="gy-3">
                  <Col md="6">
                    <div className="form-group">
                      <label className="form-label">
                        Internal Title <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. November Electricity Cashback"
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      />
                    </div>
                  </Col>

                  <Col md="6">
                    <div className="form-group">
                      <label className="form-label">Banner Type</label>
                      <select
                        className="form-select"
                        value={form.type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          setForm((p) => ({
                            ...p,
                            type: nextType,
                            isDismissible: nextType === "service_update" ? false : p.isDismissible,
                          }));
                        }}
                      >
                        {BANNER_TYPES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  <Col md="12">
                    <label className="form-label">Display Mode</label>
                    <div className="row g-2">
                      {BANNER_DISPLAY_MODES.map((mode) => {
                        const selected = form.displayMode === mode.value;
                        return (
                          <div className="col-md-6" key={mode.value}>
                            <div
                              role="button"
                              onClick={() => setForm((p) => ({ ...p, displayMode: mode.value }))}
                              className={`border rounded p-3 h-100 ${
                                selected ? "border-primary bg-light" : "border-light"
                              }`}
                              style={{ cursor: "pointer" }}
                            >
                              <div className="d-flex align-items-center justify-content-between">
                                <strong className="text-dark">{mode.label}</strong>
                                <input
                                  type="radio"
                                  name="displayMode"
                                  checked={selected}
                                  onChange={() => setForm((p) => ({ ...p, displayMode: mode.value }))}
                                />
                              </div>
                              <small className="text-muted d-block mt-1">{mode.hint}</small>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Col>

                  <Col md="8">
                    <div className="form-group">
                      <label className="form-label">
                        Banner Heading{" "}
                        {form.displayMode === "text_overlay" && (
                          <span className="text-danger">*</span>
                        )}
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Get 5% cashback on electricity bills"
                        value={form.heading}
                        onChange={(e) => setForm((p) => ({ ...p, heading: e.target.value }))}
                      />
                    </div>
                  </Col>

                  <Col md="4">
                    <div className="form-group">
                      <label className="form-label">Theme / Fallback Color</label>
                      <div className="d-flex align-items-center gap-2">
                        <input
                          type="color"
                          className="form-control form-control-color"
                          value={form.themeColor || "#1C3FB5"}
                          onChange={(e) => setForm((p) => ({ ...p, themeColor: e.target.value }))}
                        />
                        <input
                          type="text"
                          className="form-control"
                          value={form.themeColor}
                          onChange={(e) => setForm((p) => ({ ...p, themeColor: e.target.value }))}
                          placeholder="#1C3FB5"
                        />
                      </div>
                    </div>
                  </Col>

                  <Col md="12">
                    <div className="form-group">
                      <label className="form-label">Supporting Description</label>
                      <textarea
                        rows={2}
                        className="form-control"
                        placeholder="Short message displayed beneath the heading (optional for Image Only)"
                        value={form.description}
                        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      />
                    </div>
                  </Col>

                  <Col md="6">
                    <ImageUploadField
                      label={`Desktop / Main Image ${form.displayMode === "image_only" ? "*" : "(Optional)"}`}
                      helperText="Recommended wide landscape artwork (JPG, PNG, WEBP)"
                      imageUrl={form.imageUrl}
                      isUploading={isUploadingDesktop}
                      onUploadFile={(file) => uploadToImageKit(file, uploadDesktop)}
                      onClear={() => setForm((p) => ({ ...p, imageUrl: "" }))}
                    />
                  </Col>

                  <Col md="6">
                    <ImageUploadField
                      label="Mobile Image (Optional)"
                      helperText="Falls back to Main Image if omitted"
                      imageUrl={form.mobileImageUrl}
                      isUploading={isUploadingMobile}
                      onUploadFile={(file) => uploadToImageKit(file, uploadMobile)}
                      onClear={() => setForm((p) => ({ ...p, mobileImageUrl: "" }))}
                    />
                  </Col>

                  <Col md="4">
                    <div className="form-group">
                      <label className="form-label">CTA Action Type</label>
                      <select
                        className="form-select"
                        value={form.cta.actionType}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            cta: { ...p.cta, actionType: e.target.value },
                          }))
                        }
                      >
                        {BANNER_CTA_ACTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  {form.cta.actionType !== "none" && (
                    <Col md={needsActionValue ? "4" : "8"}>
                      <div className="form-group">
                        <label className="form-label">CTA Button Label</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Pay Now, Explore Offer"
                          value={form.cta.text}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              cta: { ...p.cta, text: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </Col>
                  )}

                  {needsActionValue && (
                    <Col md="4">
                      <div className="form-group">
                        <label className="form-label">
                          {form.cta.actionType === "external_url"
                            ? "External URL *"
                            : "Internal Route *"}
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder={
                            form.cta.actionType === "external_url"
                              ? "https://paymint.ng/promo"
                              : "/dashboard/services/electricity"
                          }
                          value={form.cta.actionValue}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              cta: { ...p.cta, actionValue: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </Col>
                  )}
                </Row>
              </TabPane>

              {/* TAB 2: PLACEMENT & TARGETING */}
              <TabPane tabId="targeting">
                <Row className="gy-4">
                  <Col md="12">
                    <label className="form-label">
                      Placements <span className="text-danger">*</span>
                    </label>
                    <p className="text-muted small mb-2">
                      Choose every screen where this banner should appear.
                    </p>
                    <div className="d-flex flex-wrap gap-2">
                      {BANNER_PLACEMENTS.map((place) => {
                        const checked = form.placements.includes(place.value);
                        return (
                          <label
                            key={place.value}
                            className={`border rounded px-3 py-2 d-flex align-items-center gap-2 ${
                              checked ? "border-primary bg-light text-primary fw-medium" : ""
                            }`}
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setForm((p) => ({
                                  ...p,
                                  placements: toggleArrayValue(p.placements, place.value),
                                }))
                              }
                            />
                            <span>{place.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </Col>

                  <Col md="6">
                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="form-select"
                        value={form.priority}
                        onChange={(e) => {
                          const nextPriority = e.target.value;
                          setForm((p) => ({
                            ...p,
                            priority: nextPriority,
                            isDismissible: nextPriority === "critical" ? false : p.isDismissible,
                          }));
                        }}
                      >
                        {BANNER_PRIORITIES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  <Col md="6">
                    <div className="form-group">
                      <label className="form-label">Audience Segment</label>
                      <select
                        className="form-select"
                        value={form.targeting.audience}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            targeting: { ...p.targeting, audience: e.target.value },
                          }))
                        }
                      >
                        {BANNER_AUDIENCES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  <Col md="6">
                    <label className="form-label">User Types (Optional — empty = all)</label>
                    <div className="d-flex flex-wrap gap-2">
                      {BANNER_USER_TYPES.map((ut) => {
                        const checked = form.targeting.userTypes.includes(ut.value);
                        return (
                          <label
                            key={ut.value}
                            className={`border rounded px-3 py-2 d-flex align-items-center gap-2 ${
                              checked ? "border-primary bg-light" : ""
                            }`}
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setForm((p) => ({
                                  ...p,
                                  targeting: {
                                    ...p.targeting,
                                    userTypes: toggleArrayValue(p.targeting.userTypes, ut.value),
                                  },
                                }))
                              }
                            />
                            <span>{ut.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </Col>

                  <Col md="6">
                    <label className="form-label">KYC Tiers (Optional — empty = all)</label>
                    <div className="d-flex flex-wrap gap-2">
                      {BANNER_KYC_TIERS.map((tier) => {
                        const checked = form.targeting.kycTiers.includes(tier.value);
                        return (
                          <label
                            key={tier.value}
                            className={`border rounded px-3 py-2 d-flex align-items-center gap-2 ${
                              checked ? "border-primary bg-light" : ""
                            }`}
                            style={{ cursor: "pointer" }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setForm((p) => ({
                                  ...p,
                                  targeting: {
                                    ...p.targeting,
                                    kycTiers: toggleArrayValue(p.targeting.kycTiers, tier.value),
                                  },
                                }))
                              }
                            />
                            <span>{tier.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </Col>
                </Row>
              </TabPane>

              {/* TAB 3: SCHEDULE, DISPLAY & PREVIEW */}
              <TabPane tabId="schedule">
                <Row className="gy-3">
                  <Col md="4">
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={form.status}
                        onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                      >
                        {BANNER_STATUSES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  <Col md="4">
                    <div className="form-group">
                      <label className="form-label">Start Date (Optional)</label>
                      <input
                        type="datetime-local"
                        className="form-control"
                        value={form.startDate}
                        onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                      />
                    </div>
                  </Col>

                  <Col md="4">
                    <div className="form-group">
                      <label className="form-label">End Date (Optional)</label>
                      <input
                        type="datetime-local"
                        className="form-control"
                        value={form.endDate}
                        onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                      />
                    </div>
                  </Col>

                  <Col md="6">
                    <div className="form-group">
                      <label className="form-label">Display Frequency</label>
                      <select
                        className="form-select"
                        value={form.frequency}
                        onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
                      >
                        {BANNER_FREQUENCIES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Col>

                  <Col md="6" className="d-flex align-items-center">
                    <div className="custom-control custom-switch mt-3">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="banner-dismissible"
                        checked={form.isDismissible}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, isDismissible: e.target.checked }))
                        }
                      />
                      <label className="custom-control-label" htmlFor="banner-dismissible">
                        Allow users to dismiss this banner
                      </label>
                      <small className="text-muted d-block">
                        Recommended off for critical service updates.
                      </small>
                    </div>
                  </Col>

                  {/* Live Preview */}
                  <Col md="12">
                    <label className="form-label">Live Preview</label>
                    <div
                      className="rounded overflow-hidden position-relative border"
                      style={{
                        minHeight: "170px",
                        backgroundColor: form.themeColor || "#1C3FB5",
                        backgroundImage: form.imageUrl ? `url(${form.imageUrl})` : undefined,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    >
                      {form.displayMode === "text_overlay" && (
                        <div
                          className="p-4 text-white d-flex flex-column justify-content-center"
                          style={{
                            minHeight: "170px",
                            background: form.imageUrl
                              ? "linear-gradient(90deg, rgba(15,23,42,0.82) 0%, rgba(15,23,42,0.35) 100%)"
                              : "transparent",
                          }}
                        >
                          <span className="badge bg-light text-dark mb-2" style={{ width: "fit-content" }}>
                            {form.type.replace("_", " ").toUpperCase()}
                          </span>
                          <h5 className="text-white mb-1">
                            {form.heading || "Your banner heading will appear here"}
                          </h5>
                          {form.description && (
                            <p className="mb-3 small opacity-75" style={{ maxWidth: "520px" }}>
                              {form.description}
                            </p>
                          )}
                          {form.cta.actionType !== "none" && (
                            <span
                              className="btn btn-sm btn-light fw-semibold"
                              style={{ width: "fit-content" }}
                            >
                              {form.cta.text || "Learn More"}
                            </span>
                          )}
                        </div>
                      )}
                      {form.displayMode === "image_only" && !form.imageUrl && (
                        <div className="d-flex align-items-center justify-content-center text-white" style={{ minHeight: "170px" }}>
                          Upload a main banner image to preview Image Only mode
                        </div>
                      )}
                    </div>
                  </Col>
                </Row>
              </TabPane>
            </TabContent>

            <div className="d-flex align-items-center justify-content-between mt-4 pt-3 border-top">
              <div>
                {activeTab !== "content" && (
                  <Button
                    type="button"
                    color="light"
                    onClick={() =>
                      setActiveTab(activeTab === "schedule" ? "targeting" : "content")
                    }
                  >
                    Previous
                  </Button>
                )}
              </div>

              <div className="d-flex align-items-center gap-2">
                <Button type="button" color="light" onClick={closeModal}>
                  Cancel
                </Button>
                {activeTab !== "schedule" && (
                  <Button
                    type="button"
                    color="secondary"
                    onClick={() =>
                      setActiveTab(activeTab === "content" ? "targeting" : "schedule")
                    }
                  >
                    Next Section
                  </Button>
                )}
                <Button type="submit" color="primary" disabled={isBusy}>
                  {isBusy
                    ? "Please wait..."
                    : isEdit
                    ? "Save Changes"
                    : "Create Banner"}
                </Button>
              </div>
            </div>
          </Form>
        </div>
      </ModalBody>
    </Modal>
  );
};

export default AddBanner;
