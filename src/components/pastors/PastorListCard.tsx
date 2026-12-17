import { Building2, Church, Phone } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { PastorItem } from "@/pages/PastorPage";
import { displayChurchName, displayPastorName, displayRegionCode } from "@/lib/utils";

export function PastorListCard({
  pastor,
  onOpen,
  onChurchClick,
  onOrganizationClick,
}: {
  pastor: PastorItem;
  onOpen: () => void;
  onChurchClick: (id: number | null) => void;
  onOrganizationClick: (id: number | null) => void;
}) {
  return (
    <Card
      onClick={onOpen}
      className="p-4 space-y-3 hover:border-indigo-300/60 transition-colors cursor-pointer"
    >
      <div className="space-y-1">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          className="mt-1.5 block text-left line-clamp-2 wrap-break-word text-sm font-bold text-slate-900 leading-tight hover:text-indigo-600"
        >
          {displayPastorName(pastor.title, pastor.name)}
        </button>
        {pastor.phone && (
          <a
            href={`tel:${pastor.phone}`}
            onClick={(event) => event.stopPropagation()}
            className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 hover:underline cursor-pointer mb-4 leading-tight"
          >
            <Phone className="h-3 w-3 text-slate-500 shrink-0" />
            <span>{pastor.phone}</span>
          </a>
        )}
        {pastor.assignments.length > 0 && (
          <div className="space-y-1">
            {pastor.assignments.map((assignment, index) => {
              const isOrg =
                assignment.organizationId !== null &&
                assignment.churchId === null;
              return (
                <div
                  key={`assign-${index}`}
                  onClick={
                    assignment.isOtherWork
                      ? undefined
                      : (event) => {
                          event.stopPropagation();
                          isOrg
                            ? onOrganizationClick(assignment.organizationId)
                            : onChurchClick(assignment.churchId);
                        }
                  }
                  className="flex items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 hover:bg-slate-50 cursor-pointer leading-tight"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    {assignment.isOtherWork ? (
                      <span className="h-3.5 w-3.5 text-slate-400 shrink-0">
                        {assignment.churchName}
                      </span>
                    ) : (
                      <>
                        {isOrg ? (
                          <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        ) : (
                          <Church className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        )}
                        <span>
                          {assignment.churchId !== null
                            ? displayChurchName(
                                assignment.form,
                                assignment.churchName,
                              )
                            : assignment.churchName}
                          {assignment.source === "db" && !isOrg
                            ? ` (${displayRegionCode(assignment.regionCode)})`
                            : ""}
                        </span>
                      </>
                    )}
                  </span>
                  {!assignment.isOtherWork && (
                    <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
                      {assignment.role}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
