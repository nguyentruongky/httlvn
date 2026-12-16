import { useEffect, useMemo } from "react";
import type { RefObject } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { matchesPrefix } from "@/lib/utils";
import type { ChurchItem } from "@/pages/ChurchesPage";

const CACHE_PREFIX = "httlvn:churches:first-page:v2:";

type ChurchPage = {
  churches: ChurchItem[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
};

function readPage(key: string): ChurchPage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const cached = window.localStorage.getItem(key);
    return cached ? (JSON.parse(cached) as ChurchPage) : undefined;
  } catch {
    return undefined;
  }
}

function writePage(key: string, page: ChurchPage) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(page));
  } catch {
    // Restricted or full browser storage must not block the page.
  }
}

export function useChurchDirectory(
  region: string,
  form: string,
  search: string,
  enabled: boolean,
  loadMoreRef: RefObject<HTMLDivElement | null>,
) {
  const query = useInfiniteQuery<ChurchPage>({
    enabled,
    queryKey: ["churches", region, form, search],
    initialData: () => {
      const firstPage = readPage(`${CACHE_PREFIX}${region}:${form}:${search}`);
      return firstPage ? { pages: [firstPage], pageParams: [1] } : undefined;
    },
    refetchOnMount: "always",
    queryFn: async ({ pageParam = 1 }) => {
      const response = await api.api.churches.$get({
        query: {
          region,
          form,
          limit: "20",
          page: String(pageParam),
          ...(search ? { q: search } : {}),
        },
      });
      if (!response.ok) throw new Error("Failed to load congregations");
      return (await response.json()) as ChurchPage;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  });

  useEffect(() => {
    if (query.data?.pages[0]) {
      writePage(
        `${CACHE_PREFIX}${region}:${form}:${search}`,
        query.data.pages[0],
      );
    }
  }, [query.data, region, form, search]);

  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && query.hasNextPage) {
          void query.fetchNextPage();
        }
      },
      { threshold: 1.0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [loadMoreRef, query.hasNextPage, query.fetchNextPage]);

  const churchList = useMemo(() => {
    const queryText = search;
    return (query.data?.pages.flatMap((page) => page.churches) ?? []).filter(
      (church) =>
        !queryText ||
        matchesPrefix(church.name, queryText) ||
        matchesPrefix(church.pastorName, queryText) ||
        matchesPrefix(church.parentChurchName, queryText),
    );
  }, [query.data, search]);

  return {
    ...query,
    churchList,
    total: query.data?.pages.at(-1)?.total ?? churchList.length,
  };
}
