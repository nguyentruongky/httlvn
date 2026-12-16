import React, { useState, useRef, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useDetailPopups,
  type PastorPreview,
} from "@/components/details/detail-popup-context";
import { Search } from "lucide-react";
import { api } from "@/lib/api";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { Input } from "@/components/ui/form";
import { displayPastorName } from "@/lib/utils";
import { PastorListCard } from "@/components/pastors/PastorListCard";
import {
  usePastorDirectory,
  useInfiniteScroll,
} from "@/hooks/use-pastor-directory";
import { OrganizationDetailSheet } from "@/components/pastors/OrganizationDetailSheet";
import { usePastorDetail } from "@/hooks/use-pastor-detail";
import { usePastorEditState } from "@/hooks/use-pastor-edit-state";
import { PastorEditForm } from "@/components/pastors/PastorEditForm";
import { ChurchEditForm } from "@/components/pastors/ChurchEditForm";
import { PastorDetailContent } from "@/components/pastors/PastorDetailContent";

export type PastorItem = {
  id: number | null;
  name: string;
  title: string | null;
  phone: string | null;
  email?: string | null;
  chucVu?: string | null;
  namSinh?: number | null;
  tenNhiemSo?: string | null;
  diaChi?: string | null;
  nhuDanh?: string | null;
  status?: string | null;
  histories?: {
    id: number;
    title: string;
    workplace: string;
    locationType?: string | null;
    startYear: number | null;
    endYear: number | null;
    sortOrder: number;
  }[];
  assignments: {
    churchId: number | null;
    organizationId: number | null;
    churchName: string;
    form: string;
    regionCode: string;
    role: string;
    memberCount: number;
    source: "db" | "chuc-danh";
    isInHcm: boolean;
    isOtherWork?: boolean;
  }[];
};

type PastorPopupProps = {
  pastor?: PastorPreview;
  onClose?: () => void;
  nested?: boolean;
  children?: React.ReactNode;
};

export function PastorDetailPopup(
  props: PastorPopupProps & { pastor: PastorPreview; onClose: () => void },
) {
  return <PastorPage {...props} />;
}

