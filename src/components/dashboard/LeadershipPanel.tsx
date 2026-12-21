import { cn } from "@/lib/utils";
import { useDetailPopups } from "@/components/details/detail-popup-context";
import {
  zoneCodeFromNumber,
  type ZoneInteractions,
} from "@/components/dashboard/zones";

export type LeadershipMember = {
  id?: number | string;
  role: string;
  name: string;
  responsibilities?: string | null;
};

const ZONE_LEADER_DUTY = /^trưởng khu vực\s*\d+$/i;

function parseMember(member: LeadershipMember) {
  const responsibilities = (member.responsibilities ?? "")
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);

  const zoneDuty = responsibilities.find((part) => ZONE_LEADER_DUTY.test(part));
  const zoneMatch = zoneDuty?.match(/(\d+)/);

  return {
    zoneNumber: zoneMatch ? Number(zoneMatch[1]) : null,
    duties: responsibilities.filter((part) => !ZONE_LEADER_DUTY.test(part)),
    // "Ủy viên" is the default committee role and is implied by the duties.
    roleTag: member.role === "Ủy viên" ? null : member.role,
  };
}

export function LeadershipPanel({
  members,
  activeZone,
  onHoverZone,
  onToggleZone,
}: { members: LeadershipMember[] } & ZoneInteractions) {
  const { openPastor } = useDetailPopups();
  if (members.length === 0) return null;

  return (
    <section aria-label="Ban Đại diện Tin Lành TP.HCM" className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="min-w-0 text-lg font-bold text-slate-900 wrap-break-word sm:text-xl">
          Ban Đại diện Tin Lành TP.HCM
        </h2>
        <p className="inline-flex shrink-0 items-center rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-indigo-700">
          Nhiệm kỳ 2027-2028
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {members.map((member) => {
          const { zoneNumber, duties, roleTag } = parseMember(member);
          const pastorName = member.name.replace(/^Mục sư\s+/i, "");
          const isZoneLeader = zoneNumber !== null;
          const highlighted = isZoneLeader && activeZone === zoneNumber;

          return (
            <div
              key={member.id ?? `${member.role}-${member.name}`}
              onMouseEnter={
                isZoneLeader ? () => onHoverZone(zoneNumber) : undefined
              }
              onMouseLeave={isZoneLeader ? () => onHoverZone(null) : undefined}
              onClick={() => openPastor({ name: pastorName })}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openPastor({ name: pastorName });
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Xem thông tin ${member.name}`}
              className={cn(
                "min-w-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                highlighted &&
                  "-translate-y-0.5 border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15",
              )}
            >
              <p className="text-base font-bold text-slate-900 leading-snug wrap-break-word">
                {member.name}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {roleTag && (
                  <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                    {roleTag}
                  </span>
                )}
                {duties.map((duty) => (
                  <span
                    key={duty}
                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 wrap-break-word"
                  >
                    {duty}
                  </span>
                ))}
                {zoneNumber && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleZone(zoneNumber);
                    }}
                    className="ml-auto rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 hover:border-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    aria-label={`Chọn khu vực ${zoneNumber}`}
                  >
                    KV {zoneCodeFromNumber(zoneNumber)}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
