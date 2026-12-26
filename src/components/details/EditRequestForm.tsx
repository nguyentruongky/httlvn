import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft } from "lucide-react";
import {
  churchFields,
  pastorFields,
  numericFields,
  churchChanges,
  pastorChanges,
  type Changes,
} from "@/shared/edit-requests";
import { Button } from "@/components/ui/button";
import { RoleSelect } from "./RoleSelect";
import { Input, Label } from "@/components/ui/form";
import { displayChurchName, displayPastorName } from "@/lib/utils";
import {
  SheetHeaderAction,
  SheetMobileHeaderAction,
} from "@/components/ui/responsive-sheet";

export interface PastorHistoryDraft {
  id: string;
  historyId?: number;
  role: string;
  startYear: string;
  endYear: string;
  churchOrOrgName: string;
}

export interface ChurchPastorUpdateDraft {
  id: string;
  pastorName: string;
  pastorId?: number;
  role: string;
}

const createEmptyHistory = (): PastorHistoryDraft => ({
  role: "",
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  startYear: "",
  endYear: "",
  churchOrOrgName: "",
});

const createEmptyPastorUpdate = (): ChurchPastorUpdateDraft => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  pastorName: "",
  role: "Quản nhiệm",
});

const REQUIRED_KEYS = new Set([
  "title",
  "memberCount",
  "regularAttendanceCount",
]);

const FLAT_INPUT_CLASS =
  "mt-1.5 h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-none focus:border-slate-900 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0";

