import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { instance } from "./httpConfig";
import BACKEND_URLS from "./urls";

// ─── Global Configuration & Template ──────────────────────────────────────────

export const useGetLeaderboardConfig = () => {
  return useQuery(
    ["LeaderboardConfig"],
    async () => {
      const res = await instance.get(`${BACKEND_URLS.leaderboard}/config`);
      return res?.data?.data;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

export const useUpdateLeaderboardConfig = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .put(`${BACKEND_URLS.leaderboard}/config`, payload)
          .then((res) => res?.data?.data),
        {
          loading: "Updating leaderboard template configuration...",
          success:
            "Configuration updated successfully! Changes take up to 30s to propagate to payment paths.",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update configuration",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardConfig"]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const usePreviewLiability = () => {
  return useMutation((config) =>
    instance
      .post(`${BACKEND_URLS.leaderboard}/config/liability-preview`, config)
      .then((res) => res?.data?.data)
  );
};

// ─── Season Lifecycle ────────────────────────────────────────────────────────

export const useGetSeasons = () => {
  return useQuery(
    ["LeaderboardSeasons"],
    async () => {
      const res = await instance.get(`${BACKEND_URLS.leaderboard}/seasons`);
      return res?.data?.data || [];
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

export const useGetSeasonById = (seasonId) => {
  return useQuery(
    ["LeaderboardSeason", seasonId],
    async () => {
      if (!seasonId) return null;
      const res = await instance.get(
        `${BACKEND_URLS.leaderboard}/seasons/${seasonId}`
      );
      return res?.data?.data;
    },
    {
      enabled: Boolean(seasonId),
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

export const useCreateSeason = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.leaderboard}/seasons`, payload)
          .then((res) => res?.data?.data),
        {
          loading: "Creating season...",
          success: "Season created successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to create season",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useUpdateSeasonConfig = (seasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .put(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/config`, payload)
          .then((res) => res?.data?.data),
        {
          loading: "Updating active season configuration...",
          success: "Season configuration saved successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update season configuration",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useUpdateSeasonDetails = (defaultSeasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) => {
      const targetId = payload?.seasonId || defaultSeasonId;
      const { seasonId: _omit, ...body } = payload || {};
      return toast.promise(
        instance
          .patch(`${BACKEND_URLS.leaderboard}/seasons/${targetId}`, body)
          .then((res) => res?.data?.data),
        {
          loading: "Updating season dates...",
          success: "Season dates updated successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update season dates",
        }
      );
    },
    {
      onSuccess: (_, payload) => {
        const targetId = payload?.seasonId || defaultSeasonId;
        queryClient.invalidateQueries(["LeaderboardSeason", targetId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useUpdateSeasonStatus = (defaultSeasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) => {
      const targetId = payload?.seasonId || defaultSeasonId;
      const { seasonId: _omit, ...body } = payload || {};
      return toast.promise(
        instance
          .patch(`${BACKEND_URLS.leaderboard}/seasons/${targetId}/status`, body)
          .then((res) => res?.data?.data),
        {
          loading: "Updating season status...",
          success: "Season status updated successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update season status",
        }
      );
    },
    {
      onSuccess: (_, payload) => {
        const targetId = payload?.seasonId || defaultSeasonId;
        queryClient.invalidateQueries(["LeaderboardSeason", targetId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

// ─── Recalculation Engine ────────────────────────────────────────────────────

export const usePreviewRecalculation = () => {
  return useMutation((seasonId) =>
    instance
      .post(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/recalculate/preview`)
      .then((res) => res?.data?.data)
  );
};

export const useExecuteRecalculation = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (seasonId) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/recalculate`)
          .then((res) => res?.data?.data),
        {
          loading: "Initiating authoritative recalculation in background...",
          success: "Recalculation process launched successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to initiate recalculation",
        }
      ),
    {
      onSuccess: (_, seasonId) => {
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useCancelRecalculation = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (seasonId) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/recalculate/cancel`)
          .then((res) => res?.data?.data),
        {
          loading: "Cancelling recalculation...",
          success: "Recalculation cancelled successfully!",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to cancel recalculation",
        }
      ),
    {
      onSuccess: (_, seasonId) => {
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

// ─── Audit Logs ──────────────────────────────────────────────────────────────

export const useGetLeaderboardAuditLogs = (params = {}) => {
  return useQuery(
    ["LeaderboardAuditLogs", params],
    async () => {
      const res = await instance.get(`${BACKEND_URLS.leaderboard}/audit-logs`, {
        params,
      });
      return res?.data?.data;
    },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

// ─── Phase 3: Review, Candidate Evaluation & Idempotent Disbursement ─────────

export const useGetSeasonCandidates = (seasonId, enabled = true) => {
  return useQuery(
    ["LeaderboardSeasonCandidates", seasonId],
    async () => {
      if (!seasonId) return null;
      const res = await instance.get(
        `${BACKEND_URLS.leaderboard}/seasons/${seasonId}/candidates`
      );
      return res?.data?.data;
    },
    {
      enabled: Boolean(seasonId) && Boolean(enabled),
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );
};

export const useToggleDisqualification = (seasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    ({ userId, isDisqualified, reason }) =>
      toast.promise(
        instance
          .post(
            `${BACKEND_URLS.leaderboard}/seasons/${seasonId}/candidates/${userId}/disqualify`,
            { isDisqualified, reason }
          )
          .then((res) => res?.data?.data),
        {
          loading: "Updating participant qualification status...",
          success: (data) =>
            "Participant qualification updated successfully! Rankings re-rolled.",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update qualification status",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardSeasonCandidates", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useMarkSeasonReviewed = (seasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    () =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/review`)
          .then((res) => res?.data?.data),
        {
          loading: "Marking season as reviewed...",
          success: "Season marked as reviewed successfully! Manual payout is unlocked.",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to mark season as reviewed",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardSeasonCandidates", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};

export const useDisburseSeasonRewards = (seasonId) => {
  const queryClient = useQueryClient();

  return useMutation(
    (payload) =>
      toast.promise(
        instance
          .post(`${BACKEND_URLS.leaderboard}/seasons/${seasonId}/disburse`, payload)
          .then((res) => res?.data?.data),
        {
          loading: "Executing idempotent manual disbursement...",
          success: "Season rewards disbursed successfully! Wallets credited and tickets granted.",
          error: (err) =>
            err?.response?.data?.message ||
            err?.message ||
            "Failed to disburse season rewards",
        }
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["LeaderboardSeasonCandidates", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeason", seasonId]);
        queryClient.invalidateQueries(["LeaderboardSeasons"]);
        queryClient.invalidateQueries(["LeaderboardAuditLogs"]);
      },
    }
  );
};
