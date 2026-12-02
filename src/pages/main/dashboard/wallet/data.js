export const WalletFilterOptions = [
  {
    name: "status",
    options: [
      { value: "", label: "All" },
      { value: "success", label: "Successful" },
      { value: "pending", label: "Pending" },
      { value: "reversed", label: "Reversed" },
      { value: "failed", label: "Failed" },
    ],
  },
];

export const UserWalletFilterOptions = [
  ...WalletFilterOptions,
  {
    name: "type",
    label: "Type",
    options: [
      { value: "", label: "All Types" },
      { value: "deposit", label: "Deposit" },
      { value: "withdrawal", label: "Withdrawal" },
      { value: "wallet_credit", label: "Wallet Credit" },
      { value: "wallet_debit", label: "Wallet Debit" },
      { value: "wallet_transfer", label: "Wallet Transfer" },
    ],
  },
];