export function PastorPage({
  pastor,
  onClose,
  nested = false,
  children,
}: PastorPopupProps = {}) {
  const { openChurch, openPastor } = useDetailPopups();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { selectedPerson, setSelectedPerson, detailError, detailLoading } =
    usePastorDetail(pastor);
  const [selectedOrganization, setSelectedOrganization] = useState<any>(null);
  const [scrollY, setScrollY] = useState(0);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const editState = usePastorEditState();
  const {
    editingPerson,
    setEditingPerson,
    editingChurch,
    setEditingChurch,
    editPastorTitle,
    editPastorPhone,
    editPastorEmail,
    editPastorChucVu,
    editPastorNamSinh,
    editPastorTenNhiemSo,
    editPastorNhuDanh,
    editPastorDiaChi,
    editPastorStatus,
    editPastorHistories,
    editChurchMemberCount,
    editChurchRegularAttendance,
    editChurchNewAddress,
    editChurchOldAddress,
    editChurchNewWard,
    editChurchFoundedYear,
    editChurchNote,
  } = editState;

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => setDebouncedSearch(val), 1000);
  };

  const {
    pastors: pastorList,
    total: totalPastors,
    isPending,
    isFetching,
    fetchNextPage,
    hasNextPage,
  } = usePastorDirectory(debouncedSearch, !pastor);
  useInfiniteScroll(loadMoreRef, Boolean(hasNextPage), () => {
    void fetchNextPage();
  });

  const handleChurchClick = (churchId: number | null) => {
    if (!churchId) return;
    openChurch(churchId);
  };

  const handleOrganizationClick = async (organizationId: number | null) => {
    if (!organizationId) return;
    try {
      const res = await api.api["giao-pham"]["organizations"][":id"].$get({
        param: { id: String(organizationId) },
      });
      if (!res.ok) throw new Error("Failed to load organization");
      const json = await res.json();
      setSelectedOrganization({
        ...json.organization,
        pastors: json.pastors,
      });
    } catch {}
  };

  const handlePastorClickFromOrg = (person: PastorPreview) => {
    setSelectedOrganization(null);
    openPastor(person);
  };

  const updatePastorMutation = useMutation({
    mutationFn: async ({
      name,
      data,
    }: {
      name: string;
      data: {
        title?: string;
        phone?: string | null;
        email?: string | null;
        chucVu?: string | null;
        namSinh?: number | null;
        tenNhiemSo?: string | null;
        diaChi?: string | null;
        status?: "active" | "inactive";
        histories?: {
          title: string;
          workplace: string;
          locationType?: string | null;
          startYear: number | null;
          endYear: number | null;
        }[];
      };
    }) => {
      const res = await api.api["giao-pham"][":name"].$patch({
        param: { name: encodeURIComponent(name) },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update pastor");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      setSelectedPerson((previous) =>
        previous
          ? {
              ...previous,
              ...vars.data,
              histories: (vars.data.histories ?? previous.histories ?? []).map(
                (history, sortOrder) => ({
                  ...history,
                  id: previous.histories?.[sortOrder]?.id ?? 0,
                  sortOrder,
                }),
              ),
            }
          : previous,
      );
      setEditingPerson(null);
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
    },
  });

  const updateChurchFromPastorPageMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: {
        memberCount?: number;
        regularAttendanceCount?: number;
        newAddress?: string;
        oldAddress?: string | null;
        newWard?: string;
        foundedYear?: number | null;
        note?: string | null;
      };
    }) => {
      const res = await api.api.churches[":id"].$patch({
        param: { id: String(id) },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update congregation");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      setEditingChurch(null);
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const handleSavePastor = () => {
    if (!editingPerson) return;
    updatePastorMutation.mutate({
      name: editingPerson.name,
      data: {
        title: editPastorTitle.trim() || undefined,
        phone: editPastorPhone.trim() || null,
        email: editPastorEmail.trim() || null,
        chucVu: editPastorChucVu.trim() || null,
        namSinh: editPastorNamSinh ? Number(editPastorNamSinh) : null,
        tenNhiemSo: editPastorTenNhiemSo.trim() || null,
        diaChi: editPastorDiaChi.trim() || null,
        status: editPastorStatus as "active" | "inactive",
        histories: editPastorHistories
          .filter((history) => history.title.trim() && history.workplace.trim())
          .map((history) => ({
            title: history.title.trim(),
            workplace: history.workplace.trim(),
            locationType: history.locationType?.trim() || null,
            startYear: history.startYear,
            endYear: history.endYear,
          })),
      },
    });
  };

  const handleSaveChurchFromPastorPage = () => {
    if (!editingChurch) return;
    updateChurchFromPastorPageMutation.mutate({
      id: editingChurch.id,
      data: {
        memberCount: editChurchMemberCount
          ? Number(editChurchMemberCount)
          : undefined,
        regularAttendanceCount: editChurchRegularAttendance
          ? Number(editChurchRegularAttendance)
          : undefined,
        newAddress: editChurchNewAddress.trim() || undefined,
        oldAddress: editChurchOldAddress.trim() || null,
        newWard: editChurchNewWard.trim() || undefined,
        foundedYear: editChurchFoundedYear
          ? Number(editChurchFoundedYear)
          : null,
        note: editChurchNote.trim() || null,
      },
    });
  };

  return (
    <>
      <div className="space-y-5">
        {!pastor && (
          <>
            <div
              className="will-change-transform"
              style={{
                transform: `translateY(${Math.max(-scrollY, -150)}px)`,
                opacity: Math.max(1 - scrollY / 90, 0),
                transition: "none",
              }}
            >
              <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
                Danh Bộ Giáo Phẩm ({totalPastors})
              </h1>
              <p className="text-sm text-slate-500 mt-1 leading-snug">
                Mục sư Quản nhiệm, Kiêm nhiệm & Truyền đạo Đặc trách tại KV
                TP.HCM
              </p>
            </div>

            <div
              className={`sticky z-20 ${isMobile ? "top-14" : "top-4"} pb-2 rounded-xl`}
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  type="search"
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Tìm tên Mục sư, Truyền đạo, số điện thoại hoặc Hội Thánh..."
                  className="pl-10 text-xs"
                />
              </div>
            </div>

            {isPending && pastorList.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-xl bg-white border border-slate-200/70 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {pastorList.map((person) => (
                  <PastorListCard
                    key={person.name}
                    pastor={person}
                    onOpen={() => openPastor(person)}
                    onChurchClick={handleChurchClick}
                    onOrganizationClick={handleOrganizationClick}
                  />
                ))}
                {isFetching && pastorList.length > 0 && (
                  <div className="text-center py-4 text-sm text-slate-500 leading-tight">
                    Đang tải thêm…
                  </div>
                )}
                <div ref={loadMoreRef} className="h-px" />
              </div>
            )}
          </>
        )}
        {/* Pastor Detail Sheet */}
        <ResponsiveSheet
          showCloseButton={false}
          nested={nested}
          titleClassName="line-clamp-2"
          open={Boolean(selectedPerson)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedPerson(null);
              onClose?.();
            }
          }}
          title={
            selectedPerson
              ? displayPastorName(selectedPerson.title, selectedPerson.name)
              : ""
          }
        >
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              Không thể tải thông tin giáo phẩm.
            </p>
          )}
          <PastorDetailContent
            person={selectedPerson}
            loading={detailLoading}
            onChurchClick={handleChurchClick}
          />
          <PastorEditForm
            form={editState}
            saving={updatePastorMutation.isPending}
            onSave={handleSavePastor}
          />

          {children}
        </ResponsiveSheet>

        <OrganizationDetailSheet
          organization={selectedOrganization}
          onClose={() => setSelectedOrganization(null)}
          onPastorClick={handlePastorClickFromOrg}
        />
      </div>

      <ChurchEditForm
        form={editState}
        saving={updateChurchFromPastorPageMutation.isPending}
        onSave={handleSaveChurchFromPastorPage}
      />
    </>
  );
}
