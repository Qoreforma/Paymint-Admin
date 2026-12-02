import React, { useEffect } from "react";
import { Modal, ModalBody, Form } from "reactstrap";
import { Icon, Col, Button, RSelect } from "../../../../components/Component";
import { useForm, Controller } from "react-hook-form";
import { toast } from "react-hot-toast";

const USER_TYPE_OPTIONS = [
  { label: "Regular", value: "regular" },
  { label: "Influencer", value: "influencer" },
  { label: "Micro-Influencer", value: "micro-influencer" },
];

const INFLUENCER_TYPES = ["influencer", "micro-influencer"];

const BILL_PAYMENT_TYPE_OPTIONS = [
  { label: "Airtime", value: "airtime" },
  { label: "Data", value: "data" },
  { label: "Cable TV", value: "cable_tv" },
  { label: "Electricity", value: "electricity" },
  { label: "Betting", value: "betting" },
  { label: "Education", value: "education" },
  { label: "Airtime ePIN", value: "airtime_epin" },
  { label: "Data ePIN", value: "data_epin" },
  { label: "Intl. Airtime", value: "internationalairtime" },
  { label: "Intl. Data", value: "internationaldata" },
];

const getDefaultValues = (formData) => {
  const sourceRules = formData?.pendingInfluencerRules || formData?.influencerRules;
  return {
    userType: formData?.userType || "regular",
    influencerRules: {
      accountCompletion: {
        isActive: sourceRules?.accountCompletion?.isActive ?? false,
        rewardAmount: sourceRules?.accountCompletion?.rewardAmount ?? 0,
      },
      firstBillPayment: {
        isActive: sourceRules?.firstBillPayment?.isActive ?? false,
        rewardAmount: sourceRules?.firstBillPayment?.rewardAmount ?? 0,
        minTransactionAmount: sourceRules?.firstBillPayment?.minTransactionAmount ?? 0,
        transactionTypes: sourceRules?.firstBillPayment?.transactionTypes ?? [],
      },
      transactionVolumeTiers: {
        th1: {
          isActive: sourceRules?.transactionVolumeTiers?.th1?.isActive ?? false,
          targetVolume: sourceRules?.transactionVolumeTiers?.th1?.targetVolume ?? 0,
          rewardAmount: sourceRules?.transactionVolumeTiers?.th1?.rewardAmount ?? 0,
        },
        th2: {
          isActive: sourceRules?.transactionVolumeTiers?.th2?.isActive ?? false,
          targetVolume: sourceRules?.transactionVolumeTiers?.th2?.targetVolume ?? 0,
          rewardAmount: sourceRules?.transactionVolumeTiers?.th2?.rewardAmount ?? 0,
        },
        th3: {
          isActive: sourceRules?.transactionVolumeTiers?.th3?.isActive ?? false,
          targetVolume: sourceRules?.transactionVolumeTiers?.th3?.targetVolume ?? 0,
          rewardAmount: sourceRules?.transactionVolumeTiers?.th3?.rewardAmount ?? 0,
        },
      },
      kycCompletion: {
        isActive: sourceRules?.kycCompletion?.isActive ?? false,
        rewardAmount: sourceRules?.kycCompletion?.rewardAmount ?? 0,
      },
      refereeFirstTransaction: {
        isActive: sourceRules?.refereeFirstTransaction?.isActive ?? false,
        discountPercentage: sourceRules?.refereeFirstTransaction?.discountPercentage ?? 10,
        cap: sourceRules?.refereeFirstTransaction?.cap ?? 200,
        minTransactionAmount: sourceRules?.refereeFirstTransaction?.minTransactionAmount ?? 0,
        expiryDays: sourceRules?.refereeFirstTransaction?.expiryDays ?? 0,
      },
    },
    influencerSocials: {
      instagram: formData?.influencerSocials?.instagram || "",
      tiktok: formData?.influencerSocials?.tiktok || "",
      youtube: formData?.influencerSocials?.youtube || "",
      twitter: formData?.influencerSocials?.twitter || "",
      facebook: formData?.influencerSocials?.facebook || "",
      other: formData?.influencerSocials?.other || "",
      notes: formData?.influencerSocials?.notes || "",
    },
  };
};

