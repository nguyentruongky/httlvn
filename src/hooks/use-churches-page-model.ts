import { useDetailPopups } from "@/components/details/detail-popup-context";
import { useState, useRef, useEffect } from "react";
import type React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "@tanstack/react-router";
import * as XLSX from "xlsx";
import { api } from "@/lib/api";
import { getUser, isAuthenticated } from "@/lib/auth";
import type { ChurchItem, ChurchesPageProps } from "@/pages/ChurchesPage";
import { useChurchDirectory } from "@/hooks/use-church-directory";

export function useChurchesPageModel({ popupChurchId, onPopupClose, nested = false, children }: ChurchesPageProps) {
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

  const {
    data,
    isPending,
    isFetching,
    fetchNextPage,
    hasNextPage,
    churchList,
    total: totalChurches,
  } = useChurchDirectory(regionFilter, formFilter, debouncedSearch, !popupChurchId, loadMoreRef);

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

  return { queryClient, openChurch, openPastor, regionFilter, setRegionFilter, formFilter, setFormFilter, search, setSearch, selectedChurch, setSelectedChurch, churchPastors, setChurchPastors, detailLoading, setDetailLoading, pastorsLoading, setPastorsLoading, detailError, setDetailError, pastorsError, setPastorsError, createOpen, setCreateOpen, menuOpen, setMenuOpen, isEditing, setIsEditing, showPastorManager, setShowPastorManager, availablePastors, setAvailablePastors, pastorSearch, setPastorSearch, selectedPastorId, setSelectedPastorId, newPastorRole, setNewPastorRole, editingPastor, setEditingPastor, roleSelectionFor, setRoleSelectionFor, editName, setEditName, editShortName, setEditShortName, editOldAddress, setEditOldAddress, editNewAddress, setEditNewAddress, editNewWard, setEditNewWard, editFoundedYear, setEditFoundedYear, editNote, setEditNote, editMemberCount, setEditMemberCount, editRegularAttendance, setEditRegularAttendance, editLegalType, setEditLegalType, editAutonomy, setEditAutonomy, editForm, setEditForm, editRegionCode, setEditRegionCode, name, setName, form, setForm, legalType, setLegalType, autonomy, setAutonomy, regionCode, setRegionCode, parentChurchName, setParentChurchName, newAddress, setNewAddress, newWard, setNewWard, pastorName, setPastorName, pastorRole, setPastorRole, pastorPhone, setPastorPhone, memberCount, setMemberCount, debouncedSearch, setDebouncedSearch, searchTimeout, loadMoreRef, params, navigate, churchIdParam, openedRouteChurch, fetchAvailablePastors, addPastorMutation, updatePastorAssignmentMutation, removePastorMutation, refreshChurchPastors, handleSearchChange, exportToExcel, printList, data, isPending, isFetching, fetchNextPage, hasNextPage, churchList, totalChurches, createMutation, updateMembersMutation, updateChurchDetailsMutation, handleSaveChurch, popupChurchId, onPopupClose, nested, children };
}
