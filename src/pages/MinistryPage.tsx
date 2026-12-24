import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronLeft,
  Mail,
  Phone,
  Search,
  Send,
} from "lucide-react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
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
  church: string | null;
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
  leader: MinistryLeader | null;
  workers: MinistryLeader[];
};

type MinistryContactRecord = MinistryLeader & {
  id: number;
  period: string;
  department: string;
};

type MinistryPageCache = {
  contacts: MinistryContactRecord[];
  approvedContacts: SubmittedContact[];
  savedAt: number;
};

const MINISTRY_PAGE_CACHE_KEY = "httlvn:ministry-page:v1";
const MINISTRY_PAGE_CACHE_TTL = 24 * 60 * 60 * 1000;
const MINISTRY_FORM_DEPARTMENT_KEY = "httlvn:ministry-form-department:v1";

function readMinistryFormDepartment() {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(MINISTRY_FORM_DEPARTMENT_KEY) ?? "";
  } catch {
    return "";
  }
}

function readMinistryPageCache(): MinistryPageCache | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const cached = JSON.parse(
      window.localStorage.getItem(MINISTRY_PAGE_CACHE_KEY) ?? "null",
    ) as Partial<MinistryPageCache> | null;
    if (
      !cached ||
      !Array.isArray(cached.contacts) ||
      !Array.isArray(cached.approvedContacts) ||
      typeof cached.savedAt !== "number" ||
      Date.now() - cached.savedAt > MINISTRY_PAGE_CACHE_TTL
    )
      return undefined;
    return {
      contacts: cached.contacts as MinistryContactRecord[],
      approvedContacts: cached.approvedContacts as SubmittedContact[],
      savedAt: cached.savedAt,
    };
  } catch {
    return undefined;
  }
}

function groupMinistries(contacts: MinistryContactRecord[]): Ministry[] {
  const groups = new Map<string, Ministry>();
  for (const contact of contacts) {
    const ministry = groups.get(contact.department) ?? {
      name: contact.department,
      leader: null,
      workers: [],
    };
    const person: MinistryLeader = {
      name: contact.name,
      note: contact.note,
      email: contact.email,
      phone: contact.phone,
      church: contact.church,
    };
    if (!ministry.leader) ministry.leader = person;
    else ministry.workers.push(person);
    groups.set(contact.department, ministry);
  }
  return [...groups.values()];
}

function formatChurchName(church: string | null) {
  if (!church) return "";
  return /^Hội Thánh\b/i.test(church) ? church : `Hội Thánh ${church}`;
}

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

