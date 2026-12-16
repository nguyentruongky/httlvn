import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PastorPreview } from "@/components/details/detail-popup-context";
import type { PastorItem } from "@/pages/PastorPage";
import { api } from "@/lib/api";

export function usePastorDetail(pastor?: PastorPreview) {
  const queryClient = useQueryClient();
  const [selectedPerson, setSelectedPerson] = useState<PastorItem | null>(() =>
    pastor
      ? { id: null, title: null, phone: null, histories: [], assignments: [], ...pastor }
      : null,
  );
  const [detailError, setDetailError] = useState(false);
  const [detailLoading, setDetailLoading] = useState(Boolean(pastor));

  useEffect(() => {
    if (!pastor) return;
    let active = true;
    setSelectedPerson((previous) => ({
      ...previous,
      id: pastor.id ?? previous?.id ?? null,
      title: pastor.title ?? previous?.title ?? null,
      name: pastor.name,
      phone: pastor.phone ?? previous?.phone ?? null,
      assignments: pastor.assignments ?? previous?.assignments ?? [],
      histories: pastor.histories ?? previous?.histories ?? [],
    }));
    setDetailError(false);
    setDetailLoading(true);

    const load = async () => {
      try {
        const identifier = pastor.id != null ? String(pastor.id) : encodeURIComponent(pastor.name);
        const detail = await queryClient.fetchQuery({
          queryKey: ["pastor-detail", identifier],
          staleTime: 5 * 60 * 1000,
          queryFn: async () => {
            const response = await api.api["giao-pham"][":identifier"].$get({ param: { identifier } });
            if (!response.ok) throw new Error("Failed to load pastor");
            return (await response.json()).pastor;
          },
        });
        if (!active) return;
        setSelectedPerson((previous) => ({
          ...previous,
          ...detail,
          id: "id" in detail ? detail.id : previous?.id ?? null,
          name: detail.name ?? pastor.name,
          histories: detail.histories ?? previous?.histories ?? [],
          assignments: (detail.assignments ?? previous?.assignments ?? []).map((assignment: any) => ({
            ...assignment,
            organizationId: assignment.organizationId ?? null,
            source: "db",
            isInHcm: assignment.isInHcm ?? false,
          })),
        }));
      } catch {
        if (active) setDetailError(true);
      } finally {
        if (active) setDetailLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [pastor, queryClient]);

  return { selectedPerson, setSelectedPerson, detailError, detailLoading };
}