export function EditRequestForm({
  targetType,
  targetId,
  values,
  headerAction = false,
  initialPastors = [],
  initialPositions = [],
  page = false,
  forceOpen = false,
  onExit,
}: {
  targetType: "church" | "pastor";
  targetId: number;
  values: Record<string, unknown>;
  headerAction?: boolean;
  page?: boolean;
  forceOpen?: boolean;
  onExit?: () => void;
  initialPastors?: { id: number | null; name: string; role: string }[];
  initialPositions?: {
    historyId?: number;
    role: string;
    workplace: string;
    startYear: number | null;
    endYear: number | null;
  }[];
}) {
  const id = useId();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia("(min-width: 768px)").matches,
  );
  const [histories, setHistories] = useState<PastorHistoryDraft[]>([
    createEmptyHistory(),
  ]);
  const [churchPastors, setChurchPastors] = useState<ChurchPastorUpdateDraft[]>(
    [createEmptyPastorUpdate()],
  );

  const originalHistories = useRef<PastorHistoryDraft[]>([]);
  const originalPastors = useRef<ChurchPastorUpdateDraft[]>([]);
  const handleOpen = () => {
    const desktopPopup = window.matchMedia("(min-width: 768px)").matches;
    if (!page && !desktopPopup) {
      const key = `${targetType}-${targetId}`;
      sessionStorage.setItem(
        `edit-request:${key}`,
        JSON.stringify({
          targetType,
          targetId,
          values,
          initialPastors,
          initialPositions,
          returnTo: window.location.pathname + window.location.search,
        }),
      );
      void navigate({
        to: "/de-nghi-chinh-sua/$target",
        params: { target: key },
      });
      return;
    }
    const drafts = initialPastors.map((pastor, index) => ({
      id: `pastor-${pastor.id}-${index}`,
      pastorId: pastor.id ?? undefined,
      pastorName: pastor.name,
      role: pastor.role,
    }));
    originalPastors.current = drafts;
    setChurchPastors(drafts.length ? drafts : [createEmptyPastorUpdate()]);
    const positions = initialPositions.map((position, index) => ({
      id: `position-${position.historyId ?? index}`,
      historyId: position.historyId,
      role: position.role,
      churchOrOrgName: position.workplace,
      startYear: position.startYear === null ? "" : String(position.startYear),
      endYear: position.endYear === null ? "Nay" : String(position.endYear),
    }));
    originalHistories.current = positions;
    setHistories(positions.length ? positions : [createEmptyHistory()]);
    setMessage("");
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (page) handleOpen();
  }, [page]);

  useEffect(() => {
    if (!forceOpen) return;
    const frame = requestAnimationFrame(() => handleOpen());
    return () => cancelAnimationFrame(frame);
  }, [forceOpen]);

  const fields = targetType === "church" ? churchFields : pastorFields;
  const fieldEntries = Object.entries(fields);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const addHistoryRow = () => {
    setHistories((prev) => [...prev, createEmptyHistory()]);
  };

  const updateHistoryRow = (
    rowId: string,
    field: keyof Omit<PastorHistoryDraft, "id" | "historyId">,
    value: string,
  ) => {
    setHistories((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
  };

  const removeHistoryRow = (rowId: string) => {
    setHistories((prev) => {
      if (prev.length === 1) return [createEmptyHistory()];
      return prev.filter((row) => row.id !== rowId);
    });
  };

  const addChurchPastorRow = () => {
    setChurchPastors((prev) => [...prev, createEmptyPastorUpdate()]);
  };

  const updateChurchPastorRow = (
    rowId: string,
    field: keyof Omit<ChurchPastorUpdateDraft, "id" | "pastorId">,
    value: string,
  ) => {
    setChurchPastors((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const original = originalPastors.current.find(
          (item) => item.id === rowId,
        );
        return {
          ...row,
          [field]: value,
          ...(field === "pastorName"
            ? {
                pastorId:
                  value.trim() === original?.pastorName
                    ? original.pastorId
                    : undefined,
              }
            : {}),
        };
      }),
    );
  };

  const removeChurchPastorRow = (rowId: string) => {
    setChurchPastors((prev) => {
      if (prev.length === 1) return [createEmptyPastorUpdate()];
      return prev.filter((row) => row.id !== rowId);
    });
  };

  const handleClose = () => {
    if (page) {
      onExit?.();
      return;
    }
    setOpen(false);
    setError("");
    setHistories([createEmptyHistory()]);
    setChurchPastors([createEmptyPastorUpdate()]);
  };

  const formContent = (
    <div className={page ? "w-full" : "w-full max-w-4xl rounded-2xl"}>
      <form
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full flex-col bg-white ${page ? "" : "rounded-2xl border border-slate-200 shadow-xl"}`}
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const changes: Changes = {};

          for (const key of Object.keys(fields)) {
            const raw = String(form.get(key) ?? "").trim();
            const old =
              values[key] ?? (key === "fullName" ? values.name : null);
            if (raw !== String(old ?? "")) {
              changes[key] = numericFields.includes(key)
                ? raw
                  ? Number(raw)
                  : null
                : raw || null;
            }
          }

          if (targetType === "pastor") {
            const validHistories = histories
              .filter((h) => {
                const original = originalHistories.current.find(
                  (item) => item.id === h.id,
                );
                return (
                  !original ||
                  h.startYear.trim() !== original.startYear ||
                  h.endYear.trim() !== original.endYear ||
                  h.churchOrOrgName.trim() !== original.churchOrOrgName ||
                  h.role.trim() !== original.role
                );
              })
              .map((h) => ({
                ...(h.historyId ? { historyId: h.historyId } : {}),
                role: h.role.trim(),
                startYear: h.startYear.trim()
                  ? Number(h.startYear.trim())
                  : null,
                endYear: h.endYear.trim() || null,
                churchOrOrgName: h.churchOrOrgName.trim() || null,
              }))
              .filter(
                (h) =>
                  h.startYear !== null ||
                  h.endYear !== null ||
                  h.churchOrOrgName !== null ||
                  h.role !== "",
              );

            if (validHistories.length > 0) {
              (changes as Record<string, unknown>).pastorHistories =
                validHistories;
            }
            const removedHistoryIds = originalHistories.current
              .filter(
                (original) =>
                  original.historyId !== undefined &&
                  !histories.some((item) => item.id === original.id),
              )
              .map((original) => original.historyId!);
            if (removedHistoryIds.length) {
              (changes as Record<string, unknown>).pastorHistoryRemovals =
                removedHistoryIds;
            }
          } else {
            const validPastorUpdates = churchPastors
              .filter((p) => {
                const original = originalPastors.current.find(
                  (item) => item.id === p.id,
                );
                return (
                  !original ||
                  p.pastorName.trim() !== original.pastorName ||
                  p.role !== original.role
                );
              })
              .map((p) => ({
                ...(p.pastorId ? { pastorId: p.pastorId } : {}),
                pastorName: p.pastorName.trim() || null,
                role: p.role.trim() || null,
              }))
              .filter((p) => p.pastorName !== null);

            if (validPastorUpdates.length > 0) {
              (changes as Record<string, unknown>).pastorUpdates =
                validPastorUpdates;
            }
            const removedPastors = originalPastors.current
              .filter(
                (original) =>
                  !churchPastors.some((item) => item.id === original.id),
              )
              .map((original) => ({
                pastorId: original.pastorId,
                pastorName: original.pastorName,
                role: original.role,
              }));
            if (removedPastors.length) {
              (changes as Record<string, unknown>).pastorRemovals =
                removedPastors;
            }
          }

          if (Object.keys(changes).length === 0) {
            setError(
              targetType === "pastor"
                ? "Vui lòng thay đổi ít nhất một thông tin hoặc thêm, sửa, xóa quá trình hầu việc Chúa trước khi gửi."
                : "Vui lòng thay đổi ít nhất một thông tin hoặc cập nhật giáo phẩm trước khi gửi.",
            );
            return;
          }

          const parsedChanges = (
            targetType === "church" ? churchChanges : pastorChanges
          ).safeParse(changes);
          if (!parsedChanges.success) {
            const issue = parsedChanges.error.issues[0];
            setError(
              issue.path[0] === "pastorHistories"
                ? "Vui lòng chọn chức vụ, nhập tên nhiệm sở và năm hợp lệ (năm kết thúc có thể là “Nay”)."
                : issue.path[0] === "pastorUpdates"
                  ? "Vui lòng nhập đầy đủ họ tên giáo phẩm và chức vụ."
                  : "Thông tin không hợp lệ. Vui lòng kiểm tra lại các trường đã thay đổi.",
            );
            return;
          }
          setBusy(true);
          setError("");
          try {
            const response = await fetch("/api/edit-requests", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                targetType,
                targetId,
                changes: parsedChanges.data,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              throw new Error(
                typeof result.error === "string"
                  ? result.error
                  : "Thông tin không hợp lệ. Vui lòng kiểm tra lại.",
              );
            }
            setMessage(
              `Đã gửi yêu cầu #${result.id}. Thông tin sẽ được cập nhật sau khi quản trị viên phê duyệt.${
                result.notificationSent
                  ? ""
                  : " Yêu cầu đã được lưu, nhưng chưa gửi được email thông báo."
              }`,
            );
            setOpen(false);
            setHistories([createEmptyHistory()]);
            setChurchPastors([createEmptyPastorUpdate()]);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Không thể gửi yêu cầu.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {/* Popup Header */}
        <div
          className={
            isDesktop
              ? "flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-8 py-5"
              : "flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-4 py-4"
          }
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <h3
                id={`${id}-title`}
                className="text-base text-slate-900 md:text-sm"
              >
                Đề nghị chỉnh sửa thông tin
              </h3>
              <span className="shrink-0 whitespace-nowrap font-mono text-xs text-slate-500 md:text-sm"></span>
            </div>
            <p
              id={`${id}-description`}
              className="mt-1 wrap-break-word text-lg font-bold text-slate-900 md:text-xl"
            >
              {targetType === "pastor"
                ? displayPastorName(
                    String(values.title ?? "Mục sư"),
                    String(values.fullName ?? values.name ?? ""),
                  )
                : displayChurchName(
                    String(values.form ?? "Chi hội"),
                    String(values.shortName ?? values.name ?? ""),
                  )}
            </p>
          </div>

          {(!page || forceOpen) && (
            <button
              type="button"
              disabled={busy}
              onClick={handleClose}
              aria-label="Đóng"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              ✕
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className={`${isDesktop ? "px-8 py-6" : "px-4 py-5"} ${page ? "hide-scrollbar" : ""}`}>
          <fieldset disabled={busy} className="space-y-6 md:space-y-7">
            {/* 1. Core Fields */}
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 md:text-base">
                  {targetType === "church"
                    ? "1. Thông tin Hội Thánh"
                    : "1. Thông tin cá nhân & chức vụ"}
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {targetType === "church"
                    ? "Năm thành lập và số tín hữu"
                    : "Chức danh, năm sinh và thông tin liên hệ"}
                </p>
              </div>

              <div
                className={
                  targetType === "pastor"
                    ? "grid grid-cols-2 gap-4 md:gap-x-5"
                    : "grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-x-5 md:gap-y-4"
                }
              >
                {fieldEntries.map(([key, label]) => {
                  const isNumeric = numericFields.includes(key);

                  return (
                    <div key={key} className="min-w-0">
                      <Label
                        htmlFor={`${id}-${key}`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        {label}
                        {REQUIRED_KEYS.has(key) && (
                          <span className="ml-0.5 text-red-600">*</span>
                        )}
                      </Label>
                      <Input
                        id={`${id}-${key}`}
                        name={key}
                        defaultValue={String(
                          values[key] ??
                            (key === "fullName" ? (values.name ?? "") : ""),
                        )}
                        type={
                          isNumeric
                            ? "number"
                            : key === "email"
                              ? "email"
                              : "text"
                        }
                        min={
                          isNumeric
                            ? key.includes("Year") || key === "namSinh"
                              ? 1000
                              : 0
                            : undefined
                        }
                        maxLength={2000}
                        required={REQUIRED_KEYS.has(key)}
                        className={FLAT_INPUT_CLASS}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2 (Church Only). Update Pastors */}
            {targetType === "church" && (
              <div className="space-y-4 border-t border-slate-200 pt-5 md:pt-6">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 md:text-base">
                    2. Cập nhật giáo phẩm
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Cập nhật giáo phẩm và chức vụ tại Hội Thánh.
                  </p>
                </div>

                <div className="divide-y divide-slate-200">
                  {churchPastors.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`space-y-3 ${idx === 0 ? "pb-4" : "py-4"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800">
                          Giáo phẩm {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeChurchPastorRow(item.id)}
                          className="shrink-0 whitespace-nowrap text-xs text-slate-500 hover:text-slate-900"
                        >
                          Xóa
                        </button>
                      </div>

                      <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2 md:gap-4">
                        <div className="min-w-0">
                          <Label
                            htmlFor={`${id}-cp-name-${item.id}`}
                            className="block whitespace-nowrap text-xs font-medium text-slate-700"
                          >
                            Họ và tên giáo phẩm
                          </Label>
                          <Input
                            id={`${id}-cp-name-${item.id}`}
                            type="text"
                            maxLength={200}
                            value={item.pastorName}
                            onChange={(e) =>
                              updateChurchPastorRow(
                                item.id,
                                "pastorName",
                                e.target.value,
                              )
                            }
                            placeholder="Nguyễn Xuân Vịnh"
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>

                        <div className="min-w-0">
                          <Label
                            htmlFor={`${id}-cp-role-${item.id}`}
                            className="block whitespace-nowrap text-xs font-medium text-slate-700"
                          >
                            Chức vụ
                          </Label>
                          <RoleSelect
                            id={`${id}-cp-role-${item.id}`}
                            value={item.role}
                            onChange={(role) =>
                              updateChurchPastorRow(item.id, "role", role)
                            }
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={addChurchPastorRow}
                    className="h-10 shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    + Thêm giáo phẩm
                  </button>
                </div>
              </div>
            )}

            {/* 2 (Pastor Only). Pastor Histories */}
            {targetType === "pastor" && (
              <div className="space-y-4 border-t border-slate-200 pt-5 md:pt-6">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 md:text-base">
                    2. Quá trình hầu việc Chúa
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Cập nhật nhiệm sở hiện tại hoặc thêm giai đoạn hầu việc
                    Chúa.
                  </p>
                </div>

                <div className="divide-y divide-slate-200">
                  {histories.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`space-y-3 ${idx === 0 ? "pb-4" : "py-4"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800">
                          Giai đoạn {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeHistoryRow(item.id)}
                          className="shrink-0 whitespace-nowrap text-xs text-slate-500 hover:text-slate-900"
                        >
                          Xóa
                        </button>
                      </div>

                      <div className="grid grid-cols-2 items-end gap-3.5 md:grid-cols-2 md:gap-4">
                        <div className="col-span-1 min-w-0">
                          <Label
                            htmlFor={`${id}-hist-start-${item.id}`}
                            className="block whitespace-nowrap text-xs font-medium text-slate-700"
                          >
                            Từ năm
                          </Label>
                          <Input
                            id={`${id}-hist-start-${item.id}`}
                            type="number"
                            min={1900}
                            max={2100}
                            value={item.startYear}
                            onChange={(e) =>
                              updateHistoryRow(
                                item.id,
                                "startYear",
                                e.target.value,
                              )
                            }
                            placeholder="2018"
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>

                        <div className="col-span-1 min-w-0">
                          <Label
                            htmlFor={`${id}-hist-end-${item.id}`}
                            className="block whitespace-nowrap text-xs font-medium text-slate-700"
                          >
                            Đến năm
                          </Label>
                          <Input
                            id={`${id}-hist-end-${item.id}`}
                            type="text"
                            maxLength={50}
                            value={item.endYear}
                            onChange={(e) =>
                              updateHistoryRow(
                                item.id,
                                "endYear",
                                e.target.value,
                              )
                            }
                            placeholder="2024 / Nay"
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>

                        <div className="col-span-2 min-w-0">
                          <Label
                            htmlFor={`${id}-hist-role-${item.id}`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            Chức vụ
                          </Label>
                          <RoleSelect
                            id={`${id}-hist-role-${item.id}`}
                            value={item.role}
                            onChange={(role) =>
                              updateHistoryRow(item.id, "role", role)
                            }
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>

                        <div className="col-span-2 min-w-0">
                          <Label
                            htmlFor={`${id}-hist-church-${item.id}`}
                            className="block whitespace-nowrap text-xs font-medium text-slate-700"
                          >
                            Hội Thánh / Cơ quan / Nhiệm sở
                          </Label>
                          <Input
                            id={`${id}-hist-church-${item.id}`}
                            type="text"
                            maxLength={300}
                            value={item.churchOrOrgName}
                            onChange={(e) =>
                              updateHistoryRow(
                                item.id,
                                "churchOrOrgName",
                                e.target.value,
                              )
                            }
                            placeholder="HTTL Chi hội An Hạ"
                            className={FLAT_INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={addHistoryRow}
                    className="h-10 shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    + Thêm giai đoạn
                  </button>
                </div>
              </div>
            )}
          </fieldset>

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        {/* Popup Footer */}
        <div
          className={
            isDesktop
              ? "flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 bg-white px-8 py-4"
              : `flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-200 bg-white px-4 ${page ? "pt-4 pb-0" : "py-4"}`
          }
        >
          {!page && <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={handleClose}
            className="h-10 w-full rounded-lg  bg-white text-sm font-medium text-slate-400 shadow-none hover:bg-slate-50 md:w-auto md:px-5"
          >
            Hủy
          </Button>}
          <Button
            type="submit"
            disabled={busy}
            className={`h-10 w-full rounded-lg bg-slate-900 text-sm font-medium text-white shadow-none hover:bg-slate-800 md:w-auto md:px-6 ${page ? "mb-4" : ""}`}
          >
            {busy ? "Đang gửi…" : "Gửi yêu cầu"}
          </Button>
        </div>
      </form>
    </div>
  );

  if (page) {
    return (
      <div className="hide-scrollbar w-full bg-white">
        <button
          type="button"
          onClick={handleClose}
          className="flex h-12 items-center gap-1 pl-4 pt-2 text-base text-slate-700 md:hidden"
        >
          <ChevronLeft className="h-5 w-5" /> Quay lại
        </button>
        {message ? (
          <div role="status" className="space-y-4">
            <p>{message}</p>
            <Button onClick={onExit}>Quay lại</Button>
          </div>
        ) : (
          formContent
        )}
      </div>
    );
  }

  return (
    <div
      className={
        headerAction && !open && !message
          ? "contents"
          : "w-full border-t border-slate-200 pt-5"
      }
    >
      {headerAction && isDesktop && (!open || isDesktop) && (
        <SheetHeaderAction>
          <button
            type="button"
            disabled={open || busy}
            onClick={handleOpen}
            className="cursor-pointer py-1 text-right text-xs font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default disabled:opacity-50"
          >
            Đề nghị chỉnh sửa
          </button>
        </SheetHeaderAction>
      )}
      {headerAction && !isDesktop && !open && !message && (
        <SheetMobileHeaderAction>
          <button
            type="button"
            onClick={handleOpen}
            className="cursor-pointer py-1 text-left text-xs font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Đề nghị chỉnh sửa
          </button>
        </SheetMobileHeaderAction>
      )}
      {!headerAction && !open && !message && (
        <Button
          type="button"
          variant="outline"
          onClick={handleOpen}
          className="h-10 rounded-lg border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 shadow-none hover:bg-slate-50"
        >
          Đề nghị chỉnh sửa
        </Button>
      )}

      {message && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-sm text-emerald-900"
        >
          <p>{message}</p>
          <button
            type="button"
            onClick={handleOpen}
            className="mt-1.5 text-xs font-medium text-emerald-900 underline underline-offset-2 hover:text-emerald-700"
          >
            Gửi đề nghị chỉnh sửa khác
          </button>
        </div>
      )}

      {open && !page && (
        <DialogPrimitive.Root open onOpenChange={(next) => { if (!next && !busy) handleClose(); }}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="edit-request-overlay fixed inset-0 z-100 bg-slate-950/45 backdrop-blur-[1px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 duration-200" />
            <DialogPrimitive.Content aria-labelledby={`${id}-title`} className="edit-request-content fixed inset-0 z-100 flex items-center justify-center overflow-y-auto p-4 sm:p-6 outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 duration-200" onEscapeKeyDown={(event) => { event.stopPropagation(); if (busy) event.preventDefault(); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) handleClose(); }}>
              <div className="hide-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-4xl overflow-y-auto rounded-2xl sm:max-h-[calc(100dvh-3rem)]">{formContent}</div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </div>
  );
}