export function MinistryPage({
  directoryOnly = false,
}: {
  directoryOnly?: boolean;
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const contactRoute =
    !directoryOnly && pathname === "/muc-vu/bo-sung-thong-tin";
  const [leaving, setLeaving] = useState(false);
  const [pageCache] = useState(readMinistryPageCache);
  const [ministryContacts, setMinistryContacts] = useState<
    MinistryContactRecord[]
  >(pageCache?.contacts ?? []);
  const ministries = groupMinistries(ministryContacts);
  const [selectedName, setSelectedName] = useState("");
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pageSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const indicatorAnimation = useRef<Animation | null>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [draggingPage, setDraggingPage] = useState(false);
  const [tabPositions, setTabPositions] = useState<{ left: number; width: number }[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [departmentOptionsOpen, setDepartmentOptionsOpen] = useState(false);
  const [churchOptionsOpen, setChurchOptionsOpen] = useState(false);
  const [formDepartment, setFormDepartment] = useState(readMinistryFormDepartment);
  const [churchId, setChurchId] = useState("");
  const [churchSearch, setChurchSearch] = useState("");
  const churchFieldRef = useRef<HTMLDivElement>(null);
  const churchSearchRef = useRef<HTMLInputElement>(null);
  const contactRouteSwipeStart = useRef<{ x: number; y: number } | null>(null);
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
    pageCache?.approvedContacts ?? [],
  );
  const [persistedChurchOptions] = useState(readChurchOptionsCache);

  const churchesQuery = useQuery({
    queryKey: ["ministry-church-options"],
    enabled: formOpen || contactRoute,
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
  const selectedIndex = ministries.findIndex(
    ({ name }) => name === selectedMinistry?.name,
  );
  const indicator = tabPositions[selectedIndex] ?? { left: 0, width: 0 };
  const dragDirection = dragOffset < 0 ? 1 : -1;
  const adjacentTab = tabPositions[selectedIndex + dragDirection];
  const dragProgress = adjacentTab
    ? Math.min(1, Math.abs(dragOffset) / (pagerWidth || 1))
    : 0;
  const indicatorLeft =
    indicator.left +
    (adjacentTab ? adjacentTab.left - indicator.left : 0) * dragProgress;
  const indicatorWidth =
    indicator.width +
    (adjacentTab ? adjacentTab.width - indicator.width : 0) * dragProgress;
  const animateIndicatorTo = (index: number) => {
    const element = indicatorRef.current;
    const target = tabPositions[index];
    if (!element || !target) return;
    const currentStyle = getComputedStyle(element);
    const fromLeft = currentStyle.left;
    const fromWidth = currentStyle.width;
    indicatorAnimation.current?.cancel();
    const animation = element.animate(
      [
        { left: fromLeft, width: fromWidth },
        { left: `${target.left}px`, width: `${target.width}px` },
      ],
      { duration: 300, easing: "ease-out", fill: "both" },
    );
    indicatorAnimation.current = animation;
    animation.onfinish = () => {
      animation.cancel();
      if (indicatorAnimation.current === animation) indicatorAnimation.current = null;
    };
  };
  useEffect(() => {
    const tabs = tabsRef.current;
    const activeTab = tabRefs.current[selectedIndex];
    if (!tabs || !activeTab) return;
    const updateIndicator = () =>
      setTabPositions(tabRefs.current.map((tab) => ({
        left: tab?.offsetLeft ?? 0,
        width: tab?.offsetWidth ?? 0,
      })));
    updateIndicator();
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(tabs);
    observer.observe(activeTab);
    tabs.scrollTo({
      left: activeTab.offsetLeft - (tabs.clientWidth - activeTab.offsetWidth) / 2,
      behavior: "smooth",
    });
    return () => observer.disconnect();
  }, [selectedIndex, ministries.length]);
  const finishPageSwipe = (x: number, y: number) => {
    const start = pageSwipeStart.current;
    pageSwipeStart.current = null;
    const dx = start ? x - start.x : 0;
    const isSwipe =
      start &&
      selectedIndex >= 0 &&
      Math.abs(dx) >= Math.min(50, (pagerRef.current?.clientWidth ?? 300) * 0.2) &&
      Math.abs(dx) >= Math.abs(y - start.y) * 1.3;
    const nextIndex = isSwipe
      ? Math.max(0, Math.min(ministries.length - 1, selectedIndex + (dx < 0 ? 1 : -1)))
      : selectedIndex;
    if (nextIndex >= 0) animateIndicatorTo(nextIndex);
    setDraggingPage(false);
    setDragOffset(0);
    if (nextIndex >= 0) setSelectedName(ministries[nextIndex].name);
  };
  useEffect(() => () => indicatorAnimation.current?.cancel(), []);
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
    if (contactRoute) {
      try {
        window.sessionStorage.removeItem(MINISTRY_FORM_DEPARTMENT_KEY);
      } catch {
        // The current component state still carries the selected department.
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void navigate({ to: "/muc-vu" });
      } else setLeaving(true);
      return;
    }
    setFormOpen(false);
    resetForm();
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (pageCache) return;
    let active = true;
    Promise.all([
      fetch("/api/ministry-contacts").then(async (response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách mục vụ.");
        return response.json() as Promise<{ contacts: MinistryContactRecord[] }>;
      }),
      fetch("/api/edit-requests/ministry-contacts").then(async (response) => {
        if (!response.ok)
          throw new Error("Failed to load approved ministry contacts");
        return response.json() as Promise<{ contacts: SubmittedContact[] }>;
      }),
    ])
      .then(([directory, approved]) => {
        try {
          window.localStorage.setItem(
            MINISTRY_PAGE_CACHE_KEY,
            JSON.stringify({
              contacts: directory.contacts,
              approvedContacts: approved.contacts,
              savedAt: Date.now(),
            }),
          );
        } catch {
          // Restricted or full storage must not block the directory.
        }
        if (!active) return;
        setMinistryContacts(directory.contacts);
        setApprovedContacts(approved.contacts);
        const rows = groupMinistries(directory.contacts);
        setSelectedName((current) =>
          rows.some((item) => item.name === current)
            ? current
            : (rows[0]?.name ?? ""),
        );
        setFormDepartment((current) =>
          rows.some((item) => item.name === current)
            ? current
            : (rows[0]?.name ?? ""),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pageCache]);

  const loadChurches = async (
    department = selectedMinistry?.name ?? selectedName,
  ) => {
    setFormDepartment(department);
    try {
      window.sessionStorage.setItem(MINISTRY_FORM_DEPARTMENT_KEY, department);
    } catch {
      // Navigation can still continue with the current in-memory selection.
    }
    setFormError("");
    if (window.matchMedia("(max-width: 767px)").matches) {
      void navigate({ to: "/muc-vu/bo-sung-thong-tin" });
      return;
    }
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
      try {
        window.sessionStorage.removeItem(MINISTRY_FORM_DEPARTMENT_KEY);
      } catch {
        // The submitted request already contains its selected department.
      }
      setFormOpen(false);
      if (contactRoute) setLeaving(true);
      else resetForm();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Không thể gửi thông tin.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={contactRoute ? "relative w-full" : "space-y-6"}>
      {!contactRoute && (
        <>
          <header>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Mục vụ
              </h1>
              {!contactRoute && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => loadChurches()}
                  className="h-auto min-h-0 w-auto justify-end px-0 py-0 text-blue-600 underline underline-offset-2 hover:bg-transparent hover:text-blue-700"
                >
                  Bổ sung thông tin
                </Button>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Nhân sự phụ trách các mục vụ tại từng Hội Thánh
            </p>
          </header>

          <div className="overflow-hidden bg-white text-slate-900">
            <div
              ref={tabsRef}
              role="tablist"
              aria-label="Chọn mục vụ"
              className="hide-scrollbar relative flex overflow-x-auto px-4 pt-4 sm:px-6"
            >
              {ministries.map((ministry, index) => (
                <button
                  key={ministry.name}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  type="button"
                  onClick={() => {
                    animateIndicatorTo(index);
                    setSelectedName(ministry.name);
                  }}
                  role="tab"
                  aria-selected={selectedMinistry?.name === ministry.name}
                  className={`shrink-0 px-4 pb-5 pt-3 text-sm font-semibold transition-colors sm:px-6 sm:text-base ${
                    selectedMinistry?.name === ministry.name
                      ? "text-black"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {ministry.name}
                </button>
              ))}
              <span
                ref={indicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 h-1 rounded-t-full bg-black"
                style={{ left: indicatorLeft, width: indicatorWidth }}
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">Nhiệm kỳ 2027–2028</p>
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

          {!contactRoute && (
            <ResponsiveSheet
              open={formOpen}
              onOpenChange={(open) =>
                open ? setFormOpen(true) : dismissForm()
              }
              title="Thông tin người phụ trách"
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
                      MỤC VỤ
                    </Label>
                    <button
                      id="ministry-department-toggle"
                      type="button"
                      aria-expanded={departmentOptionsOpen}
                      aria-controls="ministry-department-options"
                      onClick={() => setDepartmentOptionsOpen((open) => !open)}
                      className="flex h-11 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-left text-sm text-slate-900 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-300"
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
                          aria-label="Chọn mục vụ"
                          className="overflow-hidden rounded-md border border-slate-200 bg-white text-sm text-slate-900"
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
                              churchSearchRef.current?.focus({
                                preventScroll: true,
                              });
                              churchSearchFocusTimer.current = null;
                            }, 220);
                          }
                        }
                      }}
                      className="flex h-11 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-left text-sm text-slate-900 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-300"
                    >
                      <span className="truncate">
                        {churches.find(
                          (church) => String(church.id) === churchId,
                        )?.name ?? "Chọn Hội Thánh"}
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
                        <div className="overflow-hidden rounded-md border border-slate-200 bg-white text-sm text-slate-900">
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
                              className="h-10 rounded-xl border-0 pl-9 text-base text-slate-900 shadow-none transition-none focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-sm"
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
          )}
        </>
      )}
      {contactRoute && (
        <section
          className={`relative z-10 min-h-svh w-full bg-white ${leaving ? "ministry-page-leave" : "ministry-page-enter"}`}
          onTouchStart={(event) => {
            indicatorAnimation.current?.cancel();
            const touch = event.touches[0];
            setPagerWidth(pagerRef.current?.clientWidth ?? 0);
            contactRouteSwipeStart.current =
              touch && touch.clientY <= 120
                ? { x: touch.clientX, y: touch.clientY }
                : null;
          }}
          onTouchEnd={(event) => {
            const start = contactRouteSwipeStart.current;
            const touch = event.changedTouches[0];
            contactRouteSwipeStart.current = null;
            if (
              start &&
              touch &&
              touch.clientY - start.y >= 72 &&
              Math.abs(touch.clientX - start.x) < 100
            ) {
              dismissForm();
            }
          }}
          onTouchCancel={() => {
            contactRouteSwipeStart.current = null;
          }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && leaving)
              void navigate({ to: "/muc-vu" });
          }}
        >
          <button
            type="button"
            onClick={dismissForm}
            className="flex h-12 items-center gap-1 pl-4 pt-2 text-base text-slate-700"
          >
            <ChevronLeft className="h-5 w-5" />
            Quay lại
          </button>
          <h1 className="px-4 pb-4 text-xl font-bold mt-2">
            Thông tin người phụ trách
          </h1>
          <form
            id="ministry-contact-form"
            className="space-y-4 px-4 pb-0"
            onSubmit={submitMinistryContact}
          >
            <div>
              <Label htmlFor="ministry-route-dept">Mục vụ</Label>
              <button
                type="button"
                id="ministry-route-dept"
                aria-expanded={departmentOptionsOpen}
                onClick={() => setDepartmentOptionsOpen((value) => !value)}
                className="flex h-11 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-left text-sm text-slate-900"
              >
                {formDepartment}
              </button>
              <div
                aria-hidden={!departmentOptionsOpen}
                className={`grid overflow-hidden transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${departmentOptionsOpen ? "mt-1 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0 pointer-events-none"}`}
              >
                <div className="min-h-0 overflow-hidden rounded-md border border-slate-200 bg-white text-sm text-slate-900">
                  {ministries.map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      tabIndex={departmentOptionsOpen ? 0 : -1}
                      onClick={() => {
                        setFormDepartment(item.name);
                        setDepartmentOptionsOpen(false);
                      }}
                      className="block min-h-11 w-full border-b border-slate-100 px-3 py-2 text-left text-sm text-slate-900 last:border-0 hover:bg-slate-50"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="ministry-route-church-search">Hội Thánh</Label>
              <input
                id="ministry-route-church-search"
                value={churchSearch}
                onFocus={() => setChurchOptionsOpen(true)}
                onChange={(event) => {
                  setChurchSearch(event.target.value);
                  setChurchOptionsOpen(true);
                }}
                placeholder={
                  churchId
                    ? churches.find((church) => String(church.id) === churchId)
                        ?.name
                    : "Chọn Hội Thánh"
                }
                className="w-full h-11 rounded-md border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-900"
              />
              <div
                aria-hidden={!churchOptionsOpen}
                className={`grid overflow-hidden transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${churchOptionsOpen ? "mt-1 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0 pointer-events-none"}`}
              >
                <div className="min-h-0 max-h-64 overflow-y-auto rounded-md border border-slate-200 bg-white text-sm text-slate-900">
                  {filteredChurches.map((church) => (
                    <button
                      type="button"
                      key={church.id}
                      tabIndex={churchOptionsOpen ? 0 : -1}
                      onClick={() => {
                        setChurchId(String(church.id));
                        setChurchSearch("");
                        setChurchOptionsOpen(false);
                      }}
                      className="block min-h-11 w-full border-b border-slate-100 px-3 py-2 text-left text-sm text-slate-900 last:border-0 hover:bg-slate-50"
                    >
                      {church.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <LabeledInput
              id="ministry-route-person"
              label="Họ và tên người phụ trách"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
            />
            <LabeledInput
              id="ministry-route-note"
              label="Vai trò / Ghi chú"
              value={personNote}
              onChange={(e) => setPersonNote(e.target.value)}
            />
            <LabeledInput
              id="ministry-route-email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <LabeledInput
              id="ministry-route-phone"
              label="Số điện thoại"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {formError && (
              <p role="alert" className="text-sm text-red-700">
                {formError}
              </p>
            )}
            <p className="pt-6 text-sm text-slate-500">
              Thông tin sẽ được gửi để quản trị viên duyệt trước khi cập nhật
              danh sách.
            </p>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="w-full rounded-lg bg-slate-900 hover:bg-black"
            >
              {submitting ? "Đang gửi…" : "Gửi thông tin"}
            </Button>
          </form>
        </section>
      )}

      {!contactRoute && ministries.length > 0 && (
        <div
          ref={pagerRef}
          className="overflow-hidden touch-pan-y"
          onTouchStart={(event) => {
            const touch = event.touches[0];
            pageSwipeStart.current = touch
              ? { x: touch.clientX, y: touch.clientY }
              : null;
          }}
          onTouchMove={(event) => {
            const start = pageSwipeStart.current;
            const touch = event.touches[0];
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            if (Math.abs(dx) <= Math.abs(touch.clientY - start.y)) return;
            setDraggingPage(true);
            setDragOffset(
              (selectedIndex === 0 && dx > 0) ||
              (selectedIndex === ministries.length - 1 && dx < 0)
                ? dx * 0.25
                : dx,
            );
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0];
            if (touch) finishPageSwipe(touch.clientX, touch.clientY);
          }}
          onTouchCancel={() => {
            pageSwipeStart.current = null;
            setDraggingPage(false);
            setDragOffset(0);
          }}
        >
          <div
            className={`flex items-start ${draggingPage ? "" : "transition-transform duration-300 ease-out motion-reduce:transition-none"}`}
            style={{ transform: `translateX(calc(-${selectedIndex * 100}% + ${dragOffset}px))` }}
          >
          {ministries.map((ministry, index) => {
            const ministryPeople = [
              ...ministry.workers,
              ...approvedContacts.filter((contact) => contact.department === ministry.name),
            ];
            return (
        <section key={ministry.name} aria-hidden={index !== selectedIndex} className="min-w-full space-y-4">
          {ministry.leader && (
            <Card className="border-indigo-100 bg-indigo-50/60 p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                Trưởng mục vụ
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {ministry.leader.name}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {formatChurchName(ministry.leader.church)}
                  </p>
                  {ministry.leader.note && (
                    <p className="mt-1 text-sm text-slate-500">
                      {ministry.leader.note}
                    </p>
                  )}
                </div>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  {ministry.leader.email && (
                    <ContactValue
                      type="email"
                      value={ministry.leader.email}
                    />
                  )}
                  {ministry.leader.phone && (
                    <ContactValue
                      type="phone"
                      value={ministry.leader.phone}
                    />
                  )}
                </div>
              </div>
            </Card>
          )}

          <div className="overflow-hidden rounded-xl">
            <div className="px-4 py-3">
              <h2 className="text-base font-semibold text-slate-900">
                Nhân sự phụ trách tại các Hội Thánh
              </h2>
            </div>
            {ministryPeople.length === 0 ? (
              <div className="flex flex-col items-start gap-3 px-4 pb-4">
                <p className="text-sm text-slate-500">
                  Chưa có nhân sự phụ trách nào được cập nhật.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => loadChurches(ministry.name)}
                >
                  Bổ sung thông tin
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {ministryPeople.map((person) => (
                  <article
                    key={
                      "requestId" in person
                        ? `contact-${person.requestId}`
                        : person.email
                    }
                    className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:gap-x-6"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        {person.name}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {formatChurchName(person.church)}
                      </p>
                      {person.note && (
                        <p className="mt-1 text-sm text-slate-500">
                          {person.note}
                        </p>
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
            )}
          </div>
        </section>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
}
