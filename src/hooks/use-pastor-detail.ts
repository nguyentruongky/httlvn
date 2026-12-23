import { useEffect, useState } from "react";
import type { PastorPreview } from "@/components/details/detail-popup-context";
import type { PastorItem } from "@/pages/PastorPage";
import { readCachedPastors } from "@/lib/home-directory-cache";

export function usePastorDetail(pastor?: PastorPreview) {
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
        const detail = (await readCachedPastors()).find((item) =>
          pastor.id != null ? item.id === pastor.id : item.name === pastor.name,
        );
        if (!detail) throw new Error("Pastor is not available in the local directory");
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
  }, [pastor]);

  return { selectedPerson, setSelectedPerson, detailError, detailLoading };
}
