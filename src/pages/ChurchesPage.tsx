import { useDetailPopups } from "@/components/details/detail-popup-context";
import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useParams, useNavigate } from "@tanstack/react-router";
import {
  Search,
  MoreVertical,
  MapPin,
  Phone,
  Users,
  GitBranch,
  User,
  Calendar,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Select, Label, Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import {
  cn,
  matchesPrefix,
  displayChurchName,
  displayPastorName,
  capitalize,
} from "@/lib/utils";
import { getUser, isAuthenticated } from "@/lib/auth";

type ChurchItem = {
  id: number;
  stt: number;
  code: string;
  form: string;
  legalType: string;
  autonomy: string | null;
  name: string;
  shortName: string;
  parentChurchId: number | null;
  parentChurchName: string | null;
  regionCode: string;
  regionName: string;
  foundedYear: number | null;
  oldWard: string | null;
  oldAddress: string | null;
  newAddress: string | null;
  newWard: string | null;
  isInHcm: boolean;
  memberCount: number;
  regularAttendanceCount: number;
  note: string | null;
  pastorId?: number | null;
  pastorName: string | null;
  pastorTitle: string | null;
  pastorRole: string | null;
  pastorPhone: string | null;
  affiliatedCount: number;
};

const formBadgeVariant = (form: string) => {
  switch (form) {
    case "Chi hội":
      return "primary";
    case "Điểm nhóm":
      return "tertiary";
    case "Hội nhánh":
      return "quaternary";
    default:
      return "default";
  }
};

const legalTypeBadgeVariant = (legalType: string) => {
  switch (legalType) {
    case "Chính thức":
      return "secondary";
    default:
      return "outline";
  }
};

type ChurchesPageProps = {
  popupChurchId?: number;
  onPopupClose?: () => void;
  nested?: boolean;
  children?: React.ReactNode;
};

export function ChurchDetailPopup({
  churchId,
  ...props
}: Omit<ChurchesPageProps, "popupChurchId" | "onPopupClose"> & {
  churchId: number;
  onClose: () => void;
}) {
  return (
    <ChurchesPage
      key={churchId}
      popupChurchId={churchId}
      onPopupClose={props.onClose}
      nested={props.nested}
    >
      {props.children}
    </ChurchesPage>
  );
}

export function ChurchesPage({
  popupChurchId,
  onPopupClose,
  nested = false,
  children,
}: ChurchesPageProps = {}) {
  const queryClient = useQueryClient();
  const { openChurch, openPastor } = useDetailPopups();
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [formFilter, setFormFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedChurch, setSelectedChurch] = useState<ChurchItem | null>(() =>
    popupChurchId
      ? (queryClient.getQueryData<ChurchItem>([
          "church-preview",
          popupChurchId,
        ]) ?? null)
      : null,
  );
  const [churchPastors, setChurchPastors] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(true);
  const [pastorsLoading, setPastorsLoading] = useState(true);
  const [detailError, setDetailError] = useState(false);
  const [pastorsError, setPastorsError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPastorManager, setShowPastorManager] = useState(false);
  const [availablePastors, setAvailablePastors] = useState<any[]>([]);
  const [pastorSearch, setPastorSearch] = useState("");
  const [selectedPastorId, setSelectedPastorId] = useState<number | null>(null);
  const [newPastorRole, setNewPastorRole] = useState<
    "Quản nhiệm" | "Kiêm nhiệm" | "Đặc trách" | "Phụ tá"
  >("Quản nhiệm");
  const [editingPastor, setEditingPastor] = useState<any>(null);
  const [roleSelectionFor, setRoleSelectionFor] = useState<number | null>(null);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editShortName, setEditShortName] = useState("");
  const [editOldAddress, setEditOldAddress] = useState("");
  const [editNewAddress, setEditNewAddress] = useState("");
  const [editNewWard, setEditNewWard] = useState("");
  const [editFoundedYear, setEditFoundedYear] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editMemberCount, setEditMemberCount] = useState("");
  const [editRegularAttendance, setEditRegularAttendance] = useState("");
  const [editLegalType, setEditLegalType] = useState<"Chính thức" | "Nội bộ">(
    "Chính thức",
  );
  const [editAutonomy, setEditAutonomy] = useState<"Tự lập" | "Tự dưỡng">(
    "Tự dưỡng",
  );
  const [editForm, setEditForm] = useState<
    "Chi hội" | "Điểm nhóm" | "Hội nhánh"
  >("Chi hội");
  const [editRegionCode, setEditRegionCode] = useState<
    "I" | "II" | "III" | "IV" | "V" | "VI"
  >("I");

  // Create form state
  const [name, setName] = useState("");
  const [form, setForm] = useState<"Chi hội" | "Điểm nhóm" | "Hội nhánh">(
    "Điểm nhóm",
  );
  const [legalType, setLegalType] = useState<"Chính thức" | "Nội bộ">(
    "Chính thức",
  );
  const [autonomy, setAutonomy] = useState<"Tự lập" | "Tự dưỡng">("Tự dưỡng");
  const [regionCode, setRegionCode] = useState<
    "I" | "II" | "III" | "IV" | "V" | "VI"
  >("I");
  const [parentChurchName, setParentChurchName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newWard, setNewWard] = useState("");
  const [pastorName, setPastorName] = useState("");
  const [pastorRole, setPastorRole] = useState<
    "Quản nhiệm" | "Kiêm nhiệm" | "Đặc trách"
  >("Đặc trách");
  const [pastorPhone, setPastorPhone] = useState("");
  const [memberCount, setMemberCount] = useState("60");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const params = useParams({ strict: false });
  const navigate = useNavigate();
  const churchIdParam = popupChurchId ?? null;
  const openedRouteChurch = useRef<string | null>(null);
  useEffect(() => {
    if (!params.churchId) openedRouteChurch.current = null;
    if (
      !popupChurchId &&
      params.churchId &&
      openedRouteChurch.current !== params.churchId
    ) {
      openedRouteChurch.current = params.churchId;
      openChurch(Number(params.churchId));
      navigate({
        to: "/churches",
        search: { region: regionFilter, form: formFilter },
        replace: true,
      });
    }
  }, [popupChurchId, params.churchId, openChurch, navigate]);

  // Open from the route immediately; requests never gate the popup.
  useEffect(() => {
    if (!churchIdParam) {
      setSelectedChurch(null);
      return;
    }
    let active = true;
    setSelectedChurch(
      queryClient.getQueryData<ChurchItem>(["church-preview", churchIdParam]) ??
        null,
    );
    setChurchPastors([]);
    setDetailLoading(true);
    setPastorsLoading(true);
    setDetailError(false);
    setPastorsError(false);
    setIsEditing(false);
    setEditingPastor(null);
    setShowPastorManager(false);

    const loadChurch = async () => {
      try {
        const church = await queryClient.fetchQuery({
          queryKey: ["church-detail", churchIdParam],
          staleTime: 5 * 60 * 1000,
          queryFn: async () => {
            const res = await api.api.churches[":id"].$get({
              param: { id: String(churchIdParam) },
            });
            if (!res.ok) throw new Error("Failed to load church");
            const json = await res.json();
            return json.church;
          },
        });
        if (active) {
          queryClient.setQueryData(["church-preview", churchIdParam], church);
          setSelectedChurch(church);
        }
      } catch {
        if (active) setDetailError(true);
      } finally {
        if (active) setDetailLoading(false);
      }
    };
    const loadPastors = async () => {
      try {
        const pastors = await queryClient.fetchQuery({
          queryKey: ["church-pastors", churchIdParam],
          staleTime: 5 * 60 * 1000,
          queryFn: async () => {
            const res = await api.api.churches[":id"].pastors.$get({
              param: { id: String(churchIdParam) },
            });
            if (!res.ok) throw new Error("Failed to load pastors");
            const json = await res.json();
            return json.pastors ?? [];
          },
        });
        if (active) setChurchPastors(pastors);
      } catch {
        if (active) setPastorsError(true);
      } finally {
        if (active) setPastorsLoading(false);
      }
    };
    void loadChurch();
    void loadPastors();
    return () => {
      active = false;
    };
  }, [churchIdParam, queryClient]);

  // Fetch available pastors for assignment
  const fetchAvailablePastors = async () => {
    try {
      const res = await api.api["giao-pham"].$get({
        query: { limit: "30", ...(pastorSearch ? { q: pastorSearch } : {}) },
      });
      if (res.ok) {
        const json = await res.json();
        setAvailablePastors(json.pastor ?? []);
      }
    } catch {}
  };

  useEffect(() => {
    if (popupChurchId && !showPastorManager && !isEditing) return;
    const timeout = setTimeout(() => {
      fetchAvailablePastors();
    }, 300);
    return () => clearTimeout(timeout);
  }, [pastorSearch, popupChurchId, showPastorManager, isEditing]);

  // Pastor assignment mutations
  const addPastorMutation = useMutation({
    mutationFn: async ({
      churchId,
      pastorId,
      role,
    }: {
      churchId: number;
      pastorId: number;
      role: string;
    }) => {
      const res = await api.api.churches[":id"]["pastors"].$post({
        param: { id: String(churchId) },
        json: { pastorId, role, isPrimary: true, assignmentType: "church" },
      });
      if (!res.ok) throw new Error("Failed to add pastor");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      if (selectedChurch && selectedChurch.id === vars.churchId) {
        refreshChurchPastors(vars.churchId);
      }
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
    },
  });

  const updatePastorAssignmentMutation = useMutation({
    mutationFn: async ({
      churchId,
      assignmentId,
      role,
      isPrimary,
    }: {
      churchId: number;
      assignmentId: number;
      role?: string;
      isPrimary?: boolean;
    }) => {
      const res = await api.api.churches[":id"]["pastors"][
        ":assignmentId"
      ].$patch({
        param: { id: String(churchId), assignmentId: String(assignmentId) },
        json: { role, isPrimary },
      });
      if (!res.ok) throw new Error("Failed to update assignment");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      if (selectedChurch && selectedChurch.id === vars.churchId) {
        refreshChurchPastors(vars.churchId);
      }
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
    },
  });

  const removePastorMutation = useMutation({
    mutationFn: async ({
      churchId,
      assignmentId,
    }: {
      churchId: number;
      assignmentId: number;
    }) => {
      const res = await api.api.churches[":id"]["pastors"][
        ":assignmentId"
      ].$delete({
        param: { id: String(churchId), assignmentId: String(assignmentId) },
      });
      if (!res.ok) throw new Error("Failed to remove pastor");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      if (selectedChurch && selectedChurch.id === vars.churchId) {
        refreshChurchPastors(vars.churchId);
      }
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
    },
  });

  const refreshChurchPastors = async (churchId: number) => {
    try {
      const res = await api.api.churches[":id"]["pastors"].$get({
        param: { id: String(churchId) },
      });
      if (res.ok) {
        const json = await res.json();
        const pastors = json.pastors ?? [];
        queryClient.setQueryData(["church-pastors", churchId], pastors);
        setChurchPastors(pastors);
      }
    } catch {}
  };

  useEffect(() => {
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (selectedChurch) {
      setEditFoundedYear(selectedChurch.foundedYear?.toString() ?? "");
      setEditMemberCount(selectedChurch.memberCount?.toString() ?? "");
      setEditRegularAttendance(
        selectedChurch.regularAttendanceCount?.toString() ?? "",
      );
    }
    if (selectedChurch && isEditing) {
      setEditName(selectedChurch.name);
      setEditShortName(selectedChurch.shortName);
      setEditOldAddress(selectedChurch.oldAddress ?? "");
      setEditNewAddress(selectedChurch.newAddress ?? "");
      setEditNewWard(selectedChurch.newWard ?? "");
      setEditNote(selectedChurch.note ?? "");
      setEditLegalType(
        (selectedChurch.legalType as "Chính thức" | "Nội bộ") ?? "Chính thức",
      );
      setEditAutonomy(
        (selectedChurch.autonomy as "Tự lập" | "Tự dưỡng") ?? "Tự dưỡng",
      );
      setEditForm(
        (selectedChurch.form as "Chi hội" | "Điểm nhóm" | "Hội nhánh") ??
          "Chi hội",
      );
      setEditRegionCode(
        (selectedChurch.regionCode as "I" | "II" | "III" | "IV" | "V" | "VI") ??
          "I",
      );
    }
  }, [selectedChurch, isEditing]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => setDebouncedSearch(val), 250);
  };

  const exportToExcel = () => {
    const rows = churchList.map((ch) => ({
      Mã: ch.code,
      "Tên Hội Thánh": ch.name,
      "Khu vực": ch.regionCode,
      "Hình thức": ch.form,
      "Mục sư": ch.pastorName ?? "",
      "Số thành viên": ch.memberCount,
      "Tín hữu trung tín": ch.regularAttendanceCount,
      "Địa chỉ mới": ch.newAddress ?? "",
      "Phường/Xã": ch.newWard ?? "",
      "Ghi chú": ch.note ?? "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh bộ Hội Thánh");
    XLSX.writeFile(
      workbook,
      `danh-bo-hoi-thanh-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  const printList = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Danh bộ Hội Thánh</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
            h1 { font-size: 18px; margin-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; font-size: 12px; }
            th { background: #f5f5f5; }
            .subtitle { font-size: 12px; color: #666; margin-bottom: 16px; }
          </style>
        </head>
        <body>
          <h1>Danh bộ Hội Thánh</h1>
          <div class="subtitle">Tổng số: ${totalChurches} cơ sở</div>
          <table>
            <thead>
              <tr>
                <th>Mã</th><th>Tên Hội Thánh</th><th>Khu vực</th><th>Hình thức</th><th>Mục sư</th><th>Số thành viên</th><th>Tín hữu trung tín</th>
              </tr>
            </thead>
            <tbody>
              ${churchList
                .map(
                  (ch) => `<tr>
                    <td>${ch.code}</td>
                    <td>${ch.name}</td>
                    <td>${ch.regionCode}</td>
                    <td>${ch.form}</td>
                    <td>${ch.pastorName ?? ""}</td>
                    <td>${ch.memberCount}</td>
                    <td>${ch.regularAttendanceCount}</td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  type ChurchPage = {
    churches: ChurchItem[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };

  const { data, isPending, isFetching, fetchNextPage, hasNextPage } =
    useInfiniteQuery<ChurchPage>({
      enabled: !popupChurchId,
      queryKey: ["churches", regionFilter, formFilter, debouncedSearch],
      queryFn: async ({ pageParam = 1 }) => {
        const res = await api.api.churches.$get({
          query: {
            region: regionFilter,
            form: formFilter,
            limit: "20",
            page: String(pageParam),
            ...(debouncedSearch ? { q: debouncedSearch } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load congregations");
        return (await res.json()) as ChurchPage;
      },
      initialPageParam: 1,
      getNextPageParam: (lastPage: ChurchPage) =>
        lastPage.hasMore ? lastPage.page + 1 : undefined,
    });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 1.0 },
    );
    const el = loadMoreRef.current;
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage]);

  const churchList = useMemo(() => {
    const query = debouncedSearch;
    return (data?.pages.flatMap((p) => p.churches) ?? []).filter((church) => {
      if (!query) return true;
      return (
        matchesPrefix(church.name, query) ||
        matchesPrefix(church.pastorName, query) ||
        matchesPrefix(church.parentChurchName, query)
      );
    });
  }, [data, debouncedSearch]);

  const totalChurches =
    data?.pages[data.pages.length - 1]?.total ?? churchList.length;

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.api.churches.$post({
        json: {
          name: name.trim(),
          form,
          legalType,
          autonomy: form === "Chi hội" ? autonomy : null,
          regionCode,
          parentChurchName: parentChurchName.trim() || null,
          newAddress: newAddress.trim(),
          newWard: newWard.trim(),
          pastorName: pastorName.trim() || null,
          pastorRole,
          pastorPhone: pastorPhone.trim() || null,
          memberCount: Number(memberCount) || 0,
        },
      });
      if (!res.ok) throw new Error("Failed to create congregation");
      return res.json();
    },
    onSuccess: () => {
      setCreateOpen(false);
      setName("");
      setNewAddress("");
      setNewWard("");
      setPastorName("");
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["pastor"] });
    },
  });

  const updateMembersMutation = useMutation({
    mutationFn: async ({
      id,
      memberCount,
      regularAttendanceCount,
    }: {
      id: number;
      memberCount: number;
      regularAttendanceCount: number;
    }) => {
      const res = await api.api.churches[":id"].$patch({
        param: { id: String(id) },
        json: { memberCount, regularAttendanceCount },
      });
      if (!res.ok) throw new Error("Failed to update member count");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      if (selectedChurch && selectedChurch.id === vars.id) {
        setSelectedChurch({
          ...selectedChurch,
          memberCount: vars.memberCount,
          regularAttendanceCount: vars.regularAttendanceCount,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const updateChurchDetailsMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: {
        name?: string;
        shortName?: string;
        oldAddress?: string | null;
        newAddress?: string;
        newWard?: string;
        foundedYear?: number | null;
        note?: string | null;
        memberCount?: number;
        regularAttendanceCount?: number;
      };
    }) => {
      const res = await api.api.churches[":id"].$patch({
        param: { id: String(id) },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update congregation details");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      if (selectedChurch && selectedChurch.id === vars.id) {
        setSelectedChurch({
          ...selectedChurch,
          ...vars.data,
        });
      }
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["churches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const handleSaveChurch = () => {
    if (!selectedChurch) return;
    updateChurchDetailsMutation.mutate({
      id: selectedChurch.id,
      data: {
        name: editName.trim() || undefined,
        shortName: editShortName.trim() || undefined,
        form: editForm,
        legalType: editLegalType,
        autonomy: editForm === "Chi hội" ? editAutonomy : null,
        regionCode: editRegionCode,
        oldAddress: editOldAddress.trim() || null,
        newAddress: editNewAddress.trim() || undefined,
        newWard: editNewWard.trim() || undefined,
        foundedYear: editFoundedYear ? Number(editFoundedYear) : null,
        note: editNote.trim() || null,
        memberCount: editMemberCount ? Number(editMemberCount) : undefined,
        regularAttendanceCount: editRegularAttendance
          ? Number(editRegularAttendance)
          : undefined,
      } as any,
    });
  };

  const detailPopup = (
    <ResponsiveSheet
      nested={nested}
      open={Boolean(churchIdParam || selectedChurch)}
      onOpenChange={(open) => {
        if (!open) {
          setSelectedChurch(null);
          if (onPopupClose) onPopupClose();
          else
            navigate({
              to: "/churches",
              search: { region: regionFilter, form: formFilter },
            });
        }
      }}
      title={
        selectedChurch
          ? displayChurchName(
              selectedChurch.form,
              selectedChurch.shortName ?? selectedChurch.name,
            )
          : "Thông tin Hội Thánh"
      }
      maxHeight="95vh"
    >
      {detailError && (
        <p role="alert" className="text-sm text-red-600">
          Không thể tải thông tin Hội Thánh. Vui lòng đóng và mở lại.
        </p>
      )}
      {!selectedChurch && (
        <div className="space-y-4" aria-busy={detailLoading}>
          <div className="flex flex-wrap gap-2">
            {["Pháp lý", "Tự trị", "Khu vực"].map((label) => (
              <Badge key={label} variant="default" className="px-3 py-1.5">
                {label}: {detailLoading ? "Đang tải" : "—"}
              </Badge>
            ))}
          </div>
          <div className="space-y-3">
            {["Địa chỉ sau sáp nhập 2026", "Địa chỉ cũ"].map((label, index) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className={cn(
                  "text-[11px] font-semibold uppercase tracking-wider leading-none mb-2",
                  index === 0 ? "text-indigo-600" : "text-slate-400",
                )}>
                  {label}
                </p>
                <p className="text-sm text-slate-500 leading-tight">
                  {detailLoading ? "Đang tải" : "—"}
                </p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Năm thành lập", Icon: Calendar },
              { label: "Số tín hữu", Icon: Users },
              { label: "Trung tín", Icon: Calendar },
            ].map(({ label, Icon }) => (
              <div key={label} className="min-w-0 rounded-xl bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                  {label}
                </p>
                <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-tight">
                  <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                  <span aria-label={detailLoading ? "Đang tải" : undefined}>—</span>
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase text-slate-400">Giáo phẩm</p>
            <p className="text-sm text-slate-500">
              {pastorsLoading
                ? "Đang tải"
                : pastorsError
                  ? "Không thể tải giáo phẩm"
                  : churchPastors.length
                    ? churchPastors
                        .map((p) => displayPastorName(p.title, p.name))
                        .join(", ")
                    : "Chưa có giáo phẩm phụ trách"}
            </p>
          </div>
        </div>
      )}
      {selectedChurch && (
        <div className={cn("space-y-4", isEditing && "pb-24")}>
          {!isEditing ? (
            /* ============ VIEW MODE ============ */
            <>
              <div className="flex flex-wrap gap-2">
                {selectedChurch.legalType !== "Cơ quan" && (
                  <Badge variant="default" className="px-3 py-1.5">
                    {selectedChurch.legalType}
                  </Badge>
                )}
                {(selectedChurch.form === "Chi hội" ||
                  selectedChurch.form === "Hội nhánh" ||
                  selectedChurch.form === "Điểm nhóm") &&
                  selectedChurch.autonomy && (
                    <Badge variant="default" className="px-3 py-1.5">
                      {selectedChurch.autonomy}
                    </Badge>
                  )}
                {(selectedChurch.form === "Chi hội" ||
                  selectedChurch.form === "Hội nhánh" ||
                  selectedChurch.form === "Điểm nhóm") && (
                  <Badge variant="default" className="px-3 py-1.5">
                    {selectedChurch.regionName ?? "Khu vực I"}
                  </Badge>
                )}
              </div>

              {(selectedChurch.form === "Chi hội" ||
                selectedChurch.form === "Hội nhánh" ||
                selectedChurch.form === "Điểm nhóm") && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase text-indigo-600 tracking-wider leading-none mb-2">
                      Địa chỉ sau sáp nhập 2026
                    </p>
                    <p className="text-sm font-medium text-slate-900 leading-tight">
                      {selectedChurch.newAddress ? (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedChurch.newAddress)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cursor-pointer"
                        >
                          {selectedChurch.newAddress}
                        </a>
                      ) : (
                        "—"
                      )}
                    </p>
                  </div>

                  {selectedChurch.oldAddress && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                        Địa chỉ cũ
                      </p>
                      <p className="mt-1 text-sm text-slate-700 leading-tight">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedChurch.oldAddress)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cursor-pointer"
                        >
                          {selectedChurch.oldAddress}
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(selectedChurch.form === "Chi hội" ||
                selectedChurch.form === "Hội nhánh" ||
                selectedChurch.form === "Điểm nhóm") && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                      Năm thành lập
                    </p>
                    <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-tight">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        disabled={detailLoading || detailError}
                        value={editFoundedYear ?? ""}
                        placeholder="-"
                        onChange={(e) => setEditFoundedYear(e.target.value)}
                        onBlur={() => {
                          updateChurchDetailsMutation.mutate({
                            id: selectedChurch!.id,
                            data: {
                              foundedYear: editFoundedYear
                                ? Number(editFoundedYear)
                                : null,
                            } as any,
                          });
                        }}
                        className="w-full text-base font-bold text-slate-900 border-none bg-transparent appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-none cursor-text"
                      />
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                      SỐ TÍN HỮU
                    </p>
                    <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-tight">
                      <Users className="h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        disabled={detailLoading || detailError}
                        value={editMemberCount ?? ""}
                        placeholder="-"
                        onChange={(e) => setEditMemberCount(e.target.value)}
                        onBlur={() => {
                          updateChurchDetailsMutation.mutate({
                            id: selectedChurch!.id,
                            data: {
                              memberCount: editMemberCount
                                ? Number(editMemberCount)
                                : null,
                            } as any,
                          });
                        }}
                        className="w-full text-base font-bold text-slate-900 border-none bg-transparent appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-none cursor-text"
                      />
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                      TRUNG TÍN
                    </p>
                    <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-tight">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        disabled={detailLoading || detailError}
                        value={editRegularAttendance ?? ""}
                        placeholder="-"
                        onChange={(e) =>
                          setEditRegularAttendance(e.target.value)
                        }
                        onBlur={() => {
                          updateChurchDetailsMutation.mutate({
                            id: selectedChurch!.id,
                            data: {
                              regularAttendanceCount: editRegularAttendance
                                ? Number(editRegularAttendance)
                                : null,
                            } as any,
                          });
                        }}
                        className="w-full text-base font-bold text-slate-900 border-none bg-transparent appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus-visible:outline-none focus-visible:ring-0 focus-visible:border-none cursor-text"
                      />
                    </p>
                  </div>
                </div>
              )}

              {pastorsLoading || pastorsError ? (
                <div
                  className="rounded-xl bg-slate-50 p-4"
                  aria-busy={pastorsLoading}
                >
                  <p className="mb-2 text-[11px] font-semibold uppercase text-slate-400">
                    Giáo phẩm
                  </p>
                  {selectedChurch.pastorName ? (
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
                      <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            openPastor({
                              id: selectedChurch.pastorId,
                              name: selectedChurch.pastorName!,
                              title: selectedChurch.pastorTitle,
                              phone: selectedChurch.pastorPhone,
                            })
                          }
                          className="line-clamp-2 max-w-full break-words text-left text-sm font-medium text-slate-900 hover:text-indigo-600 leading-tight"
                        >
                          {displayPastorName(
                            selectedChurch.pastorTitle,
                            selectedChurch.pastorName,
                          )}
                        </button>
                        {selectedChurch.pastorRole && (
                          <span
                            className={cn(
                              "mt-1 block w-fit rounded-full px-2 py-0.5 text-[13px] font-bold leading-none",
                              selectedChurch.pastorRole === "Quản nhiệm"
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                : "bg-slate-100 text-slate-600 border border-slate-200",
                            )}
                          >
                            {selectedChurch.pastorRole}
                          </span>
                        )}
                        {selectedChurch.pastorPhone && (
                          <a
                            href={`tel:${selectedChurch.pastorPhone}`}
                            className="mt-1 flex items-center gap-1 text-sm text-indigo-600"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {selectedChurch.pastorPhone}
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500" role="status">
                      {pastorsLoading
                        ? "Đang tải"
                        : "Không thể tải giáo phẩm. Vui lòng đóng và mở lại."}
                    </p>
                  )}
                </div>
              ) : churchPastors.length > 0 ? (
                <div className="rounded-xl bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-0">
                      Giáo phẩm
                    </p>
                    <a
                      onClick={(e) => {
                        e.preventDefault();
                        if (editingPastor) setEditingPastor(null);
                        else setEditingPastor(churchPastors[0]);
                      }}
                      className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer leading-none"
                    >
                      {editingPastor ? "Đóng" : "Cập nhật"}
                    </a>
                  </div>
                  <div className="space-y-2">
                    {[...churchPastors]
                      .sort((a, b) => {
                        const aIsQuanNhiem = a.role === "Quản nhiệm";
                        const bIsQuanNhiem = b.role === "Quản nhiệm";
                        if (aIsQuanNhiem !== bIsQuanNhiem)
                          return aIsQuanNhiem ? -1 : 1;
                        const aLast = a.name.trim().split(/\s+/).pop() ?? "";
                        const bLast = b.name.trim().split(/\s+/).pop() ?? "";
                        return aLast.localeCompare(bLast, "vi", {
                          sensitivity: "base",
                        });
                      })
                      .map((p) => (
                        <div
                          key={p.id || p.name}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openPastor(p)}
                                className="line-clamp-2 max-w-full break-words text-left text-sm font-medium text-slate-900 hover:text-indigo-600 leading-tight"
                              >
                                {p.title ? `${p.title} ` : ""}
                                {p.name}
                              </button>
                              <span
                                className={cn(
                                  "mt-1 block w-fit rounded-full px-2 py-0.5 text-[13px] font-bold leading-none",
                                  p.role === "Quản nhiệm"
                                    ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                    : "bg-slate-100 text-slate-600 border border-slate-200",
                                )}
                              >
                                {p.role}
                              </span>
                            </div>
                          </div>
                          {editingPastor && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                removePastorMutation.mutate({
                                  churchId: selectedChurch!.id,
                                  assignmentId: p.id,
                                })
                              }
                              disabled={removePastorMutation.isPending}
                              className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      ))}
                    {editingPastor && (
                      <div className="mt-3 space-y-2 pt-3">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                          <Input
                            type="search"
                            value={pastorSearch}
                            onChange={(e) => setPastorSearch(e.target.value)}
                            placeholder="Tìm giáo phẩm mới..."
                            className="pl-9 focus-visible:outline-none focus-visible:ring-0 focus-visible:border-none"
                          />
                        </div>
                        <div className="h-48 overflow-y-auto space-y-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
                          {pastorSearch.length > 0 ? (
                            availablePastors.length > 0 ? (
                              availablePastors
                                .filter(
                                  (ap) =>
                                    !churchPastors.some(
                                      (cp) =>
                                        cp.id === ap.id || cp.name === ap.name,
                                    ),
                                )
                                .map((ap) => {
                                  const isRoleSelecting =
                                    roleSelectionFor === ap.id;
                                  return (
                                    <div
                                      key={ap.id || ap.name}
                                      className="w-full text-left rounded-xl border border-slate-200 p-2 hover:bg-slate-50 transition-colors"
                                    >
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRoleSelectionFor(
                                              isRoleSelecting
                                                ? null
                                                : (ap.id ?? null),
                                            );
                                          }}
                                          className="w-full text-left items-center justify-between gap-2 p-2 hover:bg-slate-50 transition-colors"
                                        >
                                          <div>
                                            <div className="font-medium text-xs text-slate-900 leading-tight">
                                              {ap.title ? `${ap.title} ` : ""}
                                              {ap.name}
                                            </div>
                                            <div className="text-xs text-slate-500 leading-tight">
                                              {ap.chucVu || "—"}
                                              {ap.assignments.length > 0 &&
                                                ` · ${
                                                  ap.assignments[0].churchName
                                                }`}
                                            </div>
                                          </div>
                                        </button>
                                      </div>
                                      {isRoleSelecting && (
                                        <div className="mt-1 rounded-lg bg-white py-2">
                                          {[
                                            "Quản nhiệm",
                                            "Kiêm nhiệm",
                                            "Đặc trách",
                                            "Phụ tá",
                                          ].map((role) => (
                                            <label
                                              key={role}
                                              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-900 cursor-pointer hover:bg-slate-50 transition-colors"
                                            >
                                              <input
                                                type="radio"
                                                name={`role-${ap.id}`}
                                                value={role}
                                                onChange={() => {
                                                  addPastorMutation.mutate({
                                                    churchId:
                                                      selectedChurch!.id,
                                                    pastorId: ap.id ?? 0,
                                                    role: role as any,
                                                  });
                                                  setRoleSelectionFor(null);
                                                }}
                                                className="h-4 w-4 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                                              />
                                              <span>{role}</span>
                                            </label>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                            ) : (
                              <div className="w-full py-3 text-center">
                                <p className="text-xs text-slate-400 leading-tight">
                                  Không có giáo phẩm nào để gán
                                </p>
                              </div>
                            )
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white/50 p-6 text-center">
                  <p className="text-xs text-slate-400 leading-tight">
                    Chưa có giáo phẩm phụ trách
                  </p>
                </div>
              )}
            </>
          ) : (
            /* ============ EDIT MODE ============ */
            <>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-legal-type">Pháp lý & Tự trị</Label>
                    <Select
                      id="edit-legal-type"
                      value={editLegalType}
                      onChange={(e) =>
                        setEditLegalType(
                          e.target.value as "Chính thức" | "Nội bộ",
                        )
                      }
                      className="w-full"
                    >
                      <option value="Chính thức">Chính thức</option>
                      <option value="Nội bộ">Nội bộ</option>
                    </Select>
                    {editForm === "Chi hội" && (
                      <div className="mt-3">
                        <Label htmlFor="edit-autonomy">Tự trị</Label>
                        <Select
                          id="edit-autonomy"
                          value={editAutonomy}
                          onChange={(e) =>
                            setEditAutonomy(
                              e.target.value as "Tự lập" | "Tự dưỡng",
                            )
                          }
                          className="w-full"
                        >
                          <option value="Tự lập">Tự lập</option>
                          <option value="Tự dưỡng">Tự dưỡng</option>
                        </Select>
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-founded-year">Năm thành lập</Label>
                    <Input
                      id="edit-founded-year"
                      type="number"
                      value={editFoundedYear}
                      onChange={(e) => setEditFoundedYear(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-region-code">Khu vực</Label>
                    <Select
                      id="edit-region-code"
                      value={editRegionCode}
                      onChange={(e) =>
                        setEditRegionCode(
                          e.target.value as
                            | "I"
                            | "II"
                            | "III"
                            | "IV"
                            | "V"
                            | "VI",
                        )
                      }
                      className="w-full"
                    >
                      <option value="I">Khu vực I</option>
                      <option value="II">Khu vực II</option>
                      <option value="III">Khu vực III</option>
                      <option value="IV">Khu vực IV</option>
                      <option value="V">Khu vực V</option>
                      <option value="VI">Khu vực VI</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-new-address">Địa chỉ mới (2026)</Label>
                    <Input
                      id="edit-new-address"
                      type="text"
                      value={editNewAddress}
                      onChange={(e) => setEditNewAddress(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-new-ward">Phường / Xã</Label>
                    <Input
                      id="edit-new-ward"
                      type="text"
                      value={editNewWard}
                      onChange={(e) => setEditNewWard(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-old-address">Địa chỉ cũ</Label>
                    <Input
                      id="edit-old-address"
                      type="text"
                      value={editOldAddress}
                      onChange={(e) => setEditOldAddress(e.target.value)}
                      placeholder="Nhập địa chỉ trước sáp nhập (nếu có)..."
                      className="w-full text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-member-count">SỐ TÍN HỮU</Label>
                    <Input
                      id="edit-member-count"
                      type="number"
                      value={editMemberCount}
                      onChange={(e) => setEditMemberCount(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Label htmlFor="edit-regular-attendance">TRUNG TÍN</Label>
                    <Input
                      id="edit-regular-attendance"
                      type="number"
                      value={editRegularAttendance}
                      onChange={(e) => setEditRegularAttendance(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <Label htmlFor="edit-note">Ghi chú</Label>
                  <Textarea
                    id="edit-note"
                    value={editNote}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setEditNote(e.target.value)
                    }
                    className="w-full min-h-20"
                  />
                </div>

                {/* Clergy assignment */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                  <div>
                    <Label htmlFor="edit-pastor-manager">
                      Giáo phẩm phụ trách
                    </Label>
                    <div className="space-y-2">
                      {churchPastors.length > 0 ? (
                        <div className="space-y-1.5">
                          {[...churchPastors]
                            .sort((a, b) => {
                              const aIsQuanNhiem = a.role === "Quản nhiệm";
                              const bIsQuanNhiem = b.role === "Quản nhiệm";
                              if (aIsQuanNhiem !== bIsQuanNhiem)
                                return aIsQuanNhiem ? -1 : 1;
                              const aLast =
                                a.name.trim().split(/\s+/).pop() ?? "";
                              const bLast =
                                b.name.trim().split(/\s+/).pop() ?? "";
                              return aLast.localeCompare(bLast, "vi", {
                                sensitivity: "base",
                              });
                            })
                            .map((p) => (
                              <div
                                key={p.id || p.name}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
                              >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-slate-900 truncate leading-tight">
                                      {p.title ? `${p.title} ` : ""}
                                      {p.name}
                                    </p>
                                    <span
                                      className={cn(
                                        "inline-block rounded-full px-2 py-0.5 text-[13px] font-bold leading-none",
                                        p.role === "Quản nhiệm"
                                          ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                          : "bg-slate-100 text-slate-600 border border-slate-200",
                                      )}
                                    >
                                      {p.role}
                                    </span>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    removePastorMutation.mutate({
                                      churchId: selectedChurch!.id,
                                      assignmentId: p.id,
                                    })
                                  }
                                  disabled={removePastorMutation.isPending}
                                  className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white/50 p-4 text-center">
                          <p className="text-xs text-slate-400 leading-tight">
                            Chưa có giáo phẩm phụ trách
                          </p>
                        </div>
                      )}
                      <div className="space-y-2 pt-2 border-t border-slate-200/50">
                        <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-1">
                          Gợi ý / Danh sách giáo phẩm
                        </p>
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                          <Input
                            type="search"
                            value={pastorSearch}
                            onChange={(e) => setPastorSearch(e.target.value)}
                            placeholder="Tìm tên Mục sư, Truyền đạo..."
                            className="pl-9"
                          />
                        </div>
                        {availablePastors.length > 0 ? (
                          <div className="h-48 overflow-y-auto space-y-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
                            {availablePastors
                              .filter(
                                (ap) =>
                                  !churchPastors.some(
                                    (cp) =>
                                      cp.id === ap.id || cp.name === ap.name,
                                  ),
                              )
                              .map((ap) => (
                                <button
                                  key={ap.id || ap.name}
                                  type="button"
                                  onClick={() =>
                                    addPastorMutation.mutate({
                                      churchId: selectedChurch!.id,
                                      pastorId: ap.id as number,
                                      role: newPastorRole,
                                    })
                                  }
                                  className="w-full text-left rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div>
                                      <div className="font-medium text-xs text-slate-900 leading-tight">
                                        {ap.title ? `${ap.title} ` : ""}
                                        {ap.name}
                                      </div>
                                      <div className="text-xs text-slate-500 leading-tight">
                                        {ap.chucVu || "—"}
                                        {ap.assignments.length > 0 &&
                                          ` · ${ap.assignments[0].churchName}`}
                                      </div>
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="p-1 text-xs"
                                    >
                                      + Thêm
                                    </Button>
                                  </div>
                                </button>
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 leading-tight">
                            Không có giáo phẩm nào để gán
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
          {isEditing && (
            <div className="sticky bottom-0 z-10 flex items-center justify-end gap-2 pt-4 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-sm">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(false)}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveChurch}
                disabled={updateChurchDetailsMutation.isPending}
              >
                {updateChurchDetailsMutation.isPending
                  ? "Đang lưu..."
                  : "Lưu thay đổi"}
              </Button>
            </div>
          )}
        </div>
      )}
      {children}
    </ResponsiveSheet>
  );

  if (popupChurchId) return detailPopup;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
            Danh bộ Hội Thánh ({totalChurches})
          </h1>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Chi hội, Hội nhánh & Điểm nhóm trực thuộc - Kèm địa chỉ cũ & sau sáp
            nhập 2026
          </p>
        </div>

        <Button size="icon" variant="outline" onClick={() => setMenuOpen(true)}>
          <MoreVertical className="h-5 w-5" />
        </Button>
      </div>

      {/* Action Menu */}
      <ResponsiveSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title="Hành động"
      >
        <div className="space-y-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              exportToExcel();
              setMenuOpen(false);
            }}
            className="w-full text-left justify-between"
          >
            <span>Xuất Excel</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              printList();
              setMenuOpen(false);
            }}
            className="w-full text-left justify-between"
          >
            <span>In danh sách</span>
          </Button>
        </div>
      </ResponsiveSheet>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="search"
          value={search}
          onChange={handleSearchChange}
          placeholder="Tìm tên Hội Thánh, Mục sư quản nhiệm, phường/xã mới hoặc địa chỉ..."
          className="pl-10"
        />
      </div>

      {/* Region & Form Filter Pills */}
      <div className="space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
          {["ALL", "I", "II", "III", "IV", "V", "VI"].map((kv) => (
            <button
              key={kv}
              type="button"
              onClick={() => setRegionFilter(kv)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer min-h-9",
                regionFilter === kv
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100",
              )}
            >
              {kv === "ALL" ? "Tất cả KV" : `Khu vực ${kv}`}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
          {["ALL", "Chi hội", "Điểm nhóm", "Hội nhánh"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormFilter(f)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer min-h-9",
                formFilter === f
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50",
              )}
            >
              {f === "ALL" ? "Mọi hình thức" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Congregation Cards */}
      {(isPending || isFetching) && churchList.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white border border-slate-200/70 animate-pulse"
            />
          ))}
        </div>
      ) : churchList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-xs font-medium text-slate-900">
            Không tìm thấy cơ sở phù hợp
          </p>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Thử thay đổi bộ lọc Khu vực hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {churchList.map((ch) => (
            <div
              key={ch.id}
              onClick={() => {
                queryClient.setQueryData(["church-preview", ch.id], ch);
                openChurch(ch.id);
              }}
              className="rounded-xl border border-slate-200/80 bg-white p-4 hover:border-indigo-300 transition-colors active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default" className="px-2 font-mono">
                      KV {ch.regionCode}
                    </Badge>
                    <Badge variant={formBadgeVariant(ch.form)}>{ch.form}</Badge>
                    <Badge variant={legalTypeBadgeVariant(ch.legalType)}>
                      {ch.legalType}
                    </Badge>
                    {ch.autonomy && (
                      <Badge
                        variant="default"
                        className="bg-slate-900 text-white border-transparent"
                      >
                        {ch.autonomy}
                      </Badge>
                    )}
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-slate-900 leading-tight">
                    {displayChurchName(ch.form, ch.shortName ?? ch.name)}
                  </h3>

                  {ch.parentChurchName && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 leading-tight">
                      <GitBranch className="h-3.5 w-3.5" />
                      <span>Hội Thánh {capitalize(ch.parentChurchName)}</span>
                    </p>
                  )}

                  <p className="mt-1.5 text-sm text-slate-600 flex items-start gap-1.5 leading-snug">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
                    {ch.newAddress || ch.oldAddress ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((ch.newAddress || ch.oldAddress) as string)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cursor-pointer"
                      >
                        {ch.newAddress || ch.oldAddress}
                      </a>
                    ) : (
                      <span>Đang cập nhật địa chỉ</span>
                    )}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-1.5 text-xs font-bold text-slate-900">
                    <Users className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{ch.memberCount.toLocaleString("vi-VN")}</span>
                  </div>
                  {ch.affiliatedCount > 0 && (
                    <p className="mt-1 text-xs font-medium text-indigo-600 leading-tight">
                      +{ch.affiliatedCount} ĐN/HN
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 leading-tight">
                <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                  <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {ch.pastorName ? (
                    <>
                      <strong className="min-w-0 line-clamp-2 break-words text-slate-800">
                        {displayPastorName(ch.pastorTitle, ch.pastorName)}
                      </strong>
                      {ch.pastorRole && (
                        <span className="ml-1 text-xs font-medium text-slate-400">
                          ({ch.pastorRole})
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="italic text-slate-400">
                      Khuyết Quản nhiệm
                    </span>
                  )}
                </span>

                {ch.pastorPhone && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 leading-tight">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <a
                      href={`tel:${ch.pastorPhone}`}
                      className="hover:underline cursor-pointer"
                    >
                      {ch.pastorPhone}
                    </a>
                  </span>
                )}
              </div>
            </div>
          ))}
          {isFetching && churchList.length > 0 && (
            <div className="text-center py-4 text-sm text-slate-500 leading-tight">
              Đang tải thêm…
            </div>
          )}
          <div ref={loadMoreRef} className="h-px" />
        </div>
      )}
    </div>
  );
}
