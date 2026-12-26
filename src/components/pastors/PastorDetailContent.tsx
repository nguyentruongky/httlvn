import type { ReactNode } from "react";
import { EditRequestForm } from "@/components/details/EditRequestForm";
import {
  Building2,
  CalendarDays,
  Church,
  Mail,
  Phone,
  Shield,
  UserRound,
} from "lucide-react";
import type { PastorItem } from "@/pages/PastorPage";
import { displayChurchName } from "@/lib/utils";

type PastorAssignment = PastorItem["assignments"][number];
type PastorHistoryItem = NonNullable<PastorItem["histories"]>[number];

interface CurrentPosition {
  historyId?: number;
  role: string;
  workplace: string;
  startYear: number | null;
  endYear: number | null;
}

interface HistoryPeriodGroup {
  key: string;
  label: string;
  items: PastorHistoryItem[];
}

const CHURCH_PREFIX_REGEX = /^(hội thánh|chi hội|điểm nhóm|hội nhánh)\s+/i;
const WORKPLACE_STRIP_REGEX =
  /^(hội thánh|chi hội|hội nhánh|điểm nhóm|church)\s+/i;

const CHURCH_FORMS: Record<string, string> = {
  church: "Chi hội",
  "hội thánh": "Chi hội",
  "chi hội": "Chi hội",
  "điểm nhóm": "Điểm nhóm",
  "hội nhánh": "Hội nhánh",
};

function stripWorkplacePrefix(name: string): string {
  return name.trim().replace(WORKPLACE_STRIP_REGEX, "");
}

function normalizeWorkplaceKey(name: string): string {
  return stripWorkplacePrefix(name).toLowerCase();
}

function displayHistoryWorkplace(
  locationType: string | null | undefined,
  workplace: string,
): string {
  const cleanWorkplace = workplace.trim().replace(/^church\s+/i, "");
  const type = locationType?.trim().toLowerCase();
  const explicitForm = cleanWorkplace.match(CHURCH_PREFIX_REGEX)?.[1];

  // A generic "church" category must not override an explicit workplace type.
  const form =
    type === "church"
      ? (explicitForm ?? "Chi hội")
      : type &&
        (CHURCH_FORMS[type] ??
          (type.startsWith("chi hội") ? "Chi hội" : undefined));

  if (form) {
    const name = cleanWorkplace.replace(CHURCH_PREFIX_REGEX, "");
    return displayChurchName(form, name);
  }

  if (!type) return cleanWorkplace;

  const label = type === "organization" ? "Cơ quan" : locationType!.trim();
  return `${label} ${cleanWorkplace}`;
}

function buildInitialPositions(person: PastorItem): CurrentPosition[] {
  const currentYear = new Date().getFullYear();
  const positions: CurrentPosition[] = (person.histories ?? [])
    .filter(
      (history) =>
        history.endYear === null || history.endYear >= currentYear,
    )
    .map((history) => ({
      historyId: history.id,
      role: history.title,
      workplace: history.workplace,
      startYear: history.startYear,
      endYear: history.endYear,
    }));

  for (const assignment of person.assignments ?? []) {
    const exists = positions.some(
      (position) =>
        normalizeWorkplaceKey(position.workplace) ===
          normalizeWorkplaceKey(assignment.churchName) &&
        position.role === assignment.role,
    );

    if (!exists) {
      const matchingHistory = (person.histories ?? [])
        .filter(
          (history) =>
            normalizeWorkplaceKey(history.workplace) ===
              normalizeWorkplaceKey(assignment.churchName) &&
            history.title === assignment.role,
        )
        .sort(
          (a, b) =>
            (b.endYear ?? Infinity) - (a.endYear ?? Infinity) ||
            (b.startYear ?? 0) - (a.startYear ?? 0),
        )[0];
      positions.push({
        historyId: matchingHistory?.id,
        role: assignment.role,
        workplace: assignment.churchName,
        startYear: matchingHistory?.startYear ?? null,
        endYear: matchingHistory?.endYear ?? null,
      });
    }
  }

  if (!positions.length && person.tenNhiemSo?.trim()) {
    positions.push({
      role: person.chucVu ?? "",
      workplace: person.tenNhiemSo.trim(),
      startYear: null,
      endYear: null,
    });
  }

  return positions;
}

