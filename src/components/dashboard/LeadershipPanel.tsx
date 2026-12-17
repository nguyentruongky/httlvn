import { cn } from "@/lib/utils";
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
  if (members.length === 0) return null;

  return (
    <section
      aria-label="Ban Đại diện Tin Lành TP.HCM"
      className="space-y-3.5"
    >
      <div className="flex items-center gap-3">
        <h2 className="min-w-0 text-lg font-bold text-slate-900 break-words sm:text-xl">
          Ban Đại diện Tin Lành TP.HCM
        </h2>
        <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {members.length} thành viên
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {members.map((member) => {
          const { zoneNumber, duties, roleTag } = parseMember(member);
          const isZoneLeader = zoneNumber !== null;
          const highlighted = isZoneLeader && activeZone === zoneNumber;

          return (
            <div
              key={member.id ?? `${member.role}-${member.name}`}
              onMouseEnter={
                isZoneLeader ? () => onHoverZone(zoneNumber) : undefined
              }
              onMouseLeave={isZoneLeader ? () => onHoverZone(null) : undefined}
              onClick={
                isZoneLeader
                  ? (event) => {
                      event.stopPropagation();
                      onToggleZone(zoneNumber);
                    }
                  : undefined
              }
              className={cn(
                "min-w-0 rounded-xl border border-slate-200 bg-white p-4 transition-all duration-200",
                isZoneLeader && "cursor-pointer hover:border-slate-300",
                highlighted &&
                  "-translate-y-0.5 border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15",
              )}
            >
              <p className="text-base font-bold text-slate-900 leading-snug break-words">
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
                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 break-words"
                  >
                    {duty}
                  </span>
                ))}
                {zoneNumber && (
                  <span className="ml-auto rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500">
                    KV {zoneCodeFromNumber(zoneNumber)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
