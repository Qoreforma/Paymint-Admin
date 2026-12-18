import BACKEND_URLS from "../urls";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { instance } from "../httpConfig";
import { toast } from "react-hot-toast";

export const useGetAllUsers = (
  currentPage = 1,
  size = 100,
  search = "",
  status = "",
  sortBy = "",
  sortOrder = "",
  startDate = "",
  endDate = "",
  period = "",
  userType = "",
  bvnVerified = "",
  versionFilter = "",
  includeDeleted = "",
  qualityFilter = "",
  kycTier = "",
  tier3Status = "",
) => {
  const params = new URLSearchParams();
  if (currentPage) params.append("page", currentPage);
  if (size) params.append("limit", size);
  if (search) params.append("search", search);
  if (status) params.append("status", status);
  if (sortBy) params.append("sortBy", sortBy);
  if (sortOrder) params.append("sortOrder", sortOrder);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  if (period && period !== "all") params.append("period", period);
  if (userType) params.append("userType", userType);
  if (bvnVerified) params.append("bvnVerified", bvnVerified);
  if (versionFilter) params.append("versionFilter", versionFilter);
  if (includeDeleted) params.append("includeDeleted", includeDeleted);
  if (qualityFilter) params.append("qualityFilter", qualityFilter);
  if (kycTier) params.append("kycTier", kycTier);
  if (tier3Status) params.append("tier3Status", tier3Status);

  const queryString = params.toString();

  return useQuery(
    [
      "getAllUsers",
      currentPage,
      size,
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
    ],
    async () => {
      const request = await instance
        .get(`${BACKEND_URLS.users}?${queryString}`)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      return request;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useGetSingleUser = (id) => {
  return useQuery(
    ["getSingleUser", id],
    async () => {
      const request = await instance
        .get(BACKEND_URLS.users + `/${id}?include=relations`)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      //   console.log(request);
      return request;
    },
    {
      enabled: Boolean(id),
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useGetUserWalletTransactions = (
  userId,
  page = 1,
  limit = 100,
  filters = {},
  options = {},
) => {
  const { status = "", search = "", type = "", provider = "", startDate = "", endDate = "" } = filters;
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("limit", limit);
  if (status) params.append("status", status);
  if (search) params.append("search", search);
  if (type) params.append("type", type);
  if (provider) params.append("provider", provider);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);

  const queryString = params.toString();

  return useQuery(
    ["getUserWalletTransactions", userId, page, limit, status, search, type, provider, startDate, endDate],
    async () => {
      const request = await instance
        .get(`${BACKEND_URLS.users}/${userId}/wallet-transactions?${queryString}`)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      return request;
    },
    {
      enabled: options.enabled ?? Boolean(userId),
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useGetUserServiceTransactions = (
  userId,
  page = 1,
  limit = 100,
  filters = {},
  options = {},
) => {
  const { status = "", search = "", type = "", provider = "", channel = "", service = "", startDate = "", endDate = "" } = filters;
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("limit", limit);
  if (status) params.append("status", status);
  if (search) params.append("search", search);
  if (type) params.append("type", type);
  if (provider) params.append("provider", provider);
  if (channel) params.append("channel", channel);
  if (service) params.append("service", service);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);

  const queryString = params.toString();

  return useQuery(
    ["getUserServiceTransactions", userId, page, limit, status, search, type, provider, channel, service, startDate, endDate],
    async () => {
      const request = await instance
        .get(`${BACKEND_URLS.users}/${userId}/service-transactions?${queryString}`)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      return request;
    },
    {
      enabled: options.enabled ?? Boolean(userId),
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useUpdateUserStatus = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${id}/status`, data)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: "User status updated",
          loading: "Please wait...",
          error: (err) => err?.response?.data?.message || "Failed to update user status",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      ),
    {
      onSuccess: (data) => {
        // console.log(data);
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};

export const useUpdateWithdrawalRestriction = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) => {
      const targetId = data?.userId || id;
      return toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${targetId}/withdrawal-restriction`, {
            disabled: Boolean(data?.disabled),
            ...(data?.reason !== undefined ? { reason: data.reason } : {}),
          })
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: (res) => res?.message || "Withdrawal restriction updated",
          loading: "Updating restriction...",
          error: (err) => err?.response?.data?.message || "Failed to update withdrawal restriction",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      );
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};

export const useRestrictUser = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${id}/restrict`)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: "User restricted",
          loading: "Please wait...",
          error: (e) => e?.response?.data?.message,
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};

export const useBlacklistUser = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${id}/toggle-blacklist`)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: "User Status updated",
          // success: `Store status updated.`,
          loading: "Please wait...",
          error: (e) => e?.response?.data?.message,
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};

export const useMarkAsFraud = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${id}/mark-as-fraudulent`)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: "User Status updated",
          // success: `Store status updated.`,
          loading: "Please wait...",
          error: "Something happened",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};

export const useSendWalletOtp = (id) => {
  return useMutation(
    (data) => {
      const targetId = data?.userId || id;
      return toast.promise(
        instance
          .post(BACKEND_URLS.users + `/${targetId}/wallet/send-otp`, {
            amount: Number(data.amount),
            type: data.type,
          })
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: (res) => res?.message || "OTP code sent to your registered email address.",
          loading: "Sending authorization OTP...",
          error: (err) => err?.response?.data?.message || err?.message || "Failed to send OTP",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      );
    },
  );
};

export const useFinanceUser = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) => {
      const targetId = data?.userId || id;
      const targetType = data?.type || "credit";
      return toast.promise(
        instance
          .post(BACKEND_URLS.users + `/${targetId}/wallet/${targetType}`, {
            amount: Number(data.amount),
            type: targetType,
            remark: data.remark,
            otp: data.otp,
          })
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: (res) => res?.message || "Wallet updated successfully",
          loading: "Processing wallet action...",
          error: (err) => err?.response?.data?.message || err?.message || "Operation failed",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      );
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getWalletTransactions"]);
        queryClient.invalidateQueries(["getUserWalletTransactions"]);
      },
    },
  );
};

export const useUpdateUserType = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) => {
      const targetId = data?.targetUserId || id;
      const payload = { ...data };
      delete payload.targetUserId;

      return toast.promise(
        instance
          .put(BACKEND_URLS.users + `/${targetId}/user-type`, payload)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: (data) => data?.message || "User type updated",
          loading: "Please wait...",
          error: (e) => e?.response?.data?.message || "Something happened",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      );
    },
    {
      onSuccess: (data) => {
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["getSingleUser"]);
      },
    },
  );
};


export const useGetUserType = () => {
  return useQuery(
    ["UserTypes"],
    async () => {
      const request = await instance
        .get(BACKEND_URLS.users + "/types/all")
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      //   console.log(request);
      return request;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const getUserOptions = async (currentPage, size, search) => {
  const searchTerm = search ? `&search=${search}` : "";
  const page = `page=${currentPage}`;
  const per_page = `per_page=${size}`;
  const request = await instance
    .get(BACKEND_URLS.users + `?${page}&${per_page}${searchTerm}${statusTerm}`)
    .then((res) => res?.data)
    .catch((err) => {
      throw err;
    });
  //   console.log(request);
  return request;
};

export const useViewUserBVN = (id, setValue) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .post(BACKEND_URLS.users + `/${id}/bvn`, data)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          success: (data) => data?.message || "Successful",
          // success: `Store status updated.`,
          loading: "Please wait...",
          error: (data) => data.response.data.message || "Something happened",
        },
        {
          style: {
            minWidth: "180px",
          },
        },
      ),
    {
      onSuccess: (data) => {
        if (data?.data?.bvn === null) {
          toast.error("User BVN not provided");
        } else {
          setValue(data?.data?.bvn);
        }
      },
    },
  );
};

export const useGetUserStat = (period = "all", startDate = "", endDate = "") => {
  const params = new URLSearchParams();
  if (period && period !== "all") params.append("period", period);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);

  const queryString = params.toString();
  const url = `${BACKEND_URLS.users}/stats${queryString ? `?${queryString}` : ""}`;

  return useQuery(
    ["getUserStat", period, startDate, endDate],
    async () => {
      const request = await instance
        .get(url)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      return request;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useGetUserChartData = (period = "all", startDate = "", endDate = "") => {
  const params = new URLSearchParams();
  if (period && period !== "all") params.append("period", period);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);

  const queryString = params.toString();
  const url = `${BACKEND_URLS.users}/chart${queryString ? `?${queryString}` : ""}`;

  return useQuery(
    ["getUserChartData", period, startDate, endDate],
    async () => {
      const request = await instance
        .get(url)
        .then((res) => res?.data)
        .catch((err) => {
          throw err;
        });
      return request;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useUpdatePreferredProvider = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    async (payload) => {
      try {
        const response = await instance.put(BACKEND_URLS.users + `/${userId}/preferred-provider`, payload);
        return response.data;
      } catch (error) {
        throw error?.response?.data || error;
      }
    },
    {
      onSuccess: (data) => {
        toast.success(data?.message || "Preferred provider updated successfully");
        queryClient.invalidateQueries(["getSingleUser"]);
      },
      onError: (error) => {
        toast.error(error?.message || "An error occurred");
      },
    },
  );
};

export const useReviewInfluencerBonus = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.users}/${userId}/referrals/review`, payload)
          .then((res) => res.data),
        {
          loading: "Updating referral review status...",
          success: (res) => res?.message || "Referral bonus updated",
          error: (err) => err?.response?.data?.message || "Failed to review referral bonus",
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
      },
    },
  );
};

export const useReviewRegularMilestoneBonus = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.users}/${userId}/referrals/regular/review`, payload)
          .then((res) => res.data),
        {
          loading: "Updating milestone review status...",
          success: (res) => res?.message || "Referral milestone updated",
          error: (err) =>
            err?.response?.data?.message || "Failed to review referral milestone",
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
      },
    },
  );
};

export const usePreviewInfluencerBatchRelease = (userId, enabled = false) => {
  return useQuery(
    ["previewInfluencerBatchRelease", userId],
    async () => {
      const response = await instance.get(
        `${BACKEND_URLS.users}/${userId}/referrals/release-preview`,
      );
      return response.data;
    },
    {
      enabled: Boolean(userId && enabled),
      retry: false,
      refetchOnWindowFocus: false,
    },
  );
};

export const useReleaseInfluencerBatch = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.users}/${userId}/referrals/release`, payload || {})
          .then((res) => res.data),
        {
          loading: "Rechecking and releasing closed-week batch...",
          success: (res) =>
            res?.data?.requiresReconfirmation
              ? res?.data?.message || "Rechecked amount changed. Please review and confirm again."
              : res?.message || "Influencer batch released",
          error: (err) =>
            err?.response?.data?.message || "Failed to release influencer batch",
        },
      ),
    {
      onSuccess: (res) => {
        if (res?.data?.requiresReconfirmation && res?.data?.preview) {
          queryClient.setQueryData(["previewInfluencerBatchRelease", userId], {
            ...res,
            data: res.data.preview,
          });
          return;
        }
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["previewInfluencerBatchRelease", userId]);
      },
    },
  );
};

export const useClawbackPaidInfluencerBonus = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.users}/${userId}/referrals/clawback-paid`, payload)
          .then((res) => res.data),
        {
          loading: "Recording post-payout clawback...",
          success: (res) => res?.message || "Post-payout clawback recorded",
          error: (err) =>
            err?.response?.data?.message || "Failed to record clawback",
        },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
      },
    },
  );
};
