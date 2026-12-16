import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { Plus, Trash2, X } from "lucide-react";
import type { usePastorEditState } from "@/hooks/use-pastor-edit-state";

type FormState = ReturnType<typeof usePastorEditState>;

export function PastorEditForm({ form, saving, onSave }: { form: FormState; saving: boolean; onSave: () => void }) {
  return (
    <>
      {form.editingPerson && (
            <div className="max-w-lg mx-auto mt-8">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold text-slate-900 leading-tight">
                    Chỉnh sửa Giáo Phẩm
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => form.setEditingPerson(null)}
                  >
                    <X className="h-4 w-4" /> Hủy
                  </Button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSave();
                  }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="edit-pastor-title">Chức danh</Label>
                      <Input
                        id="edit-pastor-title"
                        type="text"
                        value={form.editPastorTitle}
                        onChange={(e) => form.setEditPastorTitle(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-phone">Số điện thoại</Label>
                      <Input
                        id="edit-pastor-phone"
                        type="tel"
                        value={form.editPastorPhone}
                        onChange={(e) => form.setEditPastorPhone(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-email">Email</Label>
                      <Input
                        id="edit-pastor-email"
                        type="email"
                        value={form.editPastorEmail}
                        onChange={(e) => form.setEditPastorEmail(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-pastor-status">Trạng thái</Label>
                      <Select
                        id="edit-pastor-status"
                        value={form.editPastorStatus}
                        onChange={(e) => form.setEditPastorStatus(e.target.value)}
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
                          form.setEditPastorHistories((current) => [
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

                    {form.editPastorHistories.map((history, index) => (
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
                                form.setEditPastorHistories((current) =>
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
                                form.setEditPastorHistories((current) =>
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
                                form.setEditPastorHistories((current) =>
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
                                form.setEditPastorHistories((current) =>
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
                                form.setEditPastorHistories((current) =>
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
                              form.setEditPastorHistories((current) =>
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
                      onClick={() => form.setEditingPerson(null)}
                    >
                      Hủy
                    </Button>
                    <Button
                      variant="primary"
                      type="submit"
                      disabled={saving}
                    >
                      {saving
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
