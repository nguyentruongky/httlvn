import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { User, X } from "lucide-react";

export function ChurchEditDetailsForm(props: any) {
  const { selectedChurch, churchPastors, availablePastors, pastorSearch, setPastorSearch, newPastorRole, editOldAddress, setEditOldAddress, editNewAddress, setEditNewAddress, editNewWard, setEditNewWard, editFoundedYear, setEditFoundedYear, editNote, setEditNote, editMemberCount, setEditMemberCount, editRegularAttendance, setEditRegularAttendance, editLegalType, setEditLegalType, editAutonomy, setEditAutonomy, editForm, editRegionCode, setEditRegionCode, name, autonomy, addPastorMutation, removePastorMutation, isPending } = props;
  return (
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
  );
}
