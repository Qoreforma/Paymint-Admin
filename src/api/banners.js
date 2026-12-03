import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { instance } from "./httpConfig";
import BACKEND_URLS from "./urls";

const getErrorMessage = (err, fallback = "Something went wrong") => {
  return err?.response?.data?.message || err?.message || fallback;
};

export const useCreateBanners = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .post(BACKEND_URLS.banners, data)
          .then((res) => res.data)
          .catch((err) => {
            throw new Error(getErrorMessage(err, "Failed to create banner"));
          }),
        {
          success: (data) => data.message || "Banner created successfully",
          loading: "Creating banner...",
          error: (error) => error?.message || "Failed to create banner",
        },
        { style: { minWidth: "200px" } },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["AllBanners"]);
      },
    },
  );
};

export const useGetBanners = ({
  page = 1,
  limit = 20,
  search = "",
  status = "",
  type = "",
  placement = "",
  enabled = true,
} = {}) => {
  return useQuery(
    ["AllBanners", page, limit, search, status, type, placement],
    async () => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", String(limit));
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (type) params.set("type", type);
      if (placement) params.set("placement", placement);

      const request = await instance
        .get(`${BACKEND_URLS.banners}?${params.toString()}`)
        .then((res) => res?.data)
        .catch((err) => {
          throw err?.response?.data || err;
        });
      return request;
    },
    {
      enabled,
      retry: 1,
      refetchOnWindowFocus: false,
      retryDelay: 3000,
    },
  );
};

export const useDeleteBanners = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (targetId) => {
      const bannerId = targetId || id;
      return toast.promise(
        instance
          .delete(`${BACKEND_URLS.banners}/${bannerId}`)
          .then((res) => res.data)
          .catch((err) => {
            throw new Error(getErrorMessage(err, "Failed to delete banner"));
          }),
        {
          success: (data) => data?.message || "Banner deleted",
          loading: "Deleting banner...",
          error: (error) => error?.message || "Failed to delete banner",
        },
        { style: { minWidth: "200px" } },
      );
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["AllBanners"]);
      },
    },
  );
};

export const useToggleBanners = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    ({ bannerId, status }) => {
      const targetId = bannerId || id;
      return toast.promise(
        instance
          .put(`${BACKEND_URLS.banners}/${targetId}/status`, { status })
          .then((res) => res.data)
          .catch((err) => {
            throw new Error(getErrorMessage(err, "Failed to update banner status"));
          }),
        {
          success: (data) => data?.message || "Banner status updated",
          loading: "Updating status...",
          error: (error) => error?.message || "Failed to update status",
        },
        { style: { minWidth: "200px" } },
      );
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["AllBanners"]);
      },
    },
  );
};

export const useEditBanners = (id) => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(`${BACKEND_URLS.banners}/${id}`, data)
          .then((res) => res.data)
          .catch((err) => {
            throw new Error(getErrorMessage(err, "Failed to update banner"));
          }),
        {
          success: (data) => data?.message || "Banner updated successfully",
          loading: "Updating banner...",
          error: (error) => error?.message || "Failed to update banner",
        },
        { style: { minWidth: "200px" } },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["AllBanners"]);
      },
    },
  );
};

export const useReorderBanners = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (data) =>
      toast.promise(
        instance
          .put(`${BACKEND_URLS.banners}/reorder`, data)
          .then((res) => res.data)
          .catch((err) => {
            throw new Error(getErrorMessage(err, "Failed to reorder banners"));
          }),
        {
          success: (data) => data?.message || "Banner order updated",
          loading: "Saving order...",
          error: (error) => error?.message || "Failed to reorder banners",
        },
        { style: { minWidth: "200px" } },
      ),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["AllBanners"]);
      },
    },
  );
};
