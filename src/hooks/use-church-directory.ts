import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { readCachedChurches, waitForHomeDirectory } from "@/lib/home-directory-cache";
import { matchesPrefix } from "@/lib/utils";
import type { ChurchItem } from "@/pages/ChurchesPage";

const CACHE_PREFIX = "httlvn:churches:first-page:v3:";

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
) {
  const [preview, setPreview] = useState<ChurchItem[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setPreview([]);
    void readCachedChurches().then(async (cached) => {
      if (cached.length) return;
      const params = new URLSearchParams({ page: '1', limit: '5', region, form });
      if (search) params.set('q', search);
      const response = await fetch(`/api/churches?${params}`);
      if (!response.ok) return;
      const body = await response.json() as ChurchPage;
      if (active) setPreview(body.churches);
    }).catch(() => {});
    return () => { active = false; };
  }, [enabled, region, form, search]);
  const query = useInfiniteQuery<ChurchPage>({
    enabled,
    queryKey: ["churches", region, form, search],
    refetchOnMount: "always",
    placeholderData: (previous) => previous,
    queryFn: async () => {
      await waitForHomeDirectory();
      const all = await readCachedChurches();
      const churches = all.filter((church) =>
        (region === 'ALL' || church.regionCode === region) &&
        (form === 'ALL' || church.form === form) &&
        (!search || matchesPrefix(church.name, search) || matchesPrefix(church.pastorName, search) || matchesPrefix(church.parentChurchName, search))
      );
      return { churches, total: churches.length, page: 1, limit: churches.length, hasMore: false };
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
    churchList: churchList.length ? churchList : query.isPending ? preview : churchList,
    total: query.data?.pages.at(-1)?.total ?? churchList.length,
  };
}