const RuleCard = ({ ruleKey, label, register, errors, watch }) => {
  const isActive = watch(`influencerRules.${ruleKey}.isActive`);

  return (
    <div
      style={{
        border: "1px solid #e5e9f2",
        borderRadius: "6px",
        padding: "12px 16px",
        marginBottom: "12px",
        background: isActive ? "#f6f8ff" : "#fafafa",
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <label className="form-label mb-0" style={{ fontWeight: 600, fontSize: "13px" }}>
          {label}
        </label>
        <div className="form-check form-switch">
          <input
            className="form-check-input"
            type="checkbox"
            id={`${ruleKey}-active`}
            {...register(`influencerRules.${ruleKey}.isActive`)}
          />
          <label className="form-check-label" htmlFor={`${ruleKey}-active`}>
            {isActive ? "Active" : "Inactive"}
          </label>
        </div>
      </div>

      <div className="row g-2">
        <div className="col-12">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Reward Amount (₦)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            className={`form-control form-control-sm ${
              errors?.influencerRules?.[ruleKey]?.rewardAmount ? "is-invalid" : ""
            }`}
            {...register(`influencerRules.${ruleKey}.rewardAmount`, {
              valueAsNumber: true,
              min: { value: 0, message: "Must be ≥ 0" },
            })}
          />
        </div>
      </div>
    </div>
  );
};

const FirstBillPaymentCard = ({ register, errors, watch, control }) => {
  const isActive = watch("influencerRules.firstBillPayment.isActive");

  return (
    <div
      style={{
        border: "1px solid #e5e9f2",
        borderRadius: "6px",
        padding: "12px 16px",
        marginBottom: "12px",
        background: isActive ? "#f6f8ff" : "#fafafa",
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div>
          <label className="form-label mb-0" style={{ fontWeight: 600, fontSize: "13px" }}>
            First Bill Payment Bonus
          </label>
          <div style={{ fontSize: "11px", color: "#64748b" }}>
            Triggers only on successful bill payments (excludes deposits & withdrawals).
          </div>
        </div>
        <div className="form-check form-switch ms-2">
          <input
            className="form-check-input"
            type="checkbox"
            id="firstBillPayment-active"
            {...register("influencerRules.firstBillPayment.isActive")}
          />
          <label className="form-check-label" htmlFor="firstBillPayment-active">
            {isActive ? "Active" : "Inactive"}
          </label>
        </div>
      </div>

      <div className="row g-2">
        <div className="col-6">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Reward Amount (₦)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            className={`form-control form-control-sm ${
              errors?.influencerRules?.firstBillPayment?.rewardAmount ? "is-invalid" : ""
            }`}
            {...register("influencerRules.firstBillPayment.rewardAmount", {
              valueAsNumber: true,
              min: { value: 0, message: "Must be ≥ 0" },
            })}
          />
        </div>

        <div className="col-6">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Min Transaction Amount (₦)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="0 (Any amount)"
            className="form-control form-control-sm"
            {...register("influencerRules.firstBillPayment.minTransactionAmount", {
              valueAsNumber: true,
              min: { value: 0, message: "Must be ≥ 0" },
            })}
          />
        </div>

        <div className="col-12 mt-2">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Allowed Bill Types (leave empty for any bill payment)
          </label>
          <Controller
            name="influencerRules.firstBillPayment.transactionTypes"
            control={control}
            render={({ field }) => (
              <RSelect
                isMulti
                options={BILL_PAYMENT_TYPE_OPTIONS}
                value={BILL_PAYMENT_TYPE_OPTIONS.filter((opt) =>
                  (field.value || []).includes(opt.value),
                )}
                onChange={(selected) =>
                  field.onChange((selected || []).map((item) => item.value))
                }
                placeholder="Any bill payment type..."
              />
            )}
          />
        </div>
      </div>
    </div>
  );
};

const VolumeTiersCard = ({ register, watch }) => {
  const th1 = watch("influencerRules.transactionVolumeTiers.th1");
  const th2 = watch("influencerRules.transactionVolumeTiers.th2");
  const th3 = watch("influencerRules.transactionVolumeTiers.th3");

  const tierList = [
    { key: "th1", label: "Threshold 1 (TH1)", data: th1 },
    { key: "th2", label: "Threshold 2 (TH2 > TH1)", data: th2 },
    { key: "th3", label: "Threshold 3 (TH3 > TH2)", data: th3 },
  ];

  return (
    <div
      style={{
        border: "1px solid #e5e9f2",
        borderRadius: "6px",
        padding: "12px 16px",
        marginBottom: "12px",
        background: "#ffffff",
      }}
    >
      <div className="mb-2">
        <label className="form-label mb-0" style={{ fontWeight: 600, fontSize: "13px" }}>
          Cumulative Bill-Payment Volume Thresholds (TH1, TH2, TH3)
        </label>
        <div style={{ fontSize: "11px", color: "#64748b" }}>
          Only successful bill payments count (deposits & withdrawals excluded). Each tier can be toggled independently; TH2 &gt; TH1 and TH3 &gt; TH2.
        </div>
      </div>

      {tierList.map(({ key, label, data }) => (
        <div
          key={key}
          style={{
            border: "1px solid #e5e9f2",
            borderRadius: "6px",
            padding: "10px 12px",
            marginBottom: "8px",
            background: data?.isActive ? "#f6f8ff" : "#fafafa",
          }}
        >
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span style={{ fontWeight: 600, fontSize: "12px" }}>{label}</span>
            <div className="form-check form-switch">
              <input
                className="form-check-input"
                type="checkbox"
                id={`tier-${key}-active`}
                {...register(`influencerRules.transactionVolumeTiers.${key}.isActive`)}
              />
              <label className="form-check-label" htmlFor={`tier-${key}-active`}>
                {data?.isActive ? "Active" : "Disabled"}
              </label>
            </div>
          </div>

          <div className="row g-2">
            <div className="col-6">
              <label className="form-label" style={{ fontSize: "11px" }}>
                Target Cumulative Volume (₦)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="e.g. 5000"
                className="form-control form-control-sm"
                {...register(`influencerRules.transactionVolumeTiers.${key}.targetVolume`, {
                  valueAsNumber: true,
                })}
              />
            </div>
            <div className="col-6">
              <label className="form-label" style={{ fontSize: "11px" }}>
                Reward Amount (₦)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 40"
                className="form-control form-control-sm"
                {...register(`influencerRules.transactionVolumeTiers.${key}.rewardAmount`, {
                  valueAsNumber: true,
                })}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const RefereeRuleCard = ({ register, errors, watch }) => {
  const isActive = watch("influencerRules.refereeFirstTransaction.isActive");

  return (
    <div
      style={{
        border: "1px solid #c7d2fe",
        borderRadius: "6px",
        padding: "12px 16px",
        marginBottom: "12px",
        background: isActive ? "#eff6ff" : "#fafafa",
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-1">
        <div>
          <label className="form-label mb-0" style={{ fontWeight: 600, fontSize: "13px", color: "#1e3a8a" }}>
            🎁 Referee First-Transaction Welcome Offer
          </label>
          <div style={{ fontSize: "11px", color: "#64748b" }}>
            Credited to the referred user&apos;s non-withdrawable Bonus Balance on their first qualifying bill payment.
          </div>
        </div>
        <div className="form-check form-switch ms-2">
          <input
            className="form-check-input"
            type="checkbox"
            id="refereeFirstTransaction-active"
            {...register("influencerRules.refereeFirstTransaction.isActive")}
          />
          <label className="form-check-label" htmlFor="refereeFirstTransaction-active">
            {isActive ? "Active" : "Inactive"}
          </label>
        </div>
      </div>

      <div className="row g-2 mt-1">
        <div className="col-6 col-md-3">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Cashback (%)
          </label>
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            placeholder="10"
            className={`form-control form-control-sm ${
              errors?.influencerRules?.refereeFirstTransaction?.discountPercentage ? "is-invalid" : ""
            }`}
            {...register("influencerRules.refereeFirstTransaction.discountPercentage", {
              valueAsNumber: true,
              min: { value: 1, message: "Min 1%" },
              max: { value: 100, message: "Max 100%" },
            })}
          />
        </div>

        <div className="col-6 col-md-3">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Max Cap (₦)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="200"
            className="form-control form-control-sm"
            {...register("influencerRules.refereeFirstTransaction.cap", {
              valueAsNumber: true,
            })}
          />
        </div>

        <div className="col-6 col-md-3">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Min Txn Value (₦)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="0"
            className="form-control form-control-sm"
            {...register("influencerRules.refereeFirstTransaction.minTransactionAmount", {
              valueAsNumber: true,
            })}
          />
        </div>

        <div className="col-6 col-md-3">
          <label className="form-label" style={{ fontSize: "12px" }}>
            Offer Expiry (Days)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            placeholder="0 (No expiry)"
            className="form-control form-control-sm"
            {...register("influencerRules.refereeFirstTransaction.expiryDays", {
              valueAsNumber: true,
            })}
          />
        </div>
      </div>
    </div>
  );
};

const InfluencerSocialsCard = ({ register }) => (
  <div
    style={{
      border: "1px solid #e5e9f2",
      borderRadius: "6px",
      padding: "12px 16px",
      background: "#ffffff",
    }}
  >
    <label className="form-label mb-1" style={{ fontWeight: 600, fontSize: "13px" }}>
      Social Pages &amp; Content Monitoring Links (Optional)
    </label>
    <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "10px" }}>
      Store the influencer&apos;s submitted social handles / page URLs from the onboarding form.
    </div>
    <div className="row g-2">
      <div className="col-6">
        <input
          type="text"
          placeholder="Instagram handle / URL"
          className="form-control form-control-sm"
          {...register("influencerSocials.instagram")}
        />
      </div>
      <div className="col-6">
        <input
          type="text"
          placeholder="TikTok handle / URL"
          className="form-control form-control-sm"
          {...register("influencerSocials.tiktok")}
        />
      </div>
      <div className="col-6">
        <input
          type="text"
          placeholder="YouTube channel URL"
          className="form-control form-control-sm"
          {...register("influencerSocials.youtube")}
        />
      </div>
      <div className="col-6">
        <input
          type="text"
          placeholder="X / Twitter handle / URL"
          className="form-control form-control-sm"
          {...register("influencerSocials.twitter")}
        />
      </div>
      <div className="col-6">
        <input
          type="text"
          placeholder="Facebook page URL"
          className="form-control form-control-sm"
          {...register("influencerSocials.facebook")}
        />
      </div>
      <div className="col-6">
        <input
          type="text"
          placeholder="Other link / Telegram / WhatsApp"
          className="form-control form-control-sm"
          {...register("influencerSocials.other")}
        />
      </div>
      <div className="col-12">
        <input
          type="text"
          placeholder="Monitoring notes (e.g. campaign agreement date, niche)"
          className="form-control form-control-sm"
          {...register("influencerSocials.notes")}
        />
      </div>
    </div>
  </div>
);

const UserTypeModal = ({ modal, closeModal, onSubmit, formData }) => {
  const {
    register,
    handleSubmit,
    watch,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: getDefaultValues(formData),
  });

  const selectedType = watch("userType");
  const isInfluencerType = INFLUENCER_TYPES.includes(selectedType);

  useEffect(() => {
    if (formData) {
      reset(getDefaultValues(formData));
    }
  }, [formData, reset]);

  const toNum = (val, fallback = 0) => {
    const n = Number(val);
    return Number.isNaN(n) ? fallback : n;
  };

  const handleFormSubmit = (data) => {
    const payload = {
      userType: data.userType,
    };

    if (INFLUENCER_TYPES.includes(data.userType)) {
      const rules = data.influencerRules || {};
      const tiers = rules.transactionVolumeTiers || {};

      const th1 = {
        isActive: Boolean(tiers.th1?.isActive),
        targetVolume: toNum(tiers.th1?.targetVolume, 0),
        rewardAmount: toNum(tiers.th1?.rewardAmount, 0),
      };
      const th2 = {
        isActive: Boolean(tiers.th2?.isActive),
        targetVolume: toNum(tiers.th2?.targetVolume, 0),
        rewardAmount: toNum(tiers.th2?.rewardAmount, 0),
      };
      const th3 = {
        isActive: Boolean(tiers.th3?.isActive),
        targetVolume: toNum(tiers.th3?.targetVolume, 0),
        rewardAmount: toNum(tiers.th3?.rewardAmount, 0),
      };

      if (th2.isActive && (th1.isActive || th1.targetVolume > 0) && th2.targetVolume <= th1.targetVolume) {
        toast.error("Threshold 2 target volume must be greater than Threshold 1");
        return;
      }
      if (th3.isActive && (th2.isActive || th2.targetVolume > 0) && th3.targetVolume <= th2.targetVolume) {
        toast.error("Threshold 3 target volume must be greater than Threshold 2");
        return;
      }
      if (th3.isActive && !th2.isActive && (th1.isActive || th1.targetVolume > 0) && th3.targetVolume <= th1.targetVolume) {
        toast.error("Threshold 3 target volume must be greater than Threshold 1");
        return;
      }

      payload.influencerRules = {
        accountCompletion: {
          isActive: Boolean(rules.accountCompletion?.isActive),
          rewardAmount: toNum(rules.accountCompletion?.rewardAmount, 0),
        },
        firstBillPayment: {
          isActive: Boolean(rules.firstBillPayment?.isActive),
          rewardAmount: toNum(rules.firstBillPayment?.rewardAmount, 0),
          minTransactionAmount: toNum(rules.firstBillPayment?.minTransactionAmount, 0),
          transactionTypes: Array.isArray(rules.firstBillPayment?.transactionTypes)
            ? rules.firstBillPayment.transactionTypes
            : [],
        },
        transactionVolumeTiers: { th1, th2, th3 },
        kycCompletion: {
          isActive: Boolean(rules.kycCompletion?.isActive),
          rewardAmount: toNum(rules.kycCompletion?.rewardAmount, 0),
        },
        refereeFirstTransaction: {
          isActive: Boolean(rules.refereeFirstTransaction?.isActive),
          discountPercentage: toNum(rules.refereeFirstTransaction?.discountPercentage, 10),
          cap: toNum(rules.refereeFirstTransaction?.cap, 200),
          minTransactionAmount: toNum(rules.refereeFirstTransaction?.minTransactionAmount, 0),
          expiryDays: Math.max(0, Math.floor(toNum(rules.refereeFirstTransaction?.expiryDays, 0))),
        },
      };

      payload.influencerSocials = data.influencerSocials || {};
    }

    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={modal}
      toggle={() => closeModal()}
      className="modal-dialog-centered"
      size="lg"
    >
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
          <h5 className="title">Update User Type</h5>
          <p className="text-soft" style={{ fontSize: "13px", marginBottom: "20px" }}>
            Select the user type. For influencer types, configure earning rules, referee welcome offer, and social pages.
          </p>

          <Form className="row gy-4" onSubmit={handleSubmit(handleFormSubmit)}>
            <Col md="12">
              <div className="form-group">
                <label className="form-label">User Type</label>
                <div className="form-control-wrap">
                  <Controller
                    name="userType"
                    control={control}
                    rules={{ required: "User type is required" }}
                    render={({ field }) => (
                      <RSelect
                        options={USER_TYPE_OPTIONS}
                        value={USER_TYPE_OPTIONS.find((o) => o.value === field.value) || null}
                        onChange={(selected) => field.onChange(selected?.value)}
                      />
                    )}
                  />
                  {errors.userType && (
                    <span className="invalid">{errors.userType.message}</span>
                  )}
                </div>
              </div>
            </Col>

            {isInfluencerType && (
              <Col md="12">
                <div
                  style={{
                    background: "#f0f3ff",
                    borderRadius: "8px",
                    padding: "16px",
                    border: "1px solid #d0d9f7",
                  }}
                >
                  <h6
                    style={{
                      fontWeight: 700,
                      fontSize: "13px",
                      marginBottom: "8px",
                      color: "#364a63",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    Influencer Reward Rules
                  </h6>

                  {INFLUENCER_TYPES.includes(formData?.userType) && (
                    <div
                      className="alert alert-warning py-2 px-3 mb-3"
                      style={{ fontSize: "12px" }}
                    >
                      <strong>Next-Week Rule Policy:</strong> Edits to an active influencer&apos;s rules are saved as{" "}
                      <strong>Pending</strong> and take effect automatically after the current closed-week batch is released.
                      {formData?.pendingInfluencerRules && (
                        <div className="mt-1 text-dark">
                          Currently editing queued <strong>Pending Rules</strong>.
                        </div>
                      )}
                    </div>
                  )}

                  <RuleCard
                    ruleKey="accountCompletion"
                    label="Account Completion Bonus"
                    register={register}
                    errors={errors}
                    watch={watch}
                  />

                  <FirstBillPaymentCard
                    register={register}
                    errors={errors}
                    watch={watch}
                    control={control}
                  />

                  <VolumeTiersCard register={register} watch={watch} />

                  <RuleCard
                    ruleKey="kycCompletion"
                    label="KYC Completion Bonus"
                    register={register}
                    errors={errors}
                    watch={watch}
                  />

                  <RefereeRuleCard
                    register={register}
                    errors={errors}
                    watch={watch}
                  />

                  <InfluencerSocialsCard register={register} />
                </div>
              </Col>
            )}

            <Col size="12">
              <ul className="align-center flex-wrap flex-sm-nowrap gx-4 gy-2">
                <li>
                  <Button color="primary" size="md" type="submit">
                    Update User Type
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
      </ModalBody>
    </Modal>
  );
};

export default UserTypeModal;
