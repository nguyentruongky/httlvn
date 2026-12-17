import { EditRequestForm } from "@/components/details/EditRequestForm";
import { Building2, Church, Mail, Phone, Shield } from "lucide-react";
import type { PastorItem } from "@/pages/PastorPage";
import { displayChurchName } from "@/lib/utils";

function displayHistoryWorkplace(
  locationType: string | null | undefined,
  workplace: string,
) {
  const cleanWorkplace = workplace.trim().replace(/^church\s+/i, "");
  const type = locationType?.trim().toLowerCase();
  const churchForms: Record<string, string> = {
    church: "Chi hội",
    "hội thánh": "Chi hội",
    "chi hội": "Chi hội",
    "điểm nhóm": "Điểm nhóm",
    "hội nhánh": "Hội nhánh",
  };
  // A generic "church" category must not override an explicit workplace type.
  const explicitForm = cleanWorkplace.match(/^(hội thánh|chi hội|điểm nhóm|hội nhánh)\s+/i)?.[1];
  const form = type === "church"
    ? explicitForm ?? "Chi hội"
    : type && (churchForms[type] ?? (type.startsWith("chi hội") ? "Chi hội" : undefined));
  if (form) {
    const name = cleanWorkplace.replace(
      /^(hội thánh|chi hội|điểm nhóm|hội nhánh)\s+/i,
      "",
    );
    return displayChurchName(form, name);
  }
  if (!type) return cleanWorkplace;
  const label = type === "organization" ? "Cơ quan" : locationType!.trim();
  return `${label} ${cleanWorkplace}`;
}

