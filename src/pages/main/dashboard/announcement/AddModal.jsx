import "antd/dist/reset.css";
import "../../../../assets/scss/antdesign-datepicker.scss";

import { useEffect, useMemo, useState } from "react";

import { DatePicker } from "antd";
import dayjs from "dayjs";

import { Controller, useForm } from "react-hook-form";
import { Form, Modal, ModalBody } from "reactstrap";
import { Button, Col, Icon, RSelect, RASelect } from "../../../../components/Component";
import { formatDateTimeNumeric, formatDateToISO } from "../../../../utils/Utils";
import toast from "react-hot-toast";
import BACKEND_URLS from "../../../../api/urls";
import tokenStorage from "../../../../utils/tokenStorage";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { TRANSACTION_TYPE_OPTIONS } from "../../../../utils/constants";
import { useCheckAnnouncementClash } from "../../../../api/announcement";

const channelOption = [
  { label: "Push", value: "push" },
  { label: "Email", value: "email" },
  { label: "In App", value: "in_app" },
  { label: "SMS", value: "sms" },
];

const targetOption = [
  { label: "All", value: "all" },
  { label: "Verified", value: "verified" },
  { label: "Specific", value: "specific" },
  { label: "Phone Verified", value: "phone-verified" },
  { label: "Email Verified", value: "email-verified" },
  { label: "Profile Completed", value: "profile-completed" },
  { label: "Low Balance (< 50 NGN)", value: "lowbalance" },
  { label: "Inactive (15+ Days)", value: "inactive-15" },
  { label: "Inactive (30+ Days)", value: "inactive-30" },
  { label: "Inactive (45+ Days)", value: "inactive-45" },
  { label: "Inactive (60+ Days)", value: "inactive-60" },
];

