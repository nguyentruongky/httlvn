import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Input,
  Label,
  LabeledInput,
  LabeledSelect,
} from "@/components/ui/form";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { normalizeSearchQuery } from "@/lib/vietnamese";
import type {
  MinistryChurchOption,
  MinistryContactRequest,
} from "./MinistryContactStepView";

type MinistryContactFormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: string[];
  initialDepartment: string;
  churches: MinistryChurchOption[];
  churchesLoading: boolean;
  churchesError: boolean;
  onSubmit: (request: MinistryContactRequest) => Promise<void>;
};

export function MinistryContactFormSheet({
  open,
  onOpenChange,
  departments,
  initialDepartment,
  churches,
  churchesLoading,
  churchesError,
  onSubmit,
}: MinistryContactFormSheetProps) {
  const idPrefix = useId();
  const formId = `${idPrefix}-ministry-contact-form`;
  const churchSearchId = `${idPrefix}-ministry-church-search`;
  const churchOptionsId = `${idPrefix}-ministry-church-options`;
  const [department, setDepartment] = useState(initialDepartment);
  const [churchId, setChurchId] = useState("");
  const [churchSearch, setChurchSearch] = useState("");
  const [churchPickerOpen, setChurchPickerOpen] = useState(false);
  const [personName, setPersonName] = useState("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDepartment(initialDepartment);
    setChurchId("");
    setChurchSearch("");
    setChurchPickerOpen(false);
    setPersonName("");
    setNote("");
    setEmail("");
    setPhone("");
    setError("");
    setSubmitting(false);
  }, [open, initialDepartment]);

  const filteredChurches = churches.filter((church) =>
    normalizeSearchQuery(church.name).startsWith(
      normalizeSearchQuery(churchSearch.trim()),
    ),
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!churchId) {
      setError("Vui lòng chọn Hội Thánh.");
      return;
    }
    if (!personName.trim()) {
      setError("Vui lòng nhập họ và tên người phụ trách.");
      return;
    }
    if (email.trim()) {
      const emailInput = document.getElementById(
        `${idPrefix}-ministry-person-email`,
      ) as HTMLInputElement | null;
      if (emailInput && !emailInput.checkValidity()) {
        emailInput.reportValidity();
        return;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit({
        department,
        churchId: Number(churchId),
        personName: personName.trim(),
        note: note.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      onOpenChange(false);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Không thể gửi thông tin.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Bổ sung thông tin người phụ trách"
      description="Thông tin sẽ được gửi để quản trị viên duyệt trước khi cập nhật danh sách."
      desktopPosition="center"
      maxHeight="90dvh"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
            className="w-full border-0 sm:w-auto"
          >
            Hủy
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={submitting}
            className="min-h-12 w-full sm:w-auto"
          >
            {submitting ? "Đang gửi…" : "Gửi thông tin"}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        className="grid gap-x-5 gap-y-6 pb-5 sm:grid-cols-2"
        onSubmit={submit}
      >
        <LabeledSelect
          id="ministry-department"
          label="Mục vụ"
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
        >
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </LabeledSelect>

        <div
          className="relative min-w-0"
          onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (
              !(nextTarget instanceof Node) ||
              !event.currentTarget.contains(nextTarget)
            ) {
              setChurchPickerOpen(false);
            }
          }}
        >
          <Label
            htmlFor={churchSearchId}
            className="mb-1 block text-xs font-semibold tracking-wide text-slate-600"
          >
            Hội Thánh
          </Label>
          <Input
            id={churchSearchId}
            value={churchSearch}
            onChange={(event) => {
              setChurchSearch(event.target.value);
              setChurchId("");
              setChurchPickerOpen(true);
              setError("");
            }}
            onFocus={() => setChurchPickerOpen(true)}
            placeholder="Tìm và chọn Hội Thánh"
            autoComplete="off"
            aria-expanded={churchPickerOpen}
            aria-controls={churchOptionsId}
            role="combobox"
            aria-autocomplete="list"
          />
          {churchPickerOpen && (
            <div
              id={churchOptionsId}
              role="listbox"
              aria-label="Danh sách Hội Thánh"
              className="absolute inset-x-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
            >
              {filteredChurches.length ? (
                filteredChurches.slice(0, 40).map((church) => (
                  <button
                    key={church.id}
                    type="button"
                    role="option"
                    aria-selected={String(church.id) === churchId}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setChurchId(String(church.id));
                      setChurchSearch(church.name);
                      setChurchPickerOpen(false);
                      setError("");
                    }}
                    className="block min-h-10 w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50"
                  >
                    {church.name}
                  </button>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-slate-500">
                  {churchesLoading
                    ? "Đang tải danh sách Hội Thánh..."
                    : churchesError
                      ? "Không tải được danh sách Hội Thánh."
                      : churches.length
                        ? "Không tìm thấy Hội Thánh."
                        : "Chưa có Hội Thánh trong danh sách."}
                </p>
              )}
            </div>
          )}
        </div>

        <LabeledInput
          id={`${idPrefix}-ministry-person-name`}
          label="Họ và tên người phụ trách"
          required
          maxLength={200}
          value={personName}
          onChange={(event) => setPersonName(event.target.value)}
          autoComplete="name"
        />
        <LabeledInput
          id={`${idPrefix}-ministry-person-note`}
          label="Vai trò / ghi chú"
          maxLength={300}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <LabeledInput
          id={`${idPrefix}-ministry-person-email`}
          label="Email"
          type="email"
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />
        <LabeledInput
          id={`${idPrefix}-ministry-person-phone`}
          label="Số điện thoại"
          type="tel"
          maxLength={50}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          autoComplete="tel"
        />
        {error && (
          <p role="alert" className="sm:col-span-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </form>
    </ResponsiveSheet>
  );
}
