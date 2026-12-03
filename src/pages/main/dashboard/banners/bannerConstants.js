export const BANNER_TYPES = [
  { value: "promotional", label: "Promotional", color: "primary" },
  { value: "announcement", label: "Announcement", color: "info" },
  { value: "service_update", label: "Service Update", color: "warning" },
  { value: "educational", label: "Educational", color: "secondary" },
  { value: "feature_highlight", label: "Feature Highlight", color: "indigo" },
  { value: "referral", label: "Referral", color: "success" },
  { value: "cashback", label: "Cashback / Reward", color: "danger" },
];

export const BANNER_PRIORITIES = [
  { value: "low", label: "Low", color: "secondary" },
  { value: "normal", label: "Normal", color: "info" },
  { value: "high", label: "High", color: "warning" },
  { value: "critical", label: "Critical", color: "danger" },
];

export const BANNER_STATUSES = [
  { value: "draft", label: "Draft", color: "secondary" },
  { value: "published", label: "Published", color: "success" },
  { value: "archived", label: "Archived", color: "warning" },
];

export const BANNER_DISPLAY_MODES = [
  {
    value: "image_only",
    label: "Image Only",
    hint: "Clean artwork banner — ideal when text/offer is already designed inside the image.",
  },
  {
    value: "text_overlay",
    label: "Text Overlay",
    hint: "Renders heading, description, and CTA button over the image or a solid theme background.",
  },
];

export const BANNER_FREQUENCIES = [
  { value: "always", label: "Always" },
  { value: "once_per_session", label: "Once per session" },
  { value: "once_per_user", label: "Once per user" },
  { value: "daily", label: "Daily" },
];

export const BANNER_CTA_ACTIONS = [
  { value: "none", label: "No Action (Display Only)" },
  { value: "airtime", label: "Airtime Purchase" },
  { value: "data", label: "Data Purchase" },
  { value: "electricity", label: "Electricity Payment" },
  { value: "cable_tv", label: "Cable TV Subscription" },
  { value: "betting", label: "Betting Top-up" },
  { value: "epin", label: "Education E-PIN" },
  { value: "smm", label: "Social Boost (SMM)" },
  { value: "airtime_cash", label: "Airtime to Cash" },
  { value: "wallet_fund", label: "Wallet Funding (Add Funds)" },
  { value: "wallet_transfer", label: "Wallet Transfer" },
  { value: "wallet_withdraw", label: "Withdraw Funds" },
  { value: "transactions", label: "Transaction History" },
  { value: "referral", label: "Referral / Affiliate" },
  { value: "kyc", label: "KYC Verification" },
  { value: "leaderboard", label: "Leaderboard" },
  { value: "rewards", label: "Spin & Rewards" },
  { value: "internal_route", label: "Custom Internal Route" },
  { value: "external_url", label: "External URL" },
];

export const BANNER_PLACEMENTS = [
  { value: "dashboard", label: "Dashboard (Home)" },
  { value: "wallet", label: "Wallet / Add Funds" },
  { value: "transactions", label: "Transactions History" },
  { value: "airtime", label: "Airtime" },
  { value: "data", label: "Data" },
  { value: "electricity", label: "Electricity" },
  { value: "cable_tv", label: "Cable TV" },
  { value: "betting", label: "Betting" },
  { value: "epin", label: "Education E-PIN" },
  { value: "smm", label: "Social Boost (SMM)" },
  { value: "airtime_cash", label: "Airtime to Cash" },
  { value: "referral", label: "Referral / Affiliate" },
  { value: "rewards", label: "Rewards" },
];

export const BANNER_AUDIENCES = [
  { value: "all", label: "All Users" },
  { value: "new_users", label: "New Users (<= 14 days)" },
  { value: "existing_users", label: "Existing Users (> 14 days)" },
  { value: "kyc_unverified", label: "Unverified KYC Users" },
  { value: "kyc_verified", label: "Verified KYC Users" },
];

export const BANNER_USER_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "influencer", label: "Influencer" },
  { value: "micro-influencer", label: "Micro-Influencer" },
  { value: "vendor", label: "Vendor" },
];

export const BANNER_KYC_TIERS = [
  { value: 1, label: "Tier 1" },
  { value: 2, label: "Tier 2" },
  { value: 3, label: "Tier 3" },
];

export const getLabel = (options, value, fallback = "—") => {
  return options.find((opt) => opt.value === value)?.label || fallback;
};

export const getBadgeColor = (options, value, fallback = "secondary") => {
  return options.find((opt) => opt.value === value)?.color || fallback;
};