function groupHistoriesByPeriod(
  histories: PastorHistoryItem[] = [],
): HistoryPeriodGroup[] {
  const grouped = new Map<
    string,
    { startYear: number | null; endLabel: string; items: PastorHistoryItem[] }
  >();

  for (const history of histories) {
    const endLabel = history.endYear === null ? "nay" : String(history.endYear);
    const key = `${history.startYear ?? ""}-${endLabel}`;
    const existing = grouped.get(key);

    if (existing) {
      existing.items.push(history);
    } else {
      grouped.set(key, {
        startYear: history.startYear,
        endLabel,
        items: [history],
      });
    }
  }

  return [...grouped.entries()]
    .sort(([, a], [, b]) => (b.startYear ?? 0) - (a.startYear ?? 0))
    .map(([key, group]) => {
      const startLabel =
        group.startYear !== null ? String(group.startYear) : "";
      const label =
        startLabel && group.endLabel
          ? `${startLabel}–${group.endLabel}`
          : startLabel || group.endLabel;

      return {
        key,
        label,
        items: [...group.items].sort((a, b) => a.sortOrder - b.sortOrder),
      };
    });
}

function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-slate-200/70 ${className}`}
      aria-hidden="true"
    />
  );
}

function SectionHeading({
  icon,
  title,
  className = "",
}: {
  icon: ReactNode;
  title: string;
  className?: string;
}) {
  return (
    <h2
      className={`text-xs font-semibold text-slate-900 mb-3 flex items-center gap-2 leading-none ${className}`}
    >
      {icon}
      <span>{title}</span>
    </h2>
  );
}

function PersonalInfoSection({
  person,
  loading,
}: {
  person: PastorItem;
  loading: boolean;
}) {
  const hasAnyInfo = Boolean(person.namSinh || person.phone || person.email);

  return (
    <section>
      <SectionHeading
        icon={<UserRound className="h-3.5 w-3.5 text-slate-900" />}
        title="Thông tin cá nhân"
      />
      {loading && !hasAnyInfo ? (
        <div
          className="flex flex-col items-start gap-2"
          aria-label="Đang tải thông tin cá nhân"
        >
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-3 w-40" />
          <SkeletonBlock className="h-3 w-48" />
        </div>
      ) : (
        hasAnyInfo && (
          <div className="flex flex-col items-start gap-2">
            {person.namSinh && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-600 leading-tight">
                <CalendarDays
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <strong className="font-semibold text-slate-800">
                  {person.namSinh}
                </strong>
              </span>
            )}
            {person.phone && (
              <a
                href={`tel:${person.phone}`}
                className="inline-flex items-center gap-1 text-xs text-slate-600 hover:underline cursor-pointer leading-tight"
              >
                <Phone className="h-3 w-3 text-slate-400" />{" "}
                <strong className="font-mono font-semibold text-slate-800">
                  {person.phone}
                </strong>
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
        )
      )}
    </section>
  );
}

function AssignmentCard({
  assignment,
  onChurchClick,
}: {
  assignment: PastorAssignment;
  onChurchClick: (churchId: number | null) => void;
}) {
  const isOrg =
    assignment.organizationId !== null && assignment.churchId === null;
  const isInteractive = !assignment.isOtherWork && !isOrg;

  const displayTitle = assignment.isOtherWork
    ? assignment.churchName
    : assignment.churchId !== null
      ? displayChurchName(assignment.form, assignment.churchName)
      : assignment.churchName;

  return (
    <div
      onClick={
        isInteractive ? () => onChurchClick(assignment.churchId) : undefined
      }
      className={`flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 transition-colors ${
        isInteractive ? "hover:bg-slate-50 cursor-pointer" : ""
      }`}
    >
      <div className="flex items-center gap-2">
        {isInteractive && (
          <Church className="h-3.5 w-3.5 text-slate-900 shrink-0" />
        )}
        {isOrg && (
          <Building2 className="h-3.5 w-3.5 text-slate-900 shrink-0" />
        )}
        <div className="line-clamp-2 wrap-break-word text-xs font-medium text-slate-900 leading-tight">
          {displayTitle}
        </div>
      </div>
      <div className="text-right">
        <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">
          {assignment.role}
        </span>
      </div>
    </div>
  );
}

function AssignmentsSection({
  assignments,
  loading,
  onChurchClick,
}: {
  assignments: PastorAssignment[];
  loading: boolean;
  onChurchClick: (churchId: number | null) => void;
}) {
  const showLoadingSkeleton = loading && assignments.length === 0;
  const countSuffix = showLoadingSkeleton ? "" : ` (${assignments.length})`;

  return (
    <section className="mt-10">
      <SectionHeading
        icon={<Church className="h-3.5 w-3.5 text-slate-900" />}
        title={`Công tác / Chức vụ${countSuffix}`}
      />
      {showLoadingSkeleton ? (
        <div className="space-y-2" aria-label="Đang tải công tác và chức vụ">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <SkeletonBlock className="h-4 w-4 shrink-0 rounded-full" />
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="ml-auto h-5 w-20" />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {assignments.map((assignment, index) => (
            <AssignmentCard
              key={`${assignment.organizationId ?? "no-org"}-${assignment.churchId ?? "no-church"}-${assignment.role}-${index}`}
              assignment={assignment}
              onChurchClick={onChurchClick}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function HistoryPeriodGroup({ group }: { group: HistoryPeriodGroup }) {
  return (
    <div className="relative pb-4 pl-5 last:pb-0">
      <span className="absolute -left-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-indigo-500 ring-1 ring-indigo-500" />
      <p className="mb-1.5 text-xs font-medium text-slate-500 leading-tight">
        {group.label}
      </p>
      <div className="space-y-1">
        {group.items.map((history) => (
          <p key={history.id} className="text-xs leading-tight text-slate-900">
            <strong className="font-bold">{history.title}</strong>{" "}
            {displayHistoryWorkplace(history.locationType, history.workplace)}
          </p>
        ))}
      </div>
    </div>
  );
}

function MinistryHistorySection({
  histories,
  loading,
}: {
  histories: PastorHistoryItem[];
  loading: boolean;
}) {
  const periodGroups = groupHistoriesByPeriod(histories);

  return (
    <section className="mt-5 pt-4">
      <SectionHeading
        icon={<Shield className="h-3.5 w-3.5 text-slate-900" />}
        title="Quá trình hầu việc Chúa"
      />
      <div className="ml-1 border-l border-slate-200">
        {loading && histories.length === 0 ? (
          <div
            className="relative space-y-2 pb-2 pl-5"
            aria-label="Đang tải quá trình hầu việc Chúa"
          >
            <span className="absolute -left-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-slate-300 ring-1 ring-slate-300" />
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="h-4 w-3/4" />
          </div>
        ) : periodGroups.length > 0 ? (
          periodGroups.map((group) => (
            <HistoryPeriodGroup key={group.key} group={group} />
          ))
        ) : (
          <p className="pl-5 text-xs text-slate-500">
            Chưa có quá trình hầu việc Chúa.
          </p>
        )}
      </div>
    </section>
  );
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
  if (!person) {
    return null;
  }

  const initialPositions = buildInitialPositions(person);
  const histories = person.histories ?? [];
  const showAssignmentsAndHistory = person.assignments.length > 0 || loading;

  return (
    <div className="space-y-5 mb-4">
      {person.id && (
        <EditRequestForm
          headerAction
          key={person.id}
          targetType="pastor"
          targetId={person.id}
          values={person}
          initialPositions={initialPositions}
        />
      )}

      <PersonalInfoSection person={person} loading={loading} />

      {showAssignmentsAndHistory && (
        <>
          <AssignmentsSection
            assignments={person.assignments}
            loading={loading}
            onChurchClick={onChurchClick}
          />
          <MinistryHistorySection histories={histories} loading={loading} />
        </>
      )}
    </div>
  );
}
