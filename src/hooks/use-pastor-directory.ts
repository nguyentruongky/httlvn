import { useEffect, useMemo } from "react";
import type { RefObject } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { PastorItem } from "@/pages/PastorPage";
import { api } from "@/lib/api";

const CACHE_PREFIX = "httlvn:pastor:first-page:v1:";

type PastorPageResult = {
  pastor: PastorItem[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};

function readPage(key: string): PastorPageResult | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const cached = window.localStorage.getItem(key);
    return cached ? (JSON.parse(cached) as PastorPageResult) : undefined;
  } catch {
    return undefined;
  }
}

function writePage(key: string, page: PastorPageResult) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(page));
  } catch {
    // Restricted or full browser storage must not block the page.
  }
}

export function usePastorDirectory(search: string, enabled: boolean) {
  const query = useInfiniteQuery<PastorPageResult>({
    enabled,
    queryKey: ["pastor", search],
    initialData: () => {
      const firstPage = readPage(`${CACHE_PREFIX}${search}`);
      return firstPage ? { pages: [firstPage], pageParams: [1] } : undefined;
    },
    refetchOnMount: "always",
    queryFn: async ({ pageParam = 1 }) => {
      const res = await api.api["giao-pham"].$get({
        query: {
          page: String(pageParam),
          limit: "20",
          ...(search ? { q: search } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load pastor");
      return (await res.json()) as PastorPageResult;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  });

  useEffect(() => {
    if (query.data?.pages[0]) writePage(`${CACHE_PREFIX}${search}`, query.data.pages[0]);
  }, [query.data, search]);

  const pastors = useMemo(
    () => query.data?.pages.flatMap((page) => page.pastor) ?? [],
    [query.data],
  );

  return {
    ...query,
    pastors,
    total: query.data?.pages.at(-1)?.total ?? pastors.length,
  };
}

export function useInfiniteScroll(
  elementRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  loadMore: () => void,
) {
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && enabled) loadMore();
      },
      { rootMargin: "300px", threshold: 0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementRef, enabled, loadMore]);
}
