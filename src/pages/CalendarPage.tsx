import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import schedule from "@/data/calendar-events.json";

type MinistryEvent = {
  id: string;
  title: string;
  location: string;
  start: string;
  end: string;
  startTime?: string;
  endTime?: string;
};
const events: MinistryEvent[] = [...schedule].sort(
  (a, b) =>
    a.start.localeCompare(b.start) ||
    (a.startTime ?? "").localeCompare(b.startTime ?? ""),
);
const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(`${date}T12:00:00+07:00`));
const monthLabel = (month: string) =>
  `Tháng ${Number(month.slice(5))}/${month.slice(0, 4)}`;
const dateRange = (event: MinistryEvent) =>
  event.start === event.end
    ? dateLabel(event.start)
    : `${dateLabel(event.start)} – ${dateLabel(event.end)}`;

function EventDetails({ event }: { event: MinistryEvent }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <p className="mb-2 text-xs font-semibold text-indigo-600">
        {dateRange(event)}
      </p>
      <h3 className="font-semibold text-sm leading-relaxed text-slate-900">
        {event.title}
      </h3>
      <div className="mt-3 space-y-2 text-xs text-slate-500">
        {event.startTime && (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {event.startTime}
            {event.endTime && ` – ${event.endTime}`}
          </p>
        )}
        <p className="flex items-start gap-2">
          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          {event.location}
        </p>
      </div>
    </article>
  );
}

export function CalendarPage() {
  const [now, setNow] = useState(() => new Date());
  const [mode, setMode] = useState<"grid" | "list">("grid");
  // Recompute while the page stays open, including across midnight in Vietnam.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const upcoming = events.filter(
    (event) =>
      new Date(
        `${event.end}T${event.endTime ? `${event.endTime}:00` : "23:59:59.999"}+07:00`,
      ).getTime() >= now.getTime(),
  );
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const months = [
    ...new Set(
      upcoming.flatMap((event) => {
        const result: string[] = [];
        let month = event.start.slice(0, 7);
        while (month <= event.end.slice(0, 7)) {
          if (month >= today.slice(0, 7)) result.push(month);
          const [year, number] = month.split("-").map(Number);
          month = `${number === 12 ? year + 1 : year}-${String(number === 12 ? 1 : number + 1).padStart(2, "0")}`;
        }
        return result;
      }),
    ),
  ].sort();
  const [selectedMonth, setSelectedMonth] = useState("");
  const month = months.includes(selectedMonth) ? selectedMonth : months[0];
  const monthIndex = months.indexOf(month);
  const [year, monthNumber] = (month ?? today.slice(0, 7))
    .split("-")
    .map(Number);
  const offset =
    (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Lịch mục vụ</h1>

        <div
          role="group"
          aria-label="Chế độ xem"
          className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5"
        >
          <button
            type="button"
            aria-label="Xem dạng lưới"
            title="Xem dạng lưới"
            aria-pressed={mode === "grid"}
            onClick={() => setMode("grid")}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              mode === "grid"
                ? "bg-slate-900 text-white"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Xem dạng danh sách"
            title="Xem dạng danh sách"
            aria-pressed={mode === "list"}
            onClick={() => setMode("list")}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              mode === "list"
                ? "bg-slate-900 text-white"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>
      {!upcoming.length ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          <CalendarDays className="mx-auto mb-3 h-8 w-8" />
          <p>Không có sự kiện sắp tới.</p>
        </div>
      ) : mode === "list" ? (
        <div className="space-y-6">
          {[...new Set(upcoming.map((event) => event.start.slice(0, 7)))].map(
            (group) => (
              <section key={group} className="space-y-3">
                <h2 className="font-semibold">{monthLabel(group)}</h2>
                <div className="grid gap-3">
                  {upcoming
                    .filter((event) => event.start.startsWith(group))
                    .map((event) => (
                      <EventDetails key={event.id} event={event} />
                    ))}
                </div>
              </section>
            ),
          )}
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3 sm:p-4">
            <h2 className="font-semibold">{monthLabel(month)}</h2>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tháng trước"
                disabled={monthIndex <= 0}
                onClick={() => setSelectedMonth(months[monthIndex - 1])}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tháng sau"
                disabled={monthIndex >= months.length - 1}
                onClick={() => setSelectedMonth(months[monthIndex + 1])}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-7 bg-slate-50">
                {[
                  "Thứ hai",
                  "Thứ ba",
                  "Thứ tư",
                  "Thứ năm",
                  "Thứ sáu",
                  "Thứ bảy",
                  "Chúa nhật",
                ].map((day) => (
                  <div
                    key={day}
                    className="p-3 text-center text-xs font-medium text-slate-500"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {Array.from(
                  { length: Math.ceil((offset + days) / 7) * 7 },
                  (_, index) => {
                    const day = index - offset + 1;
                    const date = `${month}-${String(day).padStart(2, "0")}`;
                    const valid = day > 0 && day <= days;
                    return (
                      <div
                        key={index}
                        className={cn(
                          "min-h-32 border-t border-r border-slate-100 p-2",
                          !valid && "bg-slate-50",
                          date === today && "bg-indigo-50/50",
                        )}
                      >
                        {valid && (
                          <>
                            <p
                              className={cn(
                                "mb-2 text-xs font-medium text-slate-500",
                                date === today && "font-bold text-indigo-600",
                              )}
                            >
                              {day}
                            </p>
                            <div className="space-y-2">
                              {date >= today &&
                                upcoming
                                  .filter(
                                    (event) =>
                                      event.start <= date && event.end >= date,
                                  )
                                  .map((event) => (
                                    <details
                                      key={event.id}
                                      className="rounded-lg bg-indigo-50 p-2 text-xs text-indigo-900"
                                    >
                                      <summary className="cursor-pointer leading-relaxed focus-visible:outline-indigo-600">
                                        {event.title}
                                      </summary>
                                      <div className="mt-2 space-y-1 border-t border-indigo-100 pt-2">
                                        <p>{dateRange(event)}</p>
                                        {event.startTime && (
                                          <p>
                                            {event.startTime}
                                            {event.endTime &&
                                              ` – ${event.endTime}`}
                                          </p>
                                        )}
                                        <p>{event.location}</p>
                                      </div>
                                    </details>
                                  ))}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          </div>
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            Chọn sự kiện để xem chi tiết.{" "}
            <span className="md:hidden">Vuốt ngang để xem cả tuần.</span>
          </p>
        </section>
      )}
    </div>
  );
}
