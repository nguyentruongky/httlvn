import { Building2, Church, Mail, Phone, Shield } from "lucide-react";
import type { PastorItem } from "@/pages/PastorPage";
import { displayChurchName } from "@/lib/utils";

export function PastorDetailContent({ person, onChurchClick }: { person: PastorItem | null; onChurchClick: (churchId: number | null) => void }) {
  return (
    <>
          {person && (
            <div className="space-y-5">
              {(() => {
                const hasAnyData = Boolean(
                  person.name ||
                  person.title ||
                  person.phone ||
                  person.email ||
                  person.assignments.length > 0 ||
                  (person.histories ?? []).length > 0,
                );
                if (!hasAnyData) return null;
                return (
                  <>
                    <div className="flex items-end gap-3">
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

                    {person.assignments.length > 0 && (
                      <>
                        <h2 className="text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none">
                          <Church className="h-3.5 w-3.5 text-indigo-600" />
                          Công tác / Chức vụ (
                          {person.assignments.length})
                        </h2>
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
                                  <div className="line-clamp-2 break-words text-xs font-medium text-slate-900 leading-tight">
                                    {a.isOtherWork
                                      ? a.churchName
                                      : a.churchId !== null
                                        ? displayChurchName(
                                            a.form,
                                            a.churchName,
                                          )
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

                        <h2 className="mt-5 text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none">
                          <Shield className="h-3.5 w-3.5 text-indigo-600" />
                          Quá trình hầu việc Chúa
                        </h2>
                        <div className="ml-1 border-l border-slate-200">
                          {(person.histories ?? []).length > 0 ? (
                            (() => {
                              const groupedHistories = new Map<
                                string,
                                NonNullable<PastorItem["histories"]>
                              >();
                              for (const history of person.histories ??
                                []) {
                                const key = `${history.startYear ?? ""}-${history.endYear ?? "nay"}`;
                                const group = groupedHistories.get(key) ?? [];
                                group.push(history);
                                groupedHistories.set(key, group);
                              }

                              return [...groupedHistories.entries()]
                                .sort(([periodA], [periodB]) => {
                                  const startA =
                                    Number(periodA.split("-")[0]) || 0;
                                  const startB =
                                    Number(periodB.split("-")[0]) || 0;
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
                                        .sort(
                                          (a, b) => a.sortOrder - b.sortOrder,
                                        )
                                        .map((history) => (
                                          <p
                                            key={history.id}
                                            className="text-xs leading-tight text-slate-900"
                                          >
                                            <strong className="font-bold">
                                              {history.title}
                                            </strong>{" "}
                                            {history.locationType
                                              ? `${history.locationType} `
                                              : ""}
                                            {history.workplace}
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
                );
              })()}
            </div>
          )}
    </>
  );
}
