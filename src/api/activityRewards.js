import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { instance } from "./httpConfig";
import BACKEND_URLS from "./urls";

// ─── Period Options ──────────────────────────────────────────────────────────

export const useGetActivityRewardPeriods = () => {
  return useQuery(
    ["ActivityRewardPeriods"],
    async () => {
      const res = await instance.get(`${BACKEND_URLS.activityRewards}/periods`);
      return res?.data?.data;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

// ─── Activity Leaderboard & Stats ─────────────────────────────────────────────

export const useGetActivityLeaderboard = (period = "monthly", key) => {
  return useQuery(
    ["ActivityLeaderboard", period, key || "default"],
    async () => {
      const params = { period };
      if (key) params.key = key;

      const res = await instance.get(
        `${BACKEND_URLS.activityRewards}/leaderboard`,
        { params }
      );
      return res?.data?.data;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

// ─── Recalculate On-Demand ───────────────────────────────────────────────────

export const useRecalculateActivityLeaderboard = () => {
  const queryClient = useQueryClient();

  return useMutation(
    ({ period, key }) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.activityRewards}/recalculate`, { period, key })
          .then((res) => res?.data?.data),
        {
          loading: "Recalculating activity leaderboard live from transactions...",
          success: "Leaderboard recalculated successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to recalculate leaderboard",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["ActivityLeaderboard"]);
        queryClient.invalidateQueries(["ActivityRewardPeriods"]);
      },
    }
  );
};

// ─── Preview Disbursement ────────────────────────────────────────────────────

export const usePreviewDisbursement = () => {
  return useMutation(
    (payload) =>
      instance
        .post(`${BACKEND_URLS.activityRewards}/disburse/preview`, payload)
        .then((res) => res?.data?.data),
    {
      onError: (err) => {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to calculate disbursement preview"
        );
      },
    }
  );
};

// ─── Execute Disbursement ────────────────────────────────────────────────────

export const useExecuteDisbursement = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.activityRewards}/disburse`, payload)
          .then((res) => res?.data?.data),
        {
          loading: "Disbursing rewards to winners...",
          success: (data) =>
            `Successfully rewarded ${data?.successfulCount || 0} user(s)!`,
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Disbursement failed",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["ActivityLeaderboard"]);
      },
    }
  );
};

