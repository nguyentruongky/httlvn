import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import {
  useDetailPopups,
  type PastorPreview,
} from "@/components/details/detail-popup-context";
import {
  Search,
  Phone,
  Church,
  Building2,
  MapPin,
  User,
  Users,
  Shield,
  Calendar,
  Mail,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Label } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { displayChurchName, displayPastorName } from "@/lib/utils";
import { getUser, isAuthenticated } from "@/lib/auth";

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
  const [selectedPerson, setSelectedPerson] = useState<PastorItem | null>(() =>
    pastor
      ? {
          id: null,
          title: null,
          phone: null,
          histories: [],
          assignments: [],
          ...pastor,
        }
      : null,
  );
  const [selectedOrganization, setSelectedOrganization] = useState<any>(null);
  const [scrollY, setScrollY] = useState(0);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [detailLoading, setDetailLoading] = useState(Boolean(pastor));
  const [detailError, setDetailError] = useState(false);
  useEffect(() => {
    if (!pastor) return;
    let active = true;
    const load = async () => {
      try {
        const identifier =
          pastor.id != null ? String(pastor.id) : encodeURIComponent(pastor.name);
        const detail = await queryClient.fetchQuery({
          queryKey: ["pastor-detail", identifier],
          staleTime: 5 * 60 * 1000,
          queryFn: async () => {
            const res = await api.api["giao-pham"][":identifier"].$get({
              param: { identifier },
            });
            if (!res.ok) throw new Error("Failed to load pastor");
            return (await res.json()).pastor;
          },
        });
        if (active)
          setSelectedPerson((previous) => ({
            ...previous,
            ...detail,
            id: "id" in detail ? detail.id : (previous?.id ?? null),
            name: detail.name ?? pastor.name,
            histories: detail.histories ?? [],
            assignments: (detail.assignments ?? []).map((a: any) => ({
              ...a,
              organizationId: a.organizationId ?? null,
              source: "db",
              isInHcm: a.isInHcm ?? false,
            })),
          }));
      } catch {
        if (active) setDetailError(true);
      } finally {
        if (active) setDetailLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [pastor, queryClient]);

  const [editingPerson, setEditingPerson] = useState<PastorItem | null>(null);
  const [editingChurch, setEditingChurch] = useState<any>(null);

  const [editPastorTitle, setEditPastorTitle] = useState("");
  const [editPastorPhone, setEditPastorPhone] = useState("");
  const [editPastorEmail, setEditPastorEmail] = useState("");
  const [editPastorChucVu, setEditPastorChucVu] = useState("");
  const [editPastorNamSinh, setEditPastorNamSinh] = useState("");
  const [editPastorTenNhiemSo, setEditPastorTenNhiemSo] = useState("");
  const [editPastorNhuDanh, setEditPastorNhuDanh] = useState("");
  const [editPastorDiaChi, setEditPastorDiaChi] = useState("");
  const [editPastorStatus, setEditPastorStatus] = useState("active");
  const [editPastorHistories, setEditPastorHistories] = useState<
    NonNullable<PastorItem["histories"]>
  >([]);

  const [editChurchMemberCount, setEditChurchMemberCount] = useState("");
  const [editChurchRegularAttendance, setEditChurchRegularAttendance] =
    useState("");
  const [editChurchNewAddress, setEditChurchNewAddress] = useState("");
  const [editChurchOldAddress, setEditChurchOldAddress] = useState("");
  const [editChurchNewWard, setEditChurchNewWard] = useState("");
  const [editChurchFoundedYear, setEditChurchFoundedYear] = useState("");
  const [editChurchNote, setEditChurchNote] = useState("");

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (editingPerson) {
      setEditPastorTitle(editingPerson.title ?? "");
      setEditPastorPhone(editingPerson.phone ?? "");
      setEditPastorEmail(editingPerson.email ?? "");
      setEditPastorChucVu(editingPerson.chucVu ?? "");
      setEditPastorNamSinh(editingPerson.namSinh?.toString() ?? "");
      setEditPastorTenNhiemSo(editingPerson.tenNhiemSo ?? "");
      setEditPastorNhuDanh(editingPerson.nhuDanh ?? "");
      setEditPastorDiaChi(editingPerson.diaChi ?? "");
      setEditPastorStatus(editingPerson.status ?? "active");
      setEditPastorHistories(editingPerson.histories ?? []);
    }
  }, [editingPerson]);

  useEffect(() => {
    if (editingChurch) {
      setEditChurchMemberCount(editingChurch.memberCount?.toString() ?? "");
      setEditChurchRegularAttendance(
        editingChurch.regularAttendanceCount?.toString() ?? "",
      );
      setEditChurchNewAddress(editingChurch.newAddress ?? "");
      setEditChurchOldAddress(editingChurch.oldAddress ?? "");
      setEditChurchNewWard(editingChurch.newWard ?? "");
      setEditChurchFoundedYear(editingChurch.foundedYear?.toString() ?? "");
      setEditChurchNote(editingChurch.note ?? "");
    }
  }, [editingChurch]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => setDebouncedSearch(val), 1000);
  };

  type PastorPage = {
    pastor: PastorItem[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };

  const { data, isPending, isFetching, fetchNextPage, hasNextPage } =
    useInfiniteQuery<PastorPage>({
      enabled: !pastor,
      queryKey: ["pastor", debouncedSearch],
      queryFn: async ({ pageParam = 1 }) => {
        const res = await api.api["giao-pham"].$get({
          query: {
            page: String(pageParam),
            limit: "20",
            ...(debouncedSearch ? { q: debouncedSearch } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load pastor");
        return (await res.json()) as PastorPage;
      },
      initialPageParam: 1,
      getNextPageParam: (lastPage: PastorPage) =>
        lastPage.hasMore ? lastPage.page + 1 : undefined,
    });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "300px", threshold: 0 },
    );
    const el = loadMoreRef.current;
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage]);

  const pastorList = useMemo(
    () => data?.pages.flatMap((p: PastorPage) => p.pastor) ?? [],
    [data],
  );

  const totalPastors =
    data?.pages[data.pages.length - 1]?.total ?? pastorList.length;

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
                  <Card
                    key={person.name}
                    onClick={() => openPastor(person)}
                    className="p-4 space-y-3 hover:border-indigo-300/60 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1">
                      <h2 className="mt-1.5 line-clamp-2 break-words text-sm font-bold text-slate-900 leading-tight">
                        {displayPastorName(person.title, person.name)}
                      </h2>
                      {person.phone && (
                        <a
                          href={`tel:${person.phone}`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer mb-4 leading-tight"
                        >
                          <Phone className="h-3 w-3 text-slate-500 shrink-0" />
                          <span>{person.phone}</span>
                        </a>
                      )}

                      {person.assignments.length > 0 ? (
                        <div className="space-y-1">
                          {person.assignments.map((a, i) => {
                            const isOrg =
                              a.organizationId !== null && a.churchId === null;
                            return (
                              <div
                                key={`assign-${i}`}
                                onClick={
                                  a.isOtherWork
                                    ? undefined
                                    : isOrg
                                      ? (e) => {
                                          e.stopPropagation();
                                          handleOrganizationClick(
                                            a.organizationId,
                                          );
                                        }
                                      : (e) => {
                                          e.stopPropagation();
                                          handleChurchClick(a.churchId);
                                        }
                                }
                                className="flex items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 hover:bg-slate-50 cursor-pointer leading-tight"
                              >
                                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                                  {a.isOtherWork ? (
                                    <span className="h-3.5 w-3.5 text-slate-400 shrink-0">
                                      {a.churchName}
                                    </span>
                                  ) : (
                                    <>
                                      {isOrg ? (
                                        <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                      ) : (
                                        <Church className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                      )}
                                      <span>
                                        {a.churchId !== null
                                          ? displayChurchName(
                                              a.form,
                                              a.churchName,
                                            )
                                          : a.churchName}
                                        {a.source === "db" && !isOrg
                                          ? ` (KV ${a.regionCode})`
                                          : ""}
                                      </span>
                                    </>
                                  )}
                                </span>
                                {!a.isOtherWork && (
                                  <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
                                    {a.role}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </Card>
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
          {detailLoading && (
            <p role="status" className="text-sm text-slate-500">
              Đang tải
            </p>
          )}
          {detailError && (
            <p role="alert" className="text-sm text-red-600">
              Không thể tải thông tin giáo phẩm.
            </p>
          )}
          {selectedPerson && (
            <div className="space-y-5">
              {(() => {
                const hasAnyData = Boolean(
                  selectedPerson.phone ||
                  selectedPerson.email ||
                  selectedPerson.assignments.length > 0,
                );
                if (!hasAnyData) return null;
                return (
                  <>
                    <div className="flex items-end gap-3">
                      {selectedPerson.phone && (
                        <a
                          href={`tel:${selectedPerson.phone}`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer leading-tight"
                        >
                          <Phone className="h-3 w-3 text-slate-500 shrink-0" />
                          <span>{selectedPerson.phone}</span>
                        </a>
                      )}
                      {selectedPerson.email && (
                        <a
                          href={`mailto:${selectedPerson.email}`}
                          className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer leading-tight"
                        >
                          <Mail className="h-3 w-3 text-slate-500 shrink-0" />
                          <span>{selectedPerson.email}</span>
                        </a>
                      )}
                    </div>

                    {selectedPerson.assignments.length > 0 && (
                      <>
                        <h2 className="text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none">
                          <Church className="h-3.5 w-3.5 text-indigo-600" />
                          Công tác / Chức vụ (
                          {selectedPerson.assignments.length})
                        </h2>
                        <div className="space-y-2">
                          {selectedPerson.assignments.map((a) => {
                            const isOrg =
                              a.organizationId !== null && a.churchId === null;
                            return (
                              <div
                                key={`${a.organizationId || a.churchId}-${a.role}`}
                                onClick={
                                  a.isOtherWork || isOrg
                                    ? undefined
                                    : () => handleChurchClick(a.churchId)
                                }
                                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 hover:bg-slate-50 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  {!a.isOtherWork && !isOrg && (
                                    <Church className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                  )}
                                  {isOrg && (
                                    <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                  )}
                                  <div className="line-clamp-2 break-words text-xs font-medium text-slate-900 leading-tight">
                                    {a.isOtherWork
                                      ? a.churchName
                                      : a.churchId !== null
                                        ? displayChurchName(
                                            a.form,
                                            a.churchName,
                                          )
                                        : a.churchName}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
                                    {a.role}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <h2 className="mt-5 text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none">
                          <Shield className="h-3.5 w-3.5 text-indigo-600" />
                          Quá trình hầu việc Chúa
                        </h2>
                        <div className="ml-1 border-l border-slate-200">
                          {(selectedPerson.histories ?? []).length > 0 ? (
                            (() => {
                              const groupedHistories = new Map<
                                string,
                                NonNullable<PastorItem["histories"]>
                              >();
                              for (const history of selectedPerson.histories ??
                                []) {
                                const key = `${history.startYear ?? ""}-${history.endYear ?? "nay"}`;
                                const group = groupedHistories.get(key) ?? [];
                                group.push(history);
                                groupedHistories.set(key, group);
                              }

                              return [...groupedHistories.entries()]
                                .sort(([periodA], [periodB]) => {
                                  const startA =
                                    Number(periodA.split("-")[0]) || 0;
                                  const startB =
                                    Number(periodB.split("-")[0]) || 0;
                                  return startB - startA;
                                })
                                .map(([period, histories]) => (
                                  <div
                                    key={period}
                                    className="relative pb-4 pl-5 last:pb-0"
                                  >
                                    <span className="absolute -left-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-indigo-500 ring-1 ring-indigo-500" />
                                    <p className="mb-1.5 text-xs font-medium text-slate-500 leading-tight">
                                      {period.replace("-", "–")}
                                    </p>
                                    <div className="space-y-1">
                                      {[...histories]
                                        .sort(
                                          (a, b) => a.sortOrder - b.sortOrder,
                                        )
                                        .map((history) => (
                                          <p
                                            key={history.id}
                                            className="text-xs leading-tight text-slate-900"
                                          >
                                            <strong className="font-bold">
                                              {history.title}
                                            </strong>{" "}
                                            {history.locationType
                                              ? `${history.locationType} `
                                              : ""}
                                            {history.workplace}
                                          </p>
                                        ))}
                                    </div>
                                  </div>
                                ));
                            })()
                          ) : (
                            <p className="text-xs text-slate-500">
                              Chưa có quá trình hầu việc Chúa.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </>
                );
              })()}
            </div>
          )}
          {/* Pastor Edit Form */}
          {editingPerson && (
            <div className="max-w-lg mx-auto mt-8">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold text-slate-900 leading-tight">
                    Chỉnh sửa Giáo Phẩm
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingPerson(null)}
                  >
                    <X className="h-4 w-4" /> Hủy
                  </Button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSavePastor();
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="edit-pastor-title">Chức danh</Label>
                      <Input
                        id="edit-pastor-title"
                        type="text"
                        value={editPastorTitle}
                        onChange={(e) => setEditPastorTitle(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-phone">Số điện thoại</Label>
                      <Input
                        id="edit-pastor-phone"
                        type="tel"
                        value={editPastorPhone}
                        onChange={(e) => setEditPastorPhone(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-email">Email</Label>
                      <Input
                        id="edit-pastor-email"
                        type="email"
                        value={editPastorEmail}
                        onChange={(e) => setEditPastorEmail(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-status">Trạng thái</Label>
                      <Select
                        id="edit-pastor-status"
                        value={editPastorStatus}
                        onChange={(e) => setEditPastorStatus(e.target.value)}
                        className="w-full"
                      >
                        <option value="active">Hoạt động</option>
                        <option value="inactive">Ngưng hoạt động</option>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <Label>Quá trình hầu việc Chúa</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setEditPastorHistories((current) => [
                            ...current,
                            {
                              id: 0,
                              title: "",
                              workplace: "",
                              startYear: null,
                              endYear: null,
                              sortOrder: current.length,
                            },
                          ])
                        }
                      >
                        <Plus className="h-4 w-4" /> Thêm
                      </Button>
                    </div>

                    {editPastorHistories.map((history, index) => (
                      <div
                        key={`${history.id}-${index}`}
                        className="rounded-lg border border-slate-200 p-3 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <Label>Loại nơi hầu việc</Label>
                            <Select
                              value={history.locationType ?? ""}
                              onChange={(e) =>
                                setEditPastorHistories((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          locationType: e.target.value || null,
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full"
                            >
                              <option value="">Không có</option>
                              <option value="Hội Thánh">Hội Thánh</option>
                              <option value="Điểm nhóm">Điểm nhóm</option>
                              <option value="Hội nhánh">Hội nhánh</option>
                              <option value="Cơ quan">Cơ quan</option>
                            </Select>
                          </div>
                          <div>
                            <Label>Nơi hầu việc</Label>
                            <Input
                              type="text"
                              value={history.workplace}
                              onChange={(e) =>
                                setEditPastorHistories((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, workplace: e.target.value }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <Label>Chức vụ</Label>
                            <Input
                              type="text"
                              value={history.title}
                              onChange={(e) =>
                                setEditPastorHistories((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, title: e.target.value }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <Label>Năm bắt đầu</Label>
                            <Input
                              type="number"
                              value={history.startYear?.toString() ?? ""}
                              onChange={(e) =>
                                setEditPastorHistories((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          startYear: e.target.value
                                            ? Number(e.target.value)
                                            : null,
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <Label>Năm kết thúc</Label>
                            <Input
                              type="number"
                              value={history.endYear?.toString() ?? ""}
                              onChange={(e) =>
                                setEditPastorHistories((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          endYear: e.target.value
                                            ? Number(e.target.value)
                                            : null,
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Xóa quá trình hầu việc"
                            onClick={() =>
                              setEditPastorHistories((current) =>
                                current.filter(
                                  (_, itemIndex) => itemIndex !== index,
                                ),
                              )
                            }
                          >
                            <Trash2 className="h-4 w-4" /> Xóa
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setEditingPerson(null)}
                    >
                      Hủy
                    </Button>
                    <Button
                      variant="primary"
                      type="submit"
                      disabled={updatePastorMutation.isPending}
                    >
                      {updatePastorMutation.isPending
                        ? "Đang lưu..."
                        : "Lưu thay đổi"}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}

          {children}
        </ResponsiveSheet>

        {/* Organization Detail Sheet */}
        <ResponsiveSheet
          open={Boolean(selectedOrganization)}
          onOpenChange={(open) => !open && setSelectedOrganization(null)}
          title={selectedOrganization ? selectedOrganization.name : ""}
        >
          {selectedOrganization && selectedOrganization.pastors && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider leading-none">
                  Nhân sự
                </p>
                <div className="space-y-1.5">
                  {selectedOrganization.pastors.map((p: any) => (
                    <div
                      key={p.id || p.name}
                      onClick={() => handlePastorClickFromOrg(p)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          {p.title ? (
                            <div className="text-xs text-slate-500 leading-tight">
                              {p.title}
                            </div>
                          ) : null}
                          <div className="line-clamp-2 break-words text-xs font-medium text-slate-900 leading-tight">
                            {p.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
                          {p.role}
                        </span>
                      </div>
                    </div>
                  ))}
                  {selectedOrganization.pastors.length === 0 && (
                    <div className="text-xs text-slate-500 text-center py-4 leading-tight">
                      Chưa có mục sư nào được phân công
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </ResponsiveSheet>
      </div>

      {/* Church Edit Form */}
      {editingChurch && (
        <div className="max-w-lg mx-auto mt-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-slate-900 leading-tight">
                Chỉnh sửa Hội Thánh
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingChurch(null)}
              >
                <X className="h-4 w-4" /> Hủy
              </Button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveChurchFromPastorPage();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="edit-church-member-count">Số tín hữu</Label>
                  <Input
                    id="edit-church-member-count"
                    type="number"
                    value={editChurchMemberCount}
                    onChange={(e) => setEditChurchMemberCount(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-church-regular-attendance">
                    Tín hữu trung tín
                  </Label>
                  <Input
                    id="edit-church-regular-attendance"
                    type="number"
                    value={editChurchRegularAttendance}
                    onChange={(e) =>
                      setEditChurchRegularAttendance(e.target.value)
                    }
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="edit-church-new-address">
                    Địa chỉ mới (2026)
                  </Label>
                  <Input
                    id="edit-church-new-address"
                    type="text"
                    value={editChurchNewAddress}
                    onChange={(e) => setEditChurchNewAddress(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-church-new-ward">Phường / Xã</Label>
                  <Input
                    id="edit-church-new-ward"
                    type="text"
                    value={editChurchNewWard}
                    onChange={(e) => setEditChurchNewWard(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="edit-church-old-address">Địa chỉ cũ</Label>
                  <Input
                    id="edit-church-old-address"
                    type="text"
                    value={editChurchOldAddress}
                    onChange={(e) => setEditChurchOldAddress(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-church-founded-year">
                    Năm thành lập
                  </Label>
                  <Input
                    id="edit-church-founded-year"
                    type="number"
                    value={editChurchFoundedYear}
                    onChange={(e) => setEditChurchFoundedYear(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="edit-church-note">Ghi chú</Label>
                  <Textarea
                    id="edit-church-note"
                    value={editChurchNote}
                    onChange={(e) => setEditChurchNote(e.target.value)}
                    className="w-full min-h-20"
                  />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setEditingChurch(null)}
                >
                  Hủy
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={updateChurchFromPastorPageMutation.isPending}
                >
                  {updateChurchFromPastorPageMutation.isPending
                    ? "Đang lưu..."
                    : "Lưu thay đổi"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
