const menu = [
  {
    heading: "Welcome",
    show: "all",
    // show: ["dashboard", "crypto-transactions", "giftcard-transactions", "wallet-transactions", "transactions"],
  },
  {
    icon: "dashboard-fill",
    text: "Dashboard",
    link: "/",
    permission: "all",
  },
  {
    icon: "pie",
    text: "Analytics",
    permission: "all",
    subMenu: [
      {
        text: "Service Comparison",
        link: "/analytics",
        permission: "all",
      },
      {
        text: "Data Product Analytics",
        link: "/analytics/data-products",
        permission: "all",
      },
      {
        text: "Cohort Retention",
        link: "/analytics/cohorts",
        permission: "all",
      },
      {
        text: "Signup Trends",
        link: "/analytics/signup-trends",
        permission: "all",
      },
      {
        text: "User Activity",
        link: "/analytics/user-activity",
        permission: "all",
      },
      {
        text: "User Funnel & Insights",
        link: "/analytics/user-insights",
        permission: "all",
      },
    ],
  },
  {
    icon: "invest",
    text: "Treasury & Ledger",
    link: "/treasury",
    permission: "all", // This will be protected by route anyway, but we show it to all and let route handle it, or we could use permission: "dashboard.view"
  },
  // {
  //   icon: "sign-btc-alt",
  //   text: "Assets Transactions",
  //   permission: "crypto.view",
  //   subMenu: [
  //     {
  //       text: "All",
  //       link: "/assets/all",
  //       permission: "all",
  //     },
  //     {
  //       text: "Buy",
  //       link: "/assets/buy",
  //       permission: "all",
  //     },
  //     {
  //       text: "Sell",
  //       link: "/assets/sell",
  //       permission: "all",
  //     },
  //   ],
  // },
  // {
  //   icon: "cc-jcb",
  //   text: "Giftcard Transactions",
  //   permission: "giftcards.view",
  //   subMenu: [
  //     {
  //       text: "All",
  //       link: "/giftcards/all",
  //       permission: "all",
  //     },
  //     {
  //       text: "Buy",
  //       link: "/giftcards/buy",
  //       permission: "all",
  //     },
  //     {
  //       text: "Sell",
  //       link: "/giftcards/sell",
  //       permission: "all",
  //     },
  //   ],
  // },
  {
    icon: "coins",
    text: "Wallet Transactions",
    permission: "transactions.view",
    // link: "/withdrawals",
    subMenu: [
      {
        text: "All",
        link: "/wallet/all",
        permission: "transactions.view",
      },
      {
        text: "Deposit",
        link: "/wallet/deposit",
        permission: "transactions.view",
      },
      {
        text: "Transfer",
        link: "/wallet/transfer",
        permission: "transactions.view",
      },
      {
        text: "Bonus",
        link: "/wallet/bonus",
        permission: "transactions.view",
      },
      {
        text: "Withdrawal",
        link: "/wallet/withdrawal",
        permission: "transactions.view",
      },
    ],
  },
  {
    icon: "swap",
    text: "Services Transactions",
    permission: "transactions.view",
    // link: "/transactions",
    subMenu: [
      {
        text: "All Transactions",
        link: "/transactions/all",
        permission: "all",
      },

      {
        text: "Airtime Transactions",
        link: "/transactions/airtime",
        permission: "all",
      },
      {
        text: "Airtime To Cash Transactions",
        link: "/transactions/airtime-cash",
        permission: "all",
      },
      {
        text: "Data Transactions",
        link: "/transactions/data",
        permission: "all",
      },
      {
        text: "Airtime EPin Transactions",
        link: "/transactions/airtime-epin",
        permission: "all",
      },
      {
        text: "Data EPin Transactions",
        link: "/transactions/data-epin",
        permission: "all",
      },
      {
        text: "Betting Transactions",
        link: "/transactions/bettings",
        permission: "all",
      },

      {
        text: "Cable TV Transactions",
        link: "/transactions/cable-tv",
        permission: "all",
      },
      {
        text: "Electricity Transactions",
        link: "/transactions/electricity",
        permission: "all",
      },
      {
        text: "Education",
        link: "/transactions/education",
        permission: "all",
      },
      {
        text: "International Airtime",
        link: "/transactions/international-airtime",
        permission: "all",
      },
      {
        text: "International Data",
        link: "/transactions/international-data",
        permission: "all",
      },

      // {
      //   text: "Services Transactions",
      //   link: "/transactions/services",
      //   permission: "all",
      // },
    ],
  },

  // {
  //   icon: "invest",
  //   text: "Requests",
  //   permission: "all",
  //   link: "/withdrawals",
  //   subMenu: [
  //     {
  //       text: "Deposit Requests",
  //       link: "/requests/deposit",
  //       permission: "all",
  //     },
  //     {
  //       text: "Withdrawal Requests",
  //       link: "/requests/withdrawal",
  //       permission: "all",
  //     },
  //   ],
  // },

  {
    heading: "Manage Users",
    show: "all",
    // show: ["users", "admins", "roles"],
  },
  {
    icon: "users-fill",
    text: "Users",
    link: "/user-management",
    permission: "users.view",
  },
  {
    icon: "shield-check",
    text: "KYC Management",
    permission: "all",
    subMenu: [
      {
        text: "KYC Verifications",
        link: "/kyc-verifications",
        permission: "users.view",
      },
      {
        text: "Tiers & Limits",
        link: "/kyc-tiers",
        permission: "all",
      },
    ],
  },
  {
    icon: "user-alt-fill",
    text: "Admin",
    link: "/admin-management",
    permission: "admin.view",
  },
  {
    icon: "layers-fill",
    text: "Roles",
    link: "/roles-management",
    permission: "roles.view",
  },
  // {
  //   icon: "user-list-fill",
  //   text: "Referrals",
  //   link: "/referral-management",
  //   permission: "all",
  // },

  {
    heading: "Rewards & Engagement",
    show: "all",
  },
  {
    icon: "award-fill",
    text: "Activity Rewards",
    link: "/activity-rewards",
    permission: "all",
  },
  {
    icon: "trophy-fill",
    text: "Leaderboard & Leagues",
    link: "/leaderboard",
    permission: "all",
  },
  {
    icon: "curve-down-right",
    text: "Spin & Win Rewards",
    link: "/spin-rewards",
    permission: "all",
  },

  {
    heading: "Support & Help Desk",
    show: "all",
  },
  {
    icon: "help-alt",
    text: "Customer Support",
    link: "/support-desk",
    permission: "all",
    subMenu: [
      {
        text: "Live Chat Desk",
        link: "/support-desk",
        permission: "all",
      },
      {
        text: "Ticket Queue",
        link: "/support-desk/queue",
        permission: "all",
      },
      {
        text: "Provider Outages",
        link: "/support-desk/outages",
        permission: "all",
      },
    ],
  },

  {
    heading: "New & updates",
    show: "all",
    // show: ["alerts", "announcement", "faqs", "referral-terms", "all"],
  },
  {
    icon: "send-alt",
    text: "Email Campaigns",
    link: "/email-campaigns",
    permission: "all",
  },
  {
    icon: "inbox-fill",
    text: "Announcements",
    permission: "alerts.view",
    subMenu: [
      {
        text: "Broadcasts & Schedules",
        link: "/announcement",
        permission: "alerts.view",
      },
      {
        text: "In-App Notifications",
        link: "/in-app-notifications",
        permission: "alerts.view",
      },
    ],
  },
  {
    icon: "view-x7",
    text: "Banners",
    link: "/banners",
    permission: "banners.view",
  },
  {
    icon: "question",
    text: "FAQ",
    permission: "faqs.view",
    subMenu: [
      {
        text: "FAQ Categories",
        link: "/faq-categories",
        permission: "faqs_categories.view",
      },
      {
        text: "FAQs",
        link: "/faqs",
        permission: "faqs.view",
      },
    ],
  },
  // {
  //   icon: "mobile",
  //   text: "App Version",
  //   link: "/app-version",
  //   permission: "all",
  // },

  {
    icon: "notes",
    text: "Referral Terms",
    link: "/referral-terms",
    permission: "referral_terms.view",
  },

  {
    heading: "configuration",
    show: "all",
    // show: ["providers", "services", "route-actions"],
  },
  // {
  //   icon: "cc-jcb",
  //   text: "Giftcard Management",
  //   permission: "giftcards.view",
  //   subMenu: [
  //     {
  //       text: "Categories",
  //       link: "/giftcard-categories",
  //       permission: "all",
  //     },
  //     {
  //       text: "Products",
  //       link: "/giftcard-products",
  //       permission: "all",
  //     },
  //   ],
  // },
  // {
  //   icon: "sign-btc-alt",
  //   text: "Crypto",
  //   permission: "crypto.view",
  //   subMenu: [
  //     {
  //       text: "Networks",
  //       link: "/crypto-networks",
  //       permission: "all",
  //     },
  //     {
  //       text: "Assets",
  //       link: "/crypto-assets",
  //       permission: "all",
  //     },
  //     // {
  //     //   text: "Currencies",
  //     //   link: "/crypto-currencies",
  //     //   permission: "manage_currencies",
  //     // },
  //   ],
  // },
  // {
  //   icon: "wallet",
  //   text: "System bank account",
  //   link: "/system-bank-account",
  //   permission: "all",
  // },
  {
    icon: "rss",
    text: "Service Providers",
    link: "/service-providers",
    permission: "system.manage_providers",
  },
  {
    icon: "shield-star-fill",
    text: "Service Types",
    link: "/service-types",
    permission: "system.manage_services",
  },
  {
    icon: "network",
    text: "Services",
    link: "/services",
    permission: "system.manage_services",
  },
  {
    icon: "percent",
    text: "Cashbacks",
    link: "/settings/cashbacks",
    permission: "system.manage_services",
  },
  {
    icon: "bag",
    text: "Products",
    link: "/products",
    permission: "system.manage_products",
  },
  // {
  //   icon: "bag",
  //   text: "Manual Products",
  //   link: "/manual-products",
  //   permission: "services",
  // },
  {
    heading: "preferences",
    show: ["all"],
  },
  // {
  //   icon: "account-setting",
  //   text: "Account",
  //   link: "/account settings",
  // },
  {
    icon: "opt-alt-fill",
    text: "Settings",
    link: "/settings",
    permission: "all",
  },
];
export default menu;
