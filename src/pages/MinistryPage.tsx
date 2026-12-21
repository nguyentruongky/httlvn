import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Mail, Phone, Search, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, LabeledInput } from "@/components/ui/form";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { normalizeSearchQuery } from "@/lib/vietnamese";

type MinistryLeader = {
  name: string;
  note?: string | null;
  email: string | null;
  phone: string | null;
  church: string;
};

type SubmittedContact = MinistryLeader & {
  department: string;
  churchId: number;
  requestId: number;
};

type ChurchOption = { id: number; name: string };
const CHURCH_OPTIONS_CACHE_KEY = "httlvn:ministry-church-options:v1";
const CHURCH_OPTIONS_CACHE_TTL = 90 * 24 * 60 * 60 * 1000;

function readChurchOptionsCache():
  | { churches: ChurchOption[]; savedAt: number }
  | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(CHURCH_OPTIONS_CACHE_KEY);
    if (!raw) return undefined;
    const cached = JSON.parse(raw) as {
      churches?: ChurchOption[];
      savedAt?: number;
    };
    if (!Array.isArray(cached.churches) || typeof cached.savedAt !== "number")
      return undefined;
    if (Date.now() - cached.savedAt > CHURCH_OPTIONS_CACHE_TTL)
      return undefined;
    return { churches: cached.churches, savedAt: cached.savedAt };
  } catch {
    return undefined;
  }
}

type Ministry = {
  name: string;
  leader: MinistryLeader;
  workers: MinistryLeader[];
};

const ministries: Ministry[] = [
  {
    name: "Truyền giáo",
    leader: {
      name: "Mục sư Nguyễn Phúc An",
      email: "phucan.nguyen@example.com",
      phone: "0903 120 451",
      church: "Hội Thánh Tân Định",
    },
    workers: [
      {
        name: "Truyền đạo Lê Minh Tâm",
        email: "minhtam.le@example.com",
        phone: "0908 234 561",
        church: "Hội Thánh Thủ Đức",
      },
      {
        name: "Mục sư Trần Quốc Huy",
        email: "quochuy.tran@example.com",
        phone: "0912 345 672",
        church: "Hội Thánh Gò Vấp",
      },
      {
        name: "Truyền đạo Phạm Hoàng Long",
        email: "hoanglong.pham@example.com",
        phone: "0938 456 783",
        church: "Hội Thánh Bình Chánh",
      },
    ],
  },
  {
    name: "Thanh thiếu nhi",
    leader: {
      name: "Mục sư Lê Thành Nhân",
      email: "thanhnhan.le@example.com",
      phone: "0907 321 654",
      church: "Hội Thánh Nguyễn Tri Phương",
    },
    workers: [
      {
        name: "Truyền đạo Nguyễn Ngọc Mai",
        email: "ngocmai.nguyen@example.com",
        phone: "0918 234 765",
        church: "Hội Thánh An Phú Đông",
      },
      {
        name: "Mục sư Phan Gia Bảo",
        email: "giabao.phan@example.com",
        phone: "0932 456 876",
        church: "Hội Thánh Tân Phú",
      },
      {
        name: "Truyền đạo Võ Thị Thanh Trúc",
        email: "thanhtruc.vo@example.com",
        phone: "0981 567 987",
        church: "Hội Thánh Bình Thạnh",
      },
    ],
  },
  {
    name: "Thể thao",
    leader: {
      name: "Mục sư Trần Đức Thắng",
      email: "ducthang.tran@example.com",
      phone: "0909 432 165",
      church: "Hội Thánh Phú Nhuận",
    },
    workers: [
      {
        name: "Truyền đạo Đỗ Minh Khang",
        email: "minhkhang.do@example.com",
        phone: "0914 543 276",
        church: "Hội Thánh Thủ Đức",
      },
      {
        name: "Mục sư Nguyễn Hoàng Vũ",
        email: "hoangvu.nguyen@example.com",
        phone: "0925 654 387",
        church: "Hội Thánh Tân Bình",
      },
      {
        name: "Truyền đạo Bùi Quốc Việt",
        email: "quocviet.bui@example.com",
        phone: "0977 765 498",
        church: "Hội Thánh Bình Tân",
      },
    ],
  },
  {
    name: "Cơ Đốc giáo dục",
    leader: {
      name: "Mục sư Phạm Thanh Bình",
      email: "thanhbinh.pham@example.com",
      phone: "0905 876 234",
      church: "Hội Thánh Chợ Lớn",
    },
    workers: [
      {
        name: "Mục sư Lâm Phước Lộc",
        email: "phuocloc.lam@example.com",
        phone: "0916 987 345",
        church: "Hội Thánh Tân Hưng",
      },
      {
        name: "Truyền đạo Huỳnh Thị Mỹ Dung",
        email: "mydung.huynh@example.com",
        phone: "0943 198 456",
        church: "Hội Thánh Tân Sơn Nhì",
      },
      {
        name: "Mục sư Đặng Văn Khải",
        email: "vankhai.dang@example.com",
        phone: "0968 219 567",
        church: "Hội Thánh Bàn Cờ",
      },
    ],
  },
  {
    name: "Công tác y tế xã hội",
    leader: {
      name: "Mục sư Nguyễn Văn Phước",
      email: "vanphuoc.nguyen@example.com",
      phone: "0906 321 987",
      church: "Hội Thánh Bình Trưng",
    },
    workers: [
      {
        name: "Truyền đạo Trần Thị Hồng Ân",
        email: "hongan.tran@example.com",
        phone: "0917 432 198",
        church: "Hội Thánh Tân Thuận",
      },
      {
        name: "Mục sư Lê Quang Hiệp",
        email: "quanghiep.le@example.com",
        phone: "0928 543 219",
        church: "Hội Thánh Bình Thạnh",
      },
      {
        name: "Truyền đạo Phan Thị Ánh Tuyết",
        email: "anhtuyet.phan@example.com",
        phone: "0954 654 321",
        church: "Hội Thánh Hóc Môn",
      },
    ],
  },
  {
    name: "Công tác phụ nữ",
    leader: {
      name: "Mục sư Nguyễn Thanh Tùng",
      email: "thanhtung.nguyen@example.com",
      phone: "0902 765 438",
      church: "Hội Thánh Tân Sơn Nhất",
    },
    workers: [
      {
        name: "Truyền đạo Lê Thị Thu Hà",
        email: "thuha.le@example.com",
        phone: "0913 876 549",
        church: "Hội Thánh Thủ Thiêm",
      },
      {
        name: "Mục sư Võ Minh Đức",
        email: "minhduc.vo@example.com",
        phone: "0934 987 650",
        church: "Hội Thánh Phú Lâm",
      },
      {
        name: "Truyền đạo Nguyễn Thị Bích Ngọc",
        email: "bichngoc.nguyen@example.com",
        phone: "0986 109 762",
        church: "Hội Thánh Tân Bình",
      },
    ],
  },
];

