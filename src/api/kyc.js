import BACKEND_URLS from "./urls";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { instance } from "./httpConfig";
import { toast } from "react-hot-toast";

// ── KYC Tier Configurations ──────────────────────────────────────────────────

export const useGetKycConfigs = () => {
  return useQuery(
    ["kyc-configs"],
    async () => {
      const res = await instance.get(BACKEND_URLS.kyc.configs);
      return res?.data;
    },
    {
      staleTime: 60000,
      refetchOnWindowFocus: true,
    }
  );
};

export const useUpdateKycConfig = (tier) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(BACKEND_URLS.kyc.updateConfig(tier), data)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          loading: "Updating Tier configuration...",
          success: "Tier configuration updated successfully",
          error: (e) => e?.response?.data?.message || "Failed to update configuration",
        },
        {
          style: {
            minWidth: "220px",
          },
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["kyc-configs"]);
      },
    }
  );
};

// ── Tier 3 Pending Reviews ────────────────────────────────────────────────────

export const useGetPendingTier3Kyc = (page = 1, limit = 20) => {
  return useQuery(
    ["kyc-pending-tier3", page, limit],
    async () => {
      const res = await instance.get(
        `${BACKEND_URLS.kyc.pendingTier3}?page=${page}&limit=${limit}`
      );
      return res?.data;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: true,
      staleTime: 30000,
    }
  );
};

export const useGetPendingTier3KycBadge = (enabled = true) => {
  return useQuery(
    ["kyc-pending-tier3-badge"],
    async () => {
      const res = await instance.get(
        `${BACKEND_URLS.kyc.pendingTier3}?page=1&limit=5`
      );
      return res?.data;
    },
    {
      enabled: Boolean(enabled),
      refetchInterval: 30000,
      refetchOnWindowFocus: true,
      staleTime: 20000,
      retry: 1,
    }
  );
};

export const useGetTier3KycDetails = (userId) => {
  return useQuery(
    ["kyc-tier3-details", userId],
    async () => {
      if (!userId) return null;
      const res = await instance.get(BACKEND_URLS.kyc.tier3Details(userId));
      return res?.data;
    },
    {
      enabled: Boolean(userId),
      refetchOnWindowFocus: false,
    }
  );
};

export const useReviewTier3Kyc = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .post(BACKEND_URLS.kyc.reviewTier3(userId), data)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          loading: "Submitting review...",
          success: (res) => res?.message || "KYC review processed successfully",
          error: (e) => e?.response?.data?.message || "Failed to review KYC submission",
        },
        {
          style: {
            minWidth: "220px",
          },
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["kyc-pending-tier3"]);
        queryClient.invalidateQueries(["kyc-pending-tier3-badge"]);
        queryClient.invalidateQueries(["kyc-tier3-details", userId]);
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
      },
    }
  );
};

// ── Manual Tier Override ──────────────────────────────────────────────────────

export const useOverrideUserKycTier = (userId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .post(BACKEND_URLS.kyc.overrideTier(userId), data)
          .then((res) => res.data)
          .catch((err) => {
            throw err;
          }),
        {
          loading: "Overriding KYC tier...",
          success: "User KYC tier updated successfully",
          error: (e) => e?.response?.data?.message || "Failed to override KYC tier",
        },
        {
          style: {
            minWidth: "220px",
          },
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["kyc-pending-tier3"]);
        queryClient.invalidateQueries(["kyc-pending-tier3-badge"]);
        queryClient.invalidateQueries(["getSingleUser"]);
        queryClient.invalidateQueries(["getAllUsers"]);
        queryClient.invalidateQueries(["kyc-tier3-details", userId]);
      },
    }
  );
};
