import { useQuery } from "@tanstack/react-query";
import BACKEND_URLS from "./urls";
import { instance as requests } from "./httpConfig";

export const useGetServiceComparison = (filters = {}) => {
  return useQuery(
    ["service-comparison", filters],
    async () => {
      let queryParams = "";
      if (filters.period) queryParams += `period=${filters.period}&`;
      if (filters.startDate) queryParams += `startDate=${filters.startDate}&`;
      if (filters.endDate) queryParams += `endDate=${filters.endDate}&`;

      if (queryParams.endsWith("&")) queryParams = queryParams.slice(0, -1);
      
      const endpoint = `${BACKEND_URLS.analytics}/service-comparison${queryParams ? `?${queryParams}` : ""}`;
      
      const res = await requests.get(endpoint);
      return res;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};

export const useGetCohortAnalytics = (filters = {}) => {
  return useQuery(
    ["cohort-analytics", filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.period) params.append("period", filters.period);
      if (filters.metric) params.append("metric", filters.metric);
      if (filters.weeks) params.append("weeks", filters.weeks);
      if (filters.months) params.append("months", filters.months);
      if (filters.userType) params.append("userType", filters.userType);
      if (filters.userQuality && filters.userQuality !== "all") {
        params.append("userQuality", filters.userQuality);
      }
      if (filters.usageSegment && filters.usageSegment !== "all") {
        params.append("usageSegment", filters.usageSegment);
      }
      if (filters.channel) params.append("channel", filters.channel);
      if (filters.refresh) params.append("refresh", "true");

      const queryString = params.toString();
      const endpoint = `${BACKEND_URLS.analytics}/cohorts${queryString ? `?${queryString}` : ""}`;

      const res = await requests.get(endpoint);
      return res;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};

export const useGetSignupTrends = (filters = {}) => {
  return useQuery(
    ["signup-trends", filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.granularity) params.append("granularity", filters.granularity);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.compare) params.append("compare", "true");
      if (filters.userType) params.append("userType", filters.userType);
      if (filters.userQuality && filters.userQuality !== "all") {
        params.append("userQuality", filters.userQuality);
      }
      if (filters.usageSegment && filters.usageSegment !== "all") {
        params.append("usageSegment", filters.usageSegment);
      }
      if (filters.channel && filters.channel !== "all") {
        params.append("channel", filters.channel);
      }
      if (filters.refresh) params.append("refresh", "true");

      const queryString = params.toString();
      const endpoint = `${BACKEND_URLS.analytics}/signup-trends${queryString ? `?${queryString}` : ""}`;

      const res = await requests.get(endpoint);
      return res;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};

export const useGetUserActivity = (filters = {}) => {
  return useQuery(
    ["user-activity", filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.transacted) params.append("transacted", filters.transacted);
      if (filters.activityStatus) params.append("activityStatus", filters.activityStatus);
      if (filters.userQuality && filters.userQuality !== "all") {
        params.append("userQuality", filters.userQuality);
      }
      if (filters.usageSegment && filters.usageSegment !== "all") {
        params.append("usageSegment", filters.usageSegment);
      }
      if (filters.channel && filters.channel !== "all") {
        params.append("channel", filters.channel);
      }
      if (filters.search) params.append("search", filters.search);
      if (filters.page) params.append("page", String(filters.page));
      if (filters.limit) params.append("limit", String(filters.limit));
      if (filters.sort) params.append("sort", filters.sort);
      if (filters.refresh) params.append("refresh", "true");

      const queryString = params.toString();
      const endpoint = `${BACKEND_URLS.analytics}/user-activity${queryString ? `?${queryString}` : ""}`;

      const res = await requests.get(endpoint);
      return res;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};

export const exportUserActivityApi = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append("startDate", filters.startDate);
  if (filters.endDate) params.append("endDate", filters.endDate);
  if (filters.transacted) params.append("transacted", filters.transacted);
  if (filters.activityStatus) params.append("activityStatus", filters.activityStatus);
  if (filters.userQuality && filters.userQuality !== "all") {
    params.append("userQuality", filters.userQuality);
  }
  if (filters.usageSegment && filters.usageSegment !== "all") {
    params.append("usageSegment", filters.usageSegment);
  }
  if (filters.channel && filters.channel !== "all") {
    params.append("channel", filters.channel);
  }
  if (filters.search) params.append("search", filters.search);
  if (filters.sort) params.append("sort", filters.sort);

  const queryString = params.toString();
  const endpoint = `${BACKEND_URLS.analytics}/user-activity/export${queryString ? `?${queryString}` : ""}`;
  const res = await requests.get(endpoint);
  return res?.data?.data || [];
};

export const useGetUserInsights = (filters = {}) => {
  return useQuery(
    ["user-insights", filters],
    async () => {
      const params = new URLSearchParams();
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.channel && filters.channel !== "all") {
        params.append("channel", filters.channel);
      }
      if (filters.userQuality && filters.userQuality !== "all") {
        params.append("userQuality", filters.userQuality);
      }
      if (filters.usageSegment && filters.usageSegment !== "all") {
        params.append("usageSegment", filters.usageSegment);
      }
      if (filters.refresh) params.append("refresh", "true");

      const queryString = params.toString();
      const endpoint = `${BACKEND_URLS.analytics}/user-insights${queryString ? `?${queryString}` : ""}`;

      const res = await requests.get(endpoint);
      return res;
    },
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};

export const fetchDataProductAnalytics = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.period) params.append("period", filters.period);
  if (filters.startDate) params.append("startDate", filters.startDate);
  if (filters.endDate) params.append("endDate", filters.endDate);
  if (filters.network && filters.network !== "all") {
    params.append("network", filters.network);
  }
  if (filters.provider && filters.provider !== "all") {
    params.append("provider", filters.provider);
  }
  if (filters.dataType && filters.dataType !== "all") {
    params.append("dataType", filters.dataType);
  }
  if (filters.channel && filters.channel !== "all") {
    params.append("channel", filters.channel);
  }
  if (filters.granularity) params.append("granularity", filters.granularity);
  if (filters.limit) params.append("limit", String(filters.limit));
  if (filters.refresh) params.append("refresh", "true");

  const queryString = params.toString();
  const endpoint = `${BACKEND_URLS.analytics}/data-products${queryString ? `?${queryString}` : ""}`;

  const res = await requests.get(endpoint);
  return res;
};

export const useGetDataProductAnalytics = (filters = {}) => {
  const { refresh: _ignoredRefresh, ...cacheFilters } = filters;
  return useQuery(
    ["data-product-analytics", cacheFilters],
    () => fetchDataProductAnalytics(cacheFilters),
    {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
    }
  );
};


