import { getUser } from "@/lib/auth";
import { EditRequestForm } from "@/components/details/EditRequestForm";
import React from "react";
import { ChurchEditDetailsForm } from "@/components/churches/ChurchEditDetailsForm";
import { Calendar, MapPin, Search, User, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { cn, displayChurchName, displayPastorName } from "@/lib/utils";

export function ChurchDetailSheet(props: any) {
  const { openPastor, regionFilter, formFilter, search, selectedChurch, setSelectedChurch, churchPastors, detailLoading, pastorsLoading, detailError, pastorsError, isEditing, setIsEditing, availablePastors, pastorSearch, setPastorSearch, newPastorRole, editingPastor, setEditingPastor, roleSelectionFor, setRoleSelectionFor, editOldAddress, setEditOldAddress, editNewAddress, setEditNewAddress, editNewWard, setEditNewWard, editFoundedYear, setEditFoundedYear, editNote, setEditNote, editMemberCount, setEditMemberCount, editRegularAttendance, setEditRegularAttendance, editLegalType, setEditLegalType, editAutonomy, setEditAutonomy, editForm, editRegionCode, setEditRegionCode, name, form, legalType, autonomy, newAddress, pastorName, pastorRole, pastorPhone, memberCount, navigate, churchIdParam, addPastorMutation, removePastorMutation, data, isPending, updateChurchDetailsMutation, handleSaveChurch, onPopupClose, nested, children } = props;
  return (
    <ResponsiveSheet
      showCloseButton={false}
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
                {label}: —
              </Badge>
            ))}
          </div>
          <div className="space-y-3">
            {["Địa chỉ sau sáp nhập 2026", "Địa chỉ cũ"].map((label, index) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-wider leading-none mb-2",
                    index === 0 ? "text-indigo-600" : "text-slate-400",
                  )}
                >
                  {label}
                </p>
                <p className="text-sm text-slate-500 leading-tight">
                  —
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
                  <span>—</span>
                </p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase text-slate-400">
              Giáo phẩm
            </p>
            <p className="text-sm text-slate-500">
              {pastorsLoading
                ? "—"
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
              <EditRequestForm initialPastors={churchPastors} headerAction key={selectedChurch.id} targetType="church" targetId={selectedChurch.id} values={selectedChurch} />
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
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm font-medium text-slate-900 leading-tight">
                      {selectedChurch.newAddress ? (
                        <>
                          <span>{selectedChurch.newAddress}</span>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedChurch.newAddress)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:underline"
                          >
                            Xem bản đồ
                          </a>
                        </>
                      ) : (
                        "—"
                      )}
                    </div>
                  </div>

                  {selectedChurch.oldAddress && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                        Địa chỉ cũ
                      </p>
                      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-slate-700 leading-tight">
                        <span>{selectedChurch.oldAddress}</span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedChurch.oldAddress)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          Xem bản đồ
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(selectedChurch.form === "Chi hội" ||
                selectedChurch.form === "Hội nhánh" ||
                selectedChurch.form === "Điểm nhóm") && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-4 [container-type:inline-size]">
                    <p className="whitespace-nowrap text-[clamp(8px,10cqw,11px)] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-2">
                      Năm thành lập
                    </p>
                    <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-tight">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        disabled={detailLoading || detailError || getUser()?.role !== "admin"}
                        value={editFoundedYear ?? ""}
                        placeholder="-"
                        onChange={(e) => setEditFoundedYear(e.target.value)}
                        onBlur={() => {
                          if (getUser()?.role !== "admin") return;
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
                        disabled={detailLoading || detailError || getUser()?.role !== "admin"}
                        value={editMemberCount ?? ""}
                        placeholder="-"
                        onChange={(e) => setEditMemberCount(e.target.value)}
                        onBlur={() => {
                          if (getUser()?.role !== "admin") return;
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
                        disabled={detailLoading || detailError || getUser()?.role !== "admin"}
                        value={editRegularAttendance ?? ""}
                        placeholder="-"
                        onChange={(e) =>
                          setEditRegularAttendance(e.target.value)
                        }
                        onBlur={() => {
                          if (getUser()?.role !== "admin") return;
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
                  className="rounded-xl bg-slate-50 p-4 space-y-3"
                  aria-busy={pastorsLoading}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-0">
                      Giáo phẩm
                    </p>
                    {getUser()?.role === "admin" && (
                      <span className="text-xs font-medium text-indigo-600 leading-none">
                        Cập nhật
                      </span>
                    )}
                  </div>
                  {selectedChurch.pastorName ? (
                    <div className="space-y-2">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          openPastor({
                            id: selectedChurch.pastorId,
                            name: selectedChurch.pastorName!,
                            title: selectedChurch.pastorTitle,
                            phone: selectedChurch.pastorPhone,
                          })
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openPastor({
                              id: selectedChurch.pastorId,
                              name: selectedChurch.pastorName!,
                              title: selectedChurch.pastorTitle,
                              phone: selectedChurch.pastorPhone,
                            });
                          }
                        }}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 cursor-pointer hover:bg-slate-50"
                      >
                        <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="line-clamp-2 max-w-full wrap-break-word text-left text-sm font-medium text-slate-900 leading-tight">
                            {displayPastorName(
                              selectedChurch.pastorTitle,
                              selectedChurch.pastorName,
                            )}
                          </span>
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
                        </div>
                      </div>
                      {pastorsError && (
                        <p className="text-sm text-red-600" role="alert">Không thể tải giáo phẩm. Vui lòng đóng và mở lại.</p>
                      )}
                    </div>
                  ) : pastorsError ? (
                    <p className="text-sm text-slate-500" role="status">
                      Không thể tải giáo phẩm. Vui lòng đóng và mở lại.
                    </p>
                  ) : null}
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
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  openPastor(p);
                                }}
                                className="line-clamp-2 max-w-full wrap-break-word text-left text-sm font-medium text-slate-900 hover:text-indigo-600 leading-tight"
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
                                      onClick={() => {
                                        setRoleSelectionFor(
                                          isRoleSelecting
                                            ? null
                                            : (ap.id ?? null),
                                        );
                                      }}
                                      className="w-full text-left rounded-xl border border-slate-200 p-2 hover:bg-slate-50 transition-colors cursor-pointer"
                                    >
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <div className="w-full text-left items-center justify-between gap-2 p-2 hover:bg-slate-50 transition-colors">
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
                                        </div>
                                      </div>
                                      {isRoleSelecting && (
                                        <div
                                          onClick={(event) =>
                                            event.stopPropagation()
                                          }
                                          className="mt-1 rounded-lg bg-white py-2 cursor-default"
                                        >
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
              ) : selectedChurch.pastorName ? (
                <div className="rounded-xl bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider leading-none mb-0">
                      Giáo phẩm
                    </p>
                    {getUser()?.role === "admin" && (
                      <span className="text-xs font-medium text-indigo-600 leading-none">
                        Cập nhật
                      </span>
                    )}
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      openPastor({
                        id: selectedChurch.pastorId,
                        name: selectedChurch.pastorName!,
                        title: selectedChurch.pastorTitle,
                        phone: selectedChurch.pastorPhone,
                      })
                    }
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 cursor-pointer hover:bg-slate-50"
                  >
                    <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="line-clamp-2 max-w-full wrap-break-word text-sm font-medium text-slate-900 leading-tight">
                        {displayPastorName(selectedChurch.pastorTitle, selectedChurch.pastorName)}
                      </span>
                      {selectedChurch.pastorRole && (
                        <span className={cn("mt-1 block w-fit rounded-full px-2 py-0.5 text-[13px] font-bold leading-none", selectedChurch.pastorRole === "Quản nhiệm" ? "bg-indigo-50 text-indigo-700 border border-indigo-100" : "bg-slate-100 text-slate-600 border border-slate-200")}>
                          {selectedChurch.pastorRole}
                        </span>
                      )}
                    </div>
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
          ) : <ChurchEditDetailsForm {...props} />}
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
}
