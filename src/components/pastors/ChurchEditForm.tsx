import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { X } from "lucide-react";
import type { usePastorEditState } from "@/hooks/use-pastor-edit-state";

type FormState = ReturnType<typeof usePastorEditState>;

export function ChurchEditForm({ form, saving, onSave }: { form: FormState; saving: boolean; onSave: () => void }) {
  return (
    <>
{form.editingChurch && (
        <div className="max-w-lg mx-auto mt-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-slate-900 leading-tight">
                Chỉnh sửa Hội Thánh
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => form.setEditingChurch(null)}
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
                  <Label htmlFor="edit-church-member-count">Số tín hữu</Label>
                  <Input
                    id="edit-church-member-count"
                    type="number"
                    value={form.editChurchMemberCount}
                    onChange={(e) => form.setEditChurchMemberCount(e.target.value)}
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
                    value={form.editChurchRegularAttendance}
                    onChange={(e) =>
                      form.setEditChurchRegularAttendance(e.target.value)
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
                    value={form.editChurchNewAddress}
                    onChange={(e) => form.setEditChurchNewAddress(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-church-new-ward">Phường / Xã</Label>
                  <Input
                    id="edit-church-new-ward"
                    type="text"
                    value={form.editChurchNewWard}
                    onChange={(e) => form.setEditChurchNewWard(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="edit-church-old-address">Địa chỉ cũ</Label>
                  <Input
                    id="edit-church-old-address"
                    type="text"
                    value={form.editChurchOldAddress}
                    onChange={(e) => form.setEditChurchOldAddress(e.target.value)}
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
                    value={form.editChurchFoundedYear}
                    onChange={(e) => form.setEditChurchFoundedYear(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="edit-church-note">Ghi chú</Label>
                  <Textarea
                    id="edit-church-note"
                    value={form.editChurchNote}
                    onChange={(e) => form.setEditChurchNote(e.target.value)}
                    className="w-full min-h-20"
                  />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => form.setEditingChurch(null)}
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