export function PastorDetailContent({
  person,
  loading = false,
  onChurchClick,
}: {
  person: PastorItem | null;
  loading?: boolean;
  onChurchClick: (churchId: number | null) => void;
}) {
  const ongoingHistories = (person?.histories ?? []).filter(history => history.endYear === null);
  const currentPositions: { historyId?: number; role: string; workplace: string; startYear: number | null; endYear: number | null }[] = ongoingHistories.map(history => ({
    historyId: history.id,
    role: history.title,
    workplace: history.workplace,
    startYear: history.startYear,
    endYear: history.endYear,
  }));
  const workplaceKey = (name: string) => name.trim().toLowerCase().replace(/^(hội thánh|chi hội|hội nhánh|điểm nhóm|church)\s+/i, '');
  for (const assignment of person?.assignments ?? []) {
    if (!currentPositions.some(position => workplaceKey(position.workplace) === workplaceKey(assignment.churchName) && position.role === assignment.role)) {
      currentPositions.push({ role: assignment.role, workplace: assignment.churchName, startYear: null, endYear: null });
    }
  }
  if (!currentPositions.length && person?.tenNhiemSo?.trim()) {
    currentPositions.push({ role: person.chucVu ?? "", workplace: person.tenNhiemSo.trim(), startYear: null, endYear: null });
  }
  const skeleton = (className: string) => (
    <div
      className={`animate-pulse rounded bg-slate-200/70 ${className}`}
      aria-hidden="true"
    />
  );
  return (
    <>
      {person && (
        <div className="space-y-5 mb-4">
          {!loading && person.id && (
            <EditRequestForm
              headerAction
              key={person.id}
              targetType="pastor"
              targetId={person.id}
              values={person}
              initialPositions={currentPositions}
            />
          )}
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {person.namSinh && (
                <span className="text-xs text-slate-600 leading-tight">
                  Năm sinh:{" "}
                  <strong className="font-semibold text-slate-800">
                    {person.namSinh}
                  </strong>
                </span>
              )}
              {person.phone && (
                <a
                  href={`tel:${person.phone}`}
                  className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer leading-tight"
                >
                  <Phone className="h-3 w-3 text-slate-500 shrink-0" />
                  <span>{person.phone}</span>
                </a>
              )}
              {person.email && (
                <a
                  href={`mailto:${person.email}`}
                  className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer leading-tight"
                >
                  <Mail className="h-3 w-3 text-slate-500 shrink-0" />
                  <span>{person.email}</span>
                </a>
              )}
            </div>

            {(person.assignments.length > 0 || loading) && (
              <>
                <h2 className="text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none">
                  <Church className="h-3.5 w-3.5 text-indigo-600" />
                  Công tác / Chức vụ
                  {loading && person.assignments.length === 0
                    ? ""
                    : ` (${person.assignments.length})`}
                </h2>
                {loading && person.assignments.length === 0 ? (
                  <div
                    className="space-y-2"
                    aria-label="Đang tải công tác và chức vụ"
                  >
                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                      {skeleton("h-4 w-4 shrink-0 rounded-full")}
                      {skeleton("h-4 w-2/3")}
                      {skeleton("ml-auto h-5 w-20")}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {person.assignments.map((a) => {
                      const isOrg =
                        a.organizationId !== null && a.churchId === null;
                      return (
                        <div
                          key={`${a.organizationId || a.churchId}-${a.role}`}
                          onClick={
                            a.isOtherWork || isOrg
                              ? undefined
                              : () => onChurchClick(a.churchId)
                          }
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            {!a.isOtherWork && !isOrg && (
                              <Church className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            )}
                            {isOrg && (
                              <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            )}
                            <div className="line-clamp-2 wrap-break-word text-xs font-medium text-slate-900 leading-tight">
                              {a.isOtherWork
                                ? a.churchName
                                : a.churchId !== null
                                  ? displayChurchName(a.form, a.churchName)
                                  : a.churchName}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
                              {a.role}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <h2 className="mt-5 text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none pt-4">
                  <Shield className="h-3.5 w-3.5 text-indigo-600" />
                  Quá trình hầu việc Chúa
                </h2>
                <div className="ml-1 border-l border-slate-200">
                  {loading && (person.histories ?? []).length === 0 ? (
                    <div
                      className="relative space-y-2 pb-2 pl-5"
                      aria-label="Đang tải quá trình hầu việc Chúa"
                    >
                      <span className="absolute -left-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-slate-300 ring-1 ring-slate-300" />
                      {skeleton("h-3 w-16")}
                      {skeleton("h-4 w-3/4")}
                    </div>
                  ) : (person.histories ?? []).length > 0 ? (
                    (() => {
                      const groupedHistories = new Map<
                        string,
                        NonNullable<PastorItem["histories"]>
                      >();
                      for (const history of person.histories ?? []) {
                        const key = `${history.startYear ?? ""}-${history.endYear ?? "nay"}`;
                        const group = groupedHistories.get(key) ?? [];
                        group.push(history);
                        groupedHistories.set(key, group);
                      }

                      return [...groupedHistories.entries()]
                        .sort(([periodA], [periodB]) => {
                          const startA = Number(periodA.split("-")[0]) || 0;
                          const startB = Number(periodB.split("-")[0]) || 0;
                          return startB - startA;
                        })
                        .map(([period, histories]) => (
                          <div
                            key={period}
                            className="relative pb-4 pl-5 last:pb-0"
                          >
                            <span className="absolute -left-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-indigo-500 ring-1 ring-indigo-500" />
                            <p className="mb-1.5 text-xs font-medium text-slate-500 leading-tight">
                              {period.replace("-", "–")}
                            </p>
                            <div className="space-y-1">
                              {[...histories]
                                .sort((a, b) => a.sortOrder - b.sortOrder)
                                .map((history) => (
                                  <p
                                    key={history.id}
                                    className="text-xs leading-tight text-slate-900"
                                  >
                                    <strong className="font-bold">
                                      {history.title}
                                    </strong>{" "}
                                    {displayHistoryWorkplace(
                                      history.locationType,
                                      history.workplace,
                                    )}
                                  </p>
                                ))}
                            </div>
                          </div>
                        ));
                    })()
                  ) : (
                    <p className="text-xs text-slate-500">
                      Chưa có quá trình hầu việc Chúa.
                    </p>
                  )}
                </div>
              </>
            )}
          </>
        </div>
      )}
    </>
  );
}
