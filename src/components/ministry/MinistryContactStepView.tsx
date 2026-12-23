import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Search, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { normalizeSearchQuery } from "@/lib/vietnamese";

export type MinistryChurchOption = { id: number; name: string };

export type MinistryContactRequest = {
  department: string;
  churchId: number;
  personName: string;
  note: string;
  email: string;
  phone: string;
};

type MinistryFormStep =
  | "department"
  | "church"
  | "name"
  | "note"
  | "email"
  | "phone";
const ministryFormSteps: MinistryFormStep[] = [
  "department",
  "church",
  "name",
  "note",
  "email",
  "phone",
];

type MinistryContactStepViewProps = {
  departments: string[];
  initialDepartment: string;
  churches: MinistryChurchOption[];
  churchesLoading: boolean;
  churchesError: boolean;
  onSubmit: (request: MinistryContactRequest) => Promise<void>;
  onCancel?: () => void;
  onComplete?: () => void;
};

export function MinistryContactStepView({
  departments,
  initialDepartment,
  churches,
  churchesLoading,
  churchesError,
  onSubmit,
  onCancel,
  onComplete,
}: MinistryContactStepViewProps) {
  const idPrefix = useId();
  const formId = `${idPrefix}-ministry-contact-form`;
  const promptId = `${idPrefix}-ministry-step-prompt`;
  const [department, setDepartment] = useState(initialDepartment);
  const [step, setStep] = useState<MinistryFormStep>("department");
  const [churchId, setChurchId] = useState("");
  const [churchSearch, setChurchSearch] = useState("");
  const [personName, setPersonName] = useState("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const stepContentRef = useRef<HTMLElement | null>(null);
  const previousStepIndex = useRef(0);
  const currentStepIndex = ministryFormSteps.indexOf(step);

  const stepPrompts: Record<MinistryFormStep, string> = {
    department: "Bạn muốn bổ sung cho mục vụ nào?",
    church: "Hội Thánh của bạn là gì?",
    name: "Ai là người phụ trách?",
    note: "Vai trò hoặc ghi chú của người này là gì?",
    email: "Địa chỉ email của người phụ trách?",
    phone: "Số điện thoại liên hệ?",
  };
  const stepHints: Partial<Record<MinistryFormStep, string>> = {
    name: "Bắt buộc",
    note: "Không bắt buộc",
    email: "Không bắt buộc",
    phone: "Không bắt buộc",
  };

  const filteredChurches = churches.filter((church) =>
    normalizeSearchQuery(church.name).startsWith(
      normalizeSearchQuery(churchSearch.trim()),
    ),
  );

  useEffect(() => {
    const previousIndex = previousStepIndex.current;
    previousStepIndex.current = currentStepIndex;
    if (previousIndex === currentStepIndex) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    stepContentRef.current?.animate(
      [
        {
          opacity: 0.82,
          transform: `translateX(${currentStepIndex > previousIndex ? 32 : -32}px)`,
        },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [currentStepIndex]);

  const nextStep = () => {
    setError("");
    if (step === "name" && !personName.trim()) {
      setError("Vui lòng nhập họ và tên người phụ trách.");
      return;
    }
    if (step === "email" && email.trim()) {
      const input = document.getElementById(
        `${idPrefix}-ministry-person-email`,
      ) as HTMLInputElement | null;
      if (input && !input.checkValidity()) {
        input.reportValidity();
        return;
      }
    }
    const index = ministryFormSteps.indexOf(step);
    if (index < ministryFormSteps.length - 1)
      setStep(ministryFormSteps[index + 1]);
  };

  const previousStep = () => {
    setError("");
    const index = ministryFormSteps.indexOf(step);
    if (index > 0) setStep(ministryFormSteps[index - 1]);
  };

  const chooseChurch = (church: MinistryChurchOption) => {
    setChurchId(String(church.id));
    setChurchSearch("");
    setError("");
    setStep("name");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!churchId) {
      setError("Vui lòng chọn Hội Thánh.");
      return;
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
      onComplete?.();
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

  const renderFooter = () => (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
      {step === "phone" ? (
        <Button
          type="submit"
          form={formId}
          variant="primary"
          disabled={submitting}
          className="min-h-12 w-full sm:flex-1"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Đang gửi…" : "Gửi thông tin"}
        </Button>
      ) : step !== "department" && step !== "church" ? (
        <Button
          type="button"
          variant="primary"
          disabled={submitting}
          onClick={nextStep}
          className="min-h-12 w-full sm:flex-1"
        >
          Tiếp theo
        </Button>
      ) : null}
      <div className="flex items-center justify-between sm:ml-auto sm:justify-end sm:gap-3">
        {step !== "department" ? (
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={previousStep}
            className="px-0 text-slate-600 hover:bg-transparent"
          >
            ← Quay lại
          </Button>
        ) : (
          <span />
        )}
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={onCancel}
            className="px-0 text-slate-500 hover:bg-transparent"
          >
            Hủy
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <header className="mb-7">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bổ sung thông tin người phụ trách
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Thông tin sẽ được gửi để quản trị viên duyệt trước khi cập nhật danh
          sách.
        </p>
      </header>
      <form
        id={formId}
        className="space-y-7"
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          if (step === "church") {
            event.preventDefault();
            if (filteredChurches[0]) chooseChurch(filteredChurches[0]);
            return;
          }
          if (["department", "phone"].includes(step)) return;
          event.preventDefault();
          nextStep();
        }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Thông tin người phụ trách</span>
            <span>
              {currentStepIndex + 1} / {ministryFormSteps.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Tiến độ biểu mẫu"
            aria-valuemin={1}
            aria-valuemax={ministryFormSteps.length}
            aria-valuenow={currentStepIndex + 1}
            className="flex gap-1.5"
          >
            {ministryFormSteps.map((formStep, index) => (
              <span
                key={formStep}
                aria-hidden="true"
                className={`h-1 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${index <= currentStepIndex ? "bg-indigo-600" : "bg-slate-200"}`}
              />
            ))}
          </div>
        </div>
        <section
          ref={stepContentRef}
          className="space-y-5"
          aria-labelledby={promptId}
        >
          <h2
            id={promptId}
            className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl"
          >
            {stepPrompts[step]}
          </h2>
          {stepHints[step] && (
            <p className="-mt-3 text-sm text-slate-500">{stepHints[step]}</p>
          )}
          {step === "department" && (
            <div
              role="listbox"
              aria-labelledby={promptId}
              className="space-y-2"
            >
              {departments.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={department === item}
                  onClick={() => {
                    setDepartment(item);
                    setError("");
                    setStep("church");
                    setChurchSearch("");
                  }}
                  className={`flex min-h-14 w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-base transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.99] motion-reduce:transform-none ${department === item ? "border-indigo-300 bg-indigo-50 font-medium text-indigo-900" : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-slate-50"}`}
                >
                  {item}
                  <span
                    aria-hidden="true"
                    className="ml-3 text-lg text-slate-400"
                  >
                    ›
                  </span>
                </button>
              ))}
            </div>
          )}
          {step === "church" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id={`${idPrefix}-ministry-church-search`}
                  aria-labelledby={promptId}
                  value={churchSearch}
                  onChange={(event) => setChurchSearch(event.target.value)}
                  placeholder="Tìm theo tên Hội Thánh"
                  autoComplete="off"
                  className="h-12 rounded-xl pl-9 text-base"
                />
              </div>
              <div
                role="listbox"
                aria-labelledby={promptId}
                className="max-h-[45svh] space-y-2 overflow-y-auto overscroll-contain"
              >
                {filteredChurches.length ? (
                  filteredChurches.map((church) => (
                    <button
                      key={church.id}
                      type="button"
                      role="option"
                      aria-selected={String(church.id) === churchId}
                      onClick={() => chooseChurch(church)}
                      className="flex min-h-14 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-base text-slate-700 transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.99] hover:border-indigo-200 hover:bg-slate-50 motion-reduce:transform-none"
                    >
                      {church.name}
                      <span
                        aria-hidden="true"
                        className="ml-3 text-lg text-slate-400"
                      >
                        ›
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-3 text-sm text-slate-500">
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
            </div>
          )}
          {step === "name" && (
            <Input
              id={`${idPrefix}-ministry-person-name`}
              aria-labelledby={promptId}
              autoComplete="name"
              required
              maxLength={200}
              value={personName}
              onChange={(event) => setPersonName(event.target.value)}
              placeholder="Nhập họ và tên"
              className="h-14 rounded-xl px-4 text-lg"
            />
          )}
          {step === "note" && (
            <Input
              id={`${idPrefix}-ministry-person-note`}
              aria-labelledby={promptId}
              maxLength={300}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Nhập vai trò hoặc ghi chú"
              className="h-14 rounded-xl px-4 text-lg"
            />
          )}
          {step === "email" && (
            <Input
              id={`${idPrefix}-ministry-person-email`}
              aria-labelledby={promptId}
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              className="h-14 rounded-xl px-4 text-lg"
            />
          )}
          {step === "phone" && (
            <Input
              id={`${idPrefix}-ministry-person-phone`}
              aria-labelledby={promptId}
              type="tel"
              autoComplete="tel"
              maxLength={50}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Nhập số điện thoại"
              className="h-14 rounded-xl px-4 text-lg"
            />
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </section>
        <div className="border-t border-slate-100 pt-4">{renderFooter()}</div>
      </form>
    </section>
  );
}