const AddModal = ({ modal, closeModal, formData, isEdit, createFunction, editFunction }) => {
  const {
    reset,
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    shouldUnregister: false,
    defaultValues: {
      title: formData.title || "",
      body: formData.body || "",
      channels: [],
      type: null,
      target: null,
      schedule: true,
      dispatchDate: null,
    },
  });

  const access_token = tokenStorage.getAccessToken();

  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedChannels, setSelectedChannels] = useState([]);
  const [isPersonalised, setIsPersonalised] = useState(false);
  const [bypassClashGuard, setBypassClashGuard] = useState(false);
  const [clashInfo, setClashInfo] = useState(null);
  const [inAppDuration, setInAppDuration] = useState({ value: 2, label: "Stay for 2 Days (48 Hours)" });
  const { mutateAsync: checkClash, isLoading: isCheckingClash } = useCheckAnnouncementClash();

  const userOptions = async (value) => {
    const searchTerm = value ? `&search=${value}` : "";

    const data = await fetch(`${BACKEND_URLS.baseURL}${BACKEND_URLS.users}?page=1&per_page=10${searchTerm}`, {
      headers: { Authorization: `Bearer ${access_token}` },
    })
      .then((response) => response.json())
      .then((response) => response?.data);

    const final = Array.isArray(data)
      ? data.map((item) => ({
          id: item?._id || item?.id,
          value: `${item?.firstname || item?.firstName || ""} ${item?.lastname || item?.lastName || ""} - ${item?.email || ""}`,
          label: `${item?.firstname || item?.firstName || ""} ${item?.lastname || item?.lastName || ""} - ${item?.email || ""}`,
        }))
      : [];
    return final;
  };

  const onSubmit = (data) => {
    if (data.schedule && !data.dispatchDate) {
      toast.error("Select Date and Time");
      return;
    }

    const channels = Array.isArray(data.channels)
      ? data.channels.map((item) => item?.value || item)
      : [];

    if (channels.length === 0) {
      toast.error("Please select at least one channel");
      return;
    }

    const hasPushSelected = channels.includes("push");
    const pushType =
      hasPushSelected && data.type ? (data.type?.value ? data.type.value : data.type) : undefined;
    const hasInAppSelected = channels.includes("in_app");
    const inAppExpiryDays =
      hasInAppSelected && inAppDuration?.value !== undefined
        ? Number(inAppDuration.value)
        : undefined;

    const target = data.target?.value ? data.target.value : data.target;
    if (!target) {
      toast.error("Please select target users");
      return;
    }

    let submittedData;

    if (target === "specific") {
      if (!selectedUsers || selectedUsers.length === 0) {
        toast.error("Please select at least one user");
        return;
      }
      const target_users = (selectedUsers || []).map((item) => item?.id || item?.value || item);
      submittedData = {
        title: data.title,
        body: data.body,
        target,
        channels,
        ...(pushType && { type: pushType }),
        ...(inAppExpiryDays !== undefined && { expiryDays: inAppExpiryDays }),
        ...(data.schedule && {
          dispatchTime: data.dispatchDate instanceof Date ? formatDateToISO(data.dispatchDate) : data.dispatchDate,
        }),
        ...(!data.schedule && { isImmediate: true }),
        users: target_users,
        ...(isPersonalised && { isPersonalised: true }),
        bypassClashGuard: Boolean(bypassClashGuard),
      };
    } else {
      submittedData = {
        title: data.title,
        body: data.body,
        target,
        channels,
        ...(pushType && { type: pushType }),
        ...(inAppExpiryDays !== undefined && { expiryDays: inAppExpiryDays }),
        ...(data.schedule && {
          dispatchTime: data.dispatchDate instanceof Date ? formatDateToISO(data.dispatchDate) : data.dispatchDate,
        }),
        ...(!data.schedule && { isImmediate: true }),
        ...(isPersonalised && { isPersonalised: true }),
        bypassClashGuard: Boolean(bypassClashGuard),
      };
    }
    if (isEdit) {
      editFunction({ ...submittedData, ...(data.schedule && { status: "pending" }) });
    } else {
      createFunction(submittedData);
    }
    setSelectedUsers([]);
    setSelectedChannels([]);
    setIsPersonalised(false);
    setBypassClashGuard(false);
    setClashInfo(null);
    closeModal();
  };

  const defaultChannel = useMemo(() => {
    if (!Array.isArray(formData.channels)) return [];

    return formData.channels.map((channel) => ({
      label: channel === "push" ? "Push" : channel === "email" ? "Email" : channel === "sms" ? "SMS" : "In App",
      value: channel,
    }));
  }, [formData]);

  const targetType = watch("target");
  const targetValue = targetType?.value || targetType || "";
  const isSpecificTarget = targetValue === "specific";
  const isScheduled = watch("schedule", true);
  const dispatchDateValue = watch("dispatchDate");
  const channels = watch("channels") || [];
  const body = watch("body") || "";

  // Check if SMS is selected
  const hasSMS = Array.isArray(channels) && channels.some((channel) => channel?.value === "sms");
  const hasEmail = Array.isArray(channels) && channels.some((channel) => channel?.value === "email");
  const hasPush = Array.isArray(channels) && channels.some((channel) => channel?.value === "push");
  const hasInApp = Array.isArray(channels) && channels.some((channel) => channel?.value === "in_app");

  const channelKey = Array.isArray(channels)
    ? channels.map((c) => c?.value || c).filter(Boolean).join(",")
    : "";

  useEffect(() => {
    if (!modal || !hasPush || isSpecificTarget || (isScheduled && !dispatchDateValue)) {
      setClashInfo(null);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await checkClash({
          dispatchTime: isScheduled
            ? dispatchDateValue instanceof Date
              ? formatDateToISO(dispatchDateValue)
              : dispatchDateValue
            : new Date().toISOString(),
          channels: channelKey ? channelKey.split(",") : [],
          ...(targetValue ? { target: targetValue } : {}),
          ...(isEdit && formData?._id ? { excludeAlertId: formData._id } : {}),
          bypassClashGuard,
        });
        if (!cancelled) {
          setClashInfo(res || null);
        }
      } catch {
        if (!cancelled) {
          setClashInfo(null);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [modal, hasPush, isSpecificTarget, targetValue, isScheduled, dispatchDateValue, bypassClashGuard, checkClash, channelKey, isEdit, formData?._id]);

  // Handle channel change to enforce Email alone rule
  const handleChannelChange = (selectedOptions) => {
    const options = selectedOptions || [];
    const hasEmailSelected = Array.isArray(options) && options.some((option) => option?.value === "email");

    if (hasEmailSelected) {
      // If Email is selected, only keep Email
      const emailOnly = options.filter((option) => option?.value === "email");
      setSelectedChannels(emailOnly);
      setValue("channels", emailOnly);
    } else {
      setSelectedChannels(options);
      setValue("channels", options);
    }
  };

  useEffect(() => {
    const defaultChannels = Array.isArray(formData.channels)
      ? formData.channels.map((channel) => ({
          label: channel === "push" ? "Push" : channel === "email" ? "Email" : channel === "sms" ? "SMS" : "In App",
          value: channel,
        }))
      : [];

    const defaultUsers = Array.isArray(formData.users)
      ? formData.users.map((user) => ({
          id: user?._id || user?.id,
          value: `${user?.firstname || user?.firstName || ""} ${user?.lastname || user?.lastName || ""} - ${user?.email || ""}`,
          label: `${user?.firstname || user?.firstName || ""} ${user?.lastname || user?.lastName || ""} - ${user?.email || ""}`,
        }))
      : [];

    const defaultType = formData.type
      ? TRANSACTION_TYPE_OPTIONS.find((item) => item.value === formData.type) || {
          label: formData.type,
          value: formData.type,
        }
      : null;

    reset({
      title: formData.title || "",
      body: formData.body || "",
      channels: defaultChannels,
      type: defaultType,
      target: formData.target ? { label: formData.target, value: formData.target } : null,
      schedule: formData.isImmediate,
      dispatchDate: formData.dispatchDate ? dayjs(formData.dispatchDate).toDate() : null,
    });
    setSelectedChannels(defaultChannels);
    setSelectedUsers(defaultUsers);
    setIsPersonalised(formData.isPersonalised || false);
    setBypassClashGuard(formData.bypassClashGuard || false);
  }, [formData, reset]);

  // Character count for SMS
  const characterCount = body.length;
  const maxSMSLength = 160;

  return (
    <Modal isOpen={modal} toggle={() => closeModal()} className="modal-dialog-centered" size="lg">
      <ModalBody>
        <a
          href="#cancel"
          onClick={(ev) => {
            ev.preventDefault();
            closeModal();
          }}
          className="close"
        >
          <Icon name="cross-sm"></Icon>
        </a>
        <div className="p-2">
          <h5 className="title">{isEdit ? "Edit" : "Add"} Announcement</h5>
          <div className="mt-4">
            <Form className="row gy-4" noValidate onSubmit={handleSubmit(onSubmit)}>
              <Col>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    className="form-control"
                    type="text"
                    {...register("title", { required: "This field is required" })}
                    placeholder="Enter Title"
                  />
                  {errors.title && <span className="invalid">{errors.title.message}</span>}
                </div>
              </Col>
              <Col>
                <div className="form-group">
                  <label className="form-label" htmlFor="cf-default-textarea">
                    Message
                  </label>
                  <div className="form-control-wrap">
                    {hasEmail ? (
                      // ReactQuill for Email
                      <Controller
                        control={control}
                        name="body"
                        rules={{
                          validate: (value) => {
                            const text = value
                              ?.replace(/<(.|\n)*?>/g, "")
                              ?.replace(/&nbsp;/g, "")
                              ?.trim();

                            return text ? true : "This is required";
                          },
                        }}
                        render={({ field, fieldState }) => (
                          <>
                            <ReactQuill
                              theme="snow"
                              value={field.value || ""}
                              onChange={(value) => field.onChange(value)}
                              onBlur={() => field.onBlur()}
                              placeholder="Write your email message"
                              modules={{
                                toolbar: [
                                  [{ header: [1, 2, 3, false] }],
                                  ["bold", "italic", "underline", "strike"],
                                  ["blockquote", "code-block"],
                                  [{ list: "ordered" }, { list: "bullet" }],
                                  ["link", "image"],
                                  ["clean"],
                                ],
                              }}
                              style={{ height: "200px", marginBottom: "50px" }}
                            />
                            {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                          </>
                        )}
                      />
                    ) : (
                      // Regular textarea for other channels
                      <>
                        <Controller
                          name="body"
                          control={control}
                          rules={{
                            validate: (value) => {
                              if (hasEmail) {
                                const text = value
                                  ?.replace(/<(.|\n)*?>/g, "")
                                  ?.replace(/&nbsp;/g, "")
                                  ?.trim();

                                return text ? true : "This is required";
                              }

                              return value?.trim() ? true : "This is required";
                            },
                          }}
                          render={({ field, fieldState }) => (
                            <>
                              <textarea
                                {...field}
                                className="form-control form-control-sm"
                                placeholder="Write your message"
                              />
                              {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                            </>
                          )}
                        />
                        {hasSMS && (
                          <div
                            className={`mt-1 text-end ${characterCount > maxSMSLength ? "text-danger" : "text-muted"}`}
                          >
                            {characterCount}/{maxSMSLength} characters
                            {characterCount > maxSMSLength && " - Exceeds SMS limit!"}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </Col>
              <Col md={hasPush ? "6" : "6"}>
                <div className="form-group">
                  <label className="form-label">Select Channel</label>
                  <div className="form-control-wrap">
                    <Controller
                      control={control}
                      name="channels"
                      rules={{ required: "Please select at least one channel" }}
                      render={({ field, fieldState }) => (
                        <>
                          <RSelect
                            isMulti
                            options={channelOption}
                            value={selectedChannels}
                            onChange={(options) => {
                              handleChannelChange(options);
                              field.onChange(options || []);
                            }}
                            placeholder="Select channels..."
                          />
                          {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                        </>
                      )}
                    />
                  </div>
                  <small className="text-muted">Note: Email can only be selected alone</small>
                </div>
              </Col>
              {hasPush && (
                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">Notification Type (Push)</label>
                    <div className="form-control-wrap">
                      <Controller
                        control={control}
                        name="type"
                        render={({ field: { onChange, value }, fieldState }) => (
                          <>
                            <RSelect
                              options={TRANSACTION_TYPE_OPTIONS}
                              value={value}
                              onChange={onChange}
                              placeholder="Select transaction type..."
                              isClearable
                            />
                            {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                          </>
                        )}
                      />
                    </div>
                    <small className="text-muted">Transaction type included in push data payload</small>
                  </div>
                </Col>
              )}
              {hasInApp && (
                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">In-App Notification Duration</label>
                    <div className="form-control-wrap">
                      <RSelect
                        options={[
                          { value: 2, label: "Stay for 2 Days (48 Hours)" },
                          { value: 3, label: "Stay for 3 Days" },
                          { value: 7, label: "Stay for 7 Days (1 Week)" },
                          { value: 30, label: "Stay for 30 Days (1 Month)" },
                          { value: 0, label: "No Expiry (Keep Indefinitely)" },
                        ]}
                        value={inAppDuration}
                        onChange={(val) => setInAppDuration(val)}
                        isSearchable={false}
                      />
                    </div>
                    <small className="text-muted">Auto-expires and disappears from user app inboxes</small>
                  </div>
                </Col>
              )}
              <Col md={hasPush ? "12" : "6"}>
                <div className="form-group">
                  <label className="form-label">Select Target Users</label>
                  <div className="form-control-wrap">
                    <Controller
                      control={control}
                      name="target"
                      rules={{ required: "Please select a target" }}
                      render={({ field: { onChange, value }, fieldState }) => (
                        <>
                          <RSelect
                            options={targetOption}
                            value={value}
                            onChange={onChange}
                            placeholder="Select target..."
                          />
                          {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                        </>
                      )}
                    />
                  </div>
                </div>
              </Col>
              {targetType?.value === "specific" && (
                <Col>
                  <label className="form-label">Select Users</label>
                  <RASelect
                    isMulti
                    cacheOptions
                    defaultOptions
                    loadOptions={userOptions}
                    value={selectedUsers}
                    defaultValue={selectedUsers}
                    placeholder={"Select Users"}
                    onChange={(e) => setSelectedUsers(e || [])}
                  />
                </Col>
              )}

              <Col md="6">
                <div className="form-group">
                  <label className="form-label d-block">Delivery</label>
                  <Controller
                    control={control}
                    name="schedule"
                    defaultValue={true}
                    render={({ field }) => (
                      <div className="custom-control-sm custom-switch">
                        <input
                          type="checkbox"
                          className="custom-control-input"
                          id="scheduleAnnouncement"
                          checked={field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                        />
                        <label className="custom-control-label" htmlFor="scheduleAnnouncement">
                          <span className={`fw-medium ${field.value ? "text-primary" : "text-success"}`}>
                            {field.value ? "Schedule for Later" : "Send Immediately"}
                          </span>
                        </label>
                      </div>
                    )}
                  />
                </div>
              </Col>

              {isScheduled && (
                <Col md="6">
                  <div className="form-group">
                    <label className="form-label">Schedule Date & Time</label>
                    <Controller
                      control={control}
                      name="dispatchDate"
                      rules={{
                        validate: (value) => !isScheduled || value || "Please select a Schedule date and time",
                      }}
                      render={({ field, fieldState }) => (
                        <>
                          <DatePicker
                            className="custom-datepicker"
                            showTime={{
                              format: "h:mm A",
                              disabledTime: (selectedDate) => {
                                if (!selectedDate || !selectedDate.isSame(dayjs(), "day")) {
                                  return {};
                                }
                                const now = dayjs();
                                return {
                                  disabledHours: () => Array.from({ length: now.hour() }, (_, i) => i),
                                  disabledMinutes: (selectedHour) =>
                                    selectedHour === now.hour()
                                      ? Array.from({ length: now.minute() }, (_, i) => i)
                                      : [],
                                };
                              },
                            }}
                            format="MMM D, YYYY h:mm A"
                            value={field.value ? dayjs(field.value) : null}
                            onChange={(date) => field.onChange(date ? date.toDate() : null)}
                            disabledDate={(current) => current && current < dayjs().startOf("day")}
                            placeholder="Select date and time"
                          />
                          {fieldState.error && <span className="invalid">{fieldState.error.message}</span>}
                        </>
                      )}
                    />
                  </div>
                </Col>
              )}

              <Col md="6">
                <div className="form-group">
                  <label className="form-label d-block">Personalised</label>
                  <div className="custom-control-sm custom-switch">
                    <input
                      type="checkbox"
                      className="custom-control-input"
                      id="personalisedAnnouncement"
                      checked={isPersonalised}
                      onChange={(e) => setIsPersonalised(e.target.checked)}
                    />
                    <label className="custom-control-label" htmlFor="personalisedAnnouncement">
                      <span className={`fw-medium ${isPersonalised ? "text-primary" : "text-muted"}`}>
                        {isPersonalised ? "Personalised" : "Not Personalised"}
                      </span>
                    </label>
                  </div>
                </div>
              </Col>

              {hasPush && !isSpecificTarget && (
                <Col md="6">
                  <div className="form-group">
                    <label className="form-label d-block">Clash Guard Override</label>
                    <div className="custom-control-sm custom-switch">
                      <input
                        type="checkbox"
                        className="custom-control-input"
                        id="bypassClashGuardToggle"
                        checked={bypassClashGuard}
                        onChange={(e) => setBypassClashGuard(e.target.checked)}
                      />
                      <label className="custom-control-label" htmlFor="bypassClashGuardToggle">
                        <span className={`fw-medium ${bypassClashGuard ? "text-warning" : "text-muted"}`}>
                          {bypassClashGuard ? "Bypass Clash Guard (Urgent)" : "Respect Clash Guard"}
                        </span>
                      </label>
                    </div>
                  </div>
                </Col>
              )}

              {hasPush && isSpecificTarget && (
                <Col size="12">
                  <div className="alert alert-info py-2 px-3 small mb-0">
                    Individual push (Specific Users) is exempt from broadcast caps and will not
                    block scheduled campaigns.
                  </div>
                </Col>
              )}

              {hasPush && !isSpecificTarget && (isCheckingClash || clashInfo) && (
                <Col size="12">
                  {isCheckingClash ? (
                    <div className="alert alert-light border py-2 px-3 small mb-0">
                      Checking push schedule &amp; daily limits...
                    </div>
                  ) : clashInfo?.blockers?.length > 0 ? (
                    <div className="alert alert-danger py-2 px-3 small mb-0">
                      <div className="fw-semibold mb-1">
                        Push blocked by clash guard ({clashInfo.date} &bull; {clashInfo.localTime}{" "}
                        {clashInfo.timezone}):
                      </div>
                      <ul className="mb-1 ps-3">
                        {clashInfo.blockers.map((b, idx) => (
                          <li key={idx}>{b.message}</li>
                        ))}
                      </ul>
                      <div className="text-muted">
                        Pick a different slot or enable &ldquo;Bypass Clash Guard (Urgent)&rdquo;
                        above if this is critical.
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`alert ${
                        clashInfo?.warnings?.length > 0 ? "alert-warning" : "alert-success"
                      } py-2 px-3 small mb-0`}
                    >
                      <div className="fw-semibold">
                        Push slot {clashInfo.date} {clashInfo.localTime} ({clashInfo.timezone})
                        {clashInfo.window ? ` • ${clashInfo.window.label} window` : ""} &mdash;{" "}
                        {clashInfo.pushesOnDay}/{clashInfo.maxPushesPerDay || "∞"} pushes used
                      </div>
                      {clashInfo?.warnings?.length > 0 && (
                        <ul className="mb-0 mt-1 ps-3">
                          {clashInfo.warnings.map((w, idx) => (
                            <li key={idx}>{w.message}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </Col>
              )}

              <Col size="12">
                <ul className="align-center flex-wrap flex-sm-nowrap gx-4 gy-2">
                  <li>
                    <Button color="primary" size="md" type="submit">
                      {isEdit ? "Edit" : "Create"}
                    </Button>
                  </li>
                  <li>
                    <a
                      href="#cancel"
                      onClick={(ev) => {
                        ev.preventDefault();
                        closeModal();
                      }}
                      className="link link-light"
                    >
                      Cancel
                    </a>
                  </li>
                </ul>
              </Col>
            </Form>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
};
export default AddModal;
