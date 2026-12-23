import { useEffect, useMemo } from "react";
import type { RefObject } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { PastorItem } from "@/pages/PastorPage";
import { readCachedPastors, waitForHomeDirectory } from "@/lib/home-directory-cache";
import { normalizeSearchQuery } from "@/lib/vietnamese";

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
    placeholderData: (previous) => previous,
    refetchOnMount: "always",
    queryFn: async () => {
      await waitForHomeDirectory();
      const all = await readCachedPastors();
      const term = normalizeSearchQuery(search);
      const pastor = term ? all.filter((person) => normalizeSearchQuery([person.name, person.title, ...person.assignments.map((assignment) => assignment.churchName)].filter(Boolean).join(' ')).includes(term)) : all;
      return { pastor, total: pastor.length, page: 1, limit: pastor.length, hasMore: false };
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
