import { ShieldCheck } from "lucide-react";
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
  const zoneNumber = zoneMatch ? Number(zoneMatch[1]) : null;

  return {
    zoneNumber,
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
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 sm:pb-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Ban Đại diện Tin Lành TP.HCM
        </h2>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:grid-cols-2 lg:grid-cols-3">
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
                "min-w-0 rounded-xl border border-slate-200 bg-white p-3.5 transition-all duration-200",
                isZoneLeader && "cursor-pointer hover:border-slate-300",
                highlighted &&
                  "-translate-y-0.5 border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15",
              )}
            >
              <p className="text-sm font-semibold text-slate-900 leading-snug break-words">
                {member.name}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {roleTag && (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    {roleTag}
                  </span>
                )}
                {duties.map((duty) => (
                  <span
                    key={duty}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600 break-words"
                  >
                    {duty}
                  </span>
                ))}
                {zoneNumber && (
                  <span className="rounded-md border border-indigo-200/70 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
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