function ContactValue({
  type,
  value,
}: {
  type: "email" | "phone";
  value: string;
}) {
  const Icon = type === "email" ? Mail : Phone;
  return (
    <a
      href={
        type === "email"
          ? `mailto:${value}`
          : `tel:${value.replaceAll(" ", "")}`
      }
      className="inline-flex min-w-0 items-center gap-2 break-all text-sm text-slate-600 hover:text-indigo-700 hover:underline"
    >
      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
      {value}
    </a>
  );
}

export function MinistryPage() {
  const [selectedName, setSelectedName] = useState(ministries[0].name);
  const [formOpen, setFormOpen] = useState(false);
  const [departmentOptionsOpen, setDepartmentOptionsOpen] = useState(false);
  const [churchOptionsOpen, setChurchOptionsOpen] = useState(false);
  const [formDepartment, setFormDepartment] = useState(ministries[0].name);
  const [churchId, setChurchId] = useState("");
  const [churchSearch, setChurchSearch] = useState("");
  const churchFieldRef = useRef<HTMLDivElement>(null);
  const churchSearchRef = useRef<HTMLInputElement>(null);
  const churchSearchFocusTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const churchSearchScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [personName, setPersonName] = useState("");
  const [personNote, setPersonNote] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [approvedContacts, setApprovedContacts] = useState<SubmittedContact[]>(
    [],
  );
  const [persistedChurchOptions] = useState(readChurchOptionsCache);

  const churchesQuery = useQuery({
    queryKey: ["ministry-church-options"],
    enabled: formOpen,
    staleTime: 90 * 24 * 60 * 60 * 1000,
    gcTime: 90 * 24 * 60 * 60 * 1000,
    initialData: persistedChurchOptions?.churches,
    initialDataUpdatedAt: persistedChurchOptions?.savedAt,
    queryFn: async () => {
      const response = await fetch("/api/churches?limit=1000");
      if (!response.ok) throw new Error("Không thể tải danh sách Hội Thánh.");
      const result = await response.json();
      const rows = (result.churches ?? result.data ?? []) as Array<{
        id: number;
        name: string;
        shortName?: string;
      }>;
      return rows.map((church) => ({
        id: church.id,
        name: church.shortName || church.name,
      }));
    },
  });
  const churches = churchesQuery.data ?? [];

  useEffect(() => {
    if (!churchesQuery.data?.length || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        CHURCH_OPTIONS_CACHE_KEY,
        JSON.stringify({ churches: churchesQuery.data, savedAt: Date.now() }),
      );
    } catch {
      // Storage can be unavailable or full; the in-memory query cache still works.
    }
  }, [churchesQuery.data]);

  const selectedMinistry =
    ministries.find(({ name }) => name === selectedName) ?? ministries[0];
  const filteredChurches = churches.filter((church) =>
    normalizeSearchQuery(church.name).startsWith(
      normalizeSearchQuery(churchSearch.trim()),
    ),
  );

  const clearTimers = () => {
    if (churchSearchFocusTimer.current) {
      clearTimeout(churchSearchFocusTimer.current);
      churchSearchFocusTimer.current = null;
    }
    if (churchSearchScrollTimer.current) {
      clearTimeout(churchSearchScrollTimer.current);
      churchSearchScrollTimer.current = null;
    }
  };

  const resetForm = () => {
    clearTimers();
    setFormDepartment(selectedName);
    setDepartmentOptionsOpen(false);
    setChurchOptionsOpen(false);
    setChurchId("");
    setChurchSearch("");
    setPersonName("");
    setPersonNote("");
    setEmail("");
    setPhone("");
    setFormError("");
  };

  const dismissForm = () => {
    setFormOpen(false);
    resetForm();
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    let active = true;
    fetch("/api/edit-requests/ministry-contacts")
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Failed to load approved ministry contacts");
        return response.json() as Promise<{ contacts: SubmittedContact[] }>;
      })
      .then((result) => {
        if (active) setApprovedContacts(result.contacts);
      })
      .catch(() => {
        if (active) setApprovedContacts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadChurches = async () => {
    setFormDepartment(selectedName);
    setFormError("");
    setFormOpen(true);
  };

  const scrollChurchFieldIntoView = (delay = 0) => {
    if (churchSearchScrollTimer.current) {
      clearTimeout(churchSearchScrollTimer.current);
      churchSearchScrollTimer.current = null;
    }

    const run = () => {
      const field = churchFieldRef.current;
      if (!field) return;

      // Scroll only the nearest scrollable container inside the sheet (never window)
      let scrollParent: HTMLElement | null = field.parentElement;
      while (scrollParent) {
        const style = window.getComputedStyle(scrollParent);
        if (
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          scrollParent.scrollHeight > scrollParent.clientHeight
        ) {
          break;
        }
        scrollParent = scrollParent.parentElement;
      }

      if (scrollParent) {
        const fieldRect = field.getBoundingClientRect();
        const parentRect = scrollParent.getBoundingClientRect();
        const topOffset = 16;
        const targetTop =
          scrollParent.scrollTop + (fieldRect.top - parentRect.top) - topOffset;
        scrollParent.scrollTo({
          top: Math.max(0, targetTop),
          behavior: "smooth",
        });
      }
      churchSearchScrollTimer.current = null;
    };

    if (delay > 0) {
      churchSearchScrollTimer.current = setTimeout(run, delay);
    } else {
      run();
    }
  };

  const submitMinistryContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFormMessage("");
    if (!churchId) {
      setFormError("Vui lòng chọn Hội Thánh.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/edit-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "church",
          targetId: Number(churchId),
          requesterName: "",
          requesterEmail: "",
          changes: {
            ministryContact: {
              department: formDepartment,
              personName: personName.trim(),
              note: personNote.trim(),
              email: email.trim(),
              phone: phone.trim(),
            },
          },
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Không thể gửi thông tin.");
      setFormMessage(
        `Đã gửi thông tin (#${result.id}). Thông tin sẽ được cập nhật sau khi quản trị viên phê duyệt.${result.notificationSent ? "" : " Yêu cầu đã được lưu nhưng chưa gửi được email thông báo."}`,
      );
      setFormOpen(false);
      resetForm();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Không thể gửi thông tin.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Mục vụ
          </h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadChurches}
            className="h-auto min-h-0 w-auto justify-end px-0 py-0 text-blue-600 underline underline-offset-2 hover:bg-transparent hover:text-blue-700"
          >
            Bổ sung thông tin
          </Button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Nhân sự phụ trách các ban mục vụ tại từng Hội Thánh
        </p>
      </header>

      <div
        className="hide-scrollbar flex gap-2 overflow-x-auto pb-1"
        aria-label="Chọn ban mục vụ"
      >
        {ministries.map((ministry) => (
          <button
            key={ministry.name}
            type="button"
            onClick={() => setSelectedName(ministry.name)}
            aria-pressed={selectedName === ministry.name}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              selectedName === ministry.name
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
            }`}
          >
            {ministry.name}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Danh sách hiện tại là dữ liệu mẫu.
      </p>
      {formError && !formOpen && (
        <p role="alert" className="text-sm text-red-700">
          {formError}
        </p>
      )}
      {formMessage && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {formMessage}
        </p>
      )}

      <ResponsiveSheet
        open={formOpen}
        onOpenChange={(open) => (open ? setFormOpen(true) : dismissForm())}
        title="Bổ sung thông tin người phụ trách"
        description="Thông tin sẽ được gửi để quản trị viên duyệt trước khi cập nhật danh sách."
        desktopPosition="top"
        maxHeight="90vh"
        stableMobileHeight
        hideHeaderOnMobile
        scrollFooterOnMobile
        mobileFullScreen
        footer={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              form="ministry-contact-form"
              variant="primary"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Đang gửi…" : "Gửi thông tin"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={submitting}
              onClick={dismissForm}
            >
              Hủy
            </Button>
          </div>
        }
      >
        <form
          id="ministry-contact-form"
          className="space-y-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-0"
          onSubmit={submitMinistryContact}
        >
          <div className="grid gap-x-3 gap-y-6">
            {/* Department Dropdown */}
            <div className="relative min-w-0">
              <Label
                htmlFor="ministry-department-toggle"
                className="mb-1 block text-xs font-semibold tracking-wide text-slate-600"
              >
                BAN MỤC VỤ
              </Label>
              <button
                id="ministry-department-toggle"
                type="button"
                aria-expanded={departmentOptionsOpen}
                aria-controls="ministry-department-options"
                onClick={() => setDepartmentOptionsOpen((open) => !open)}
                className="flex h-11 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-left text-sm text-slate-800 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-300"
              >
                <span>{formDepartment}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    departmentOptionsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                id="ministry-department-options"
                aria-hidden={!departmentOptionsOpen}
                className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out sm:absolute sm:inset-x-0 sm:top-full sm:z-30 ${
                  departmentOptionsOpen
                    ? "mt-2 grid-rows-[1fr] opacity-100"
                    : "mt-0 grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    role="listbox"
                    aria-label="Chọn ban mục vụ"
                    className="overflow-hidden rounded-md border border-slate-200 bg-white"
                  >
                    {ministries.map((ministry) => (
                      <button
                        key={ministry.name}
                        type="button"
                        role="option"
                        aria-selected={formDepartment === ministry.name}
                        tabIndex={departmentOptionsOpen ? 0 : -1}
                        onClick={() => {
                          setFormDepartment(ministry.name);
                          setDepartmentOptionsOpen(false);
                        }}
                        className={`block min-h-10 w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0 ${
                          formDepartment === ministry.name
                            ? "bg-indigo-50 font-medium text-indigo-800"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {ministry.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Church Search Dropdown */}
            <div ref={churchFieldRef} className="relative min-w-0">
              <Label
                htmlFor="ministry-church-toggle"
                className="mb-1 block text-xs font-semibold tracking-wide text-slate-600"
              >
                HỘI THÁNH
              </Label>
              <button
                id="ministry-church-toggle"
                type="button"
                aria-expanded={churchOptionsOpen}
                aria-controls="ministry-church-options"
                onClick={() => {
                  const nextOpen = !churchOptionsOpen;
                  setChurchOptionsOpen(nextOpen);
                  clearTimers();
                  if (nextOpen) {
                    scrollChurchFieldIntoView(0);
                    const isTouchDevice =
                      typeof window !== "undefined" &&
                      window.matchMedia("(pointer: coarse)").matches;
                    if (!isTouchDevice) {
                      churchSearchFocusTimer.current = setTimeout(() => {
                        churchSearchRef.current?.focus({ preventScroll: true });
                        churchSearchFocusTimer.current = null;
                      }, 220);
                    }
                  }
                }}
                className="flex h-11 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-left text-sm text-slate-800 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-300"
              >
                <span className="truncate">
                  {churches.find((church) => String(church.id) === churchId)
                    ?.name ?? "Chọn Hội Thánh"}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    churchOptionsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                id="ministry-church-options"
                aria-hidden={!churchOptionsOpen}
                className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out sm:absolute sm:inset-x-0 sm:top-full sm:z-30 ${
                  churchOptionsOpen
                    ? "mt-2 grid-rows-[1fr] opacity-100"
                    : "mt-0 grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
                    <div className="relative border-b border-slate-100 p-2">
                      <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="ministry-church-search"
                        ref={churchSearchRef}
                        value={churchSearch}
                        onChange={(event) =>
                          setChurchSearch(event.target.value)
                        }
                        onFocus={() => scrollChurchFieldIntoView(300)}
                        placeholder="Tìm Hội Thánh..."
                        autoComplete="off"
                        tabIndex={churchOptionsOpen ? 0 : -1}
                        className="h-10 rounded-none border-0 pl-9 text-base shadow-none transition-none focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-sm"
                      />
                    </div>
                    <div
                      className="max-h-56 overflow-y-auto overscroll-contain sm:max-h-72"
                      role="listbox"
                      aria-label="Danh sách Hội Thánh"
                    >
                      {filteredChurches.length ? (
                        filteredChurches.map((church) => (
                          <button
                            key={church.id}
                            type="button"
                            role="option"
                            aria-selected={String(church.id) === churchId}
                            tabIndex={churchOptionsOpen ? 0 : -1}
                            onClick={() => {
                              setChurchId(String(church.id));
                              setChurchOptionsOpen(false);
                              clearTimers();
                            }}
                            className={`block min-h-10 w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0 ${
                              String(church.id) === churchId
                                ? "bg-indigo-50 font-medium text-indigo-800"
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {church.name}
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-3 text-sm text-slate-500">
                          {churchesQuery.isLoading
                            ? "Đang tải danh sách Hội Thánh..."
                            : churchesQuery.isError
                              ? "Không tải được danh sách Hội Thánh. Đóng rồi thử lại."
                              : churches.length
                                ? "Không tìm thấy Hội Thánh."
                                : "Chưa có Hội Thánh trong danh sách."}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <LabeledInput
              id="ministry-person-name"
              label="Họ và tên người phụ trách"
              required
              maxLength={200}
              value={personName}
              onChange={(event) => setPersonName(event.target.value)}
            />
            <LabeledInput
              id="ministry-person-note"
              label="Vai trò / ghi chú"
              maxLength={300}
              value={personNote}
              onChange={(event) => setPersonNote(event.target.value)}
            />
            <LabeledInput
              id="ministry-person-email"
              label="Email"
              type="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <LabeledInput
              id="ministry-person-phone"
              label="Số điện thoại"
              type="tel"
              maxLength={50}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          {formError && (
            <p role="alert" className="text-sm text-red-700">
              {formError}
            </p>
          )}
        </form>
      </ResponsiveSheet>

      <section className="space-y-4">
        <Card className="border-indigo-100 bg-indigo-50/60 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Trưởng ban mục vụ
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-slate-900">
                {selectedMinistry.leader.name}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                {selectedMinistry.leader.church}
              </p>
              {selectedMinistry.leader.note && (
                <p className="mt-1 text-sm text-slate-500">
                  {selectedMinistry.leader.note}
                </p>
              )}
            </div>
            <div className="flex min-w-0 flex-col items-start gap-2">
              {selectedMinistry.leader.email && (
                <ContactValue
                  type="email"
                  value={selectedMinistry.leader.email}
                />
              )}
              {selectedMinistry.leader.phone && (
                <ContactValue
                  type="phone"
                  value={selectedMinistry.leader.phone}
                />
              )}
            </div>
          </div>
        </Card>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-800">
              Nhân sự phụ trách tại các Hội Thánh
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {[
              ...selectedMinistry.workers,
              ...approvedContacts.filter(
                (contact) => contact.department === selectedName,
              ),
            ].map((person) => (
              <article
                key={
                  "requestId" in person
                    ? `contact-${person.requestId}`
                    : person.email
                }
                className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:gap-x-6"
              >
                <div>
                  <p className="font-medium text-slate-900">{person.name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {person.church}
                  </p>
                  {person.note && (
                    <p className="mt-1 text-sm text-slate-500">{person.note}</p>
                  )}
                </div>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  {person.email && (
                    <ContactValue type="email" value={person.email} />
                  )}
                  {person.phone && (
                    <ContactValue type="phone" value={person.phone} />
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
