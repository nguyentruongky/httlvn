import { GitBranch, MapPin, Phone, User, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { displayChurchName, displayPastorName, displayRegionCode, capitalize } from "@/lib/utils";

export type ChurchListItem = {
  id: number;
  form: string;
  legalType: string;
  autonomy: string | null;
  name: string;
  shortName: string;
  parentChurchName: string | null;
  regionCode: string;
  newAddress: string | null;
  oldAddress: string | null;
  memberCount: number;
  affiliatedCount: number;
  pastorName: string | null;
  pastorTitle: string | null;
  pastorRole: string | null;
  pastorPhone: string | null;
};

const formBadgeVariant = (form: string) => {
  switch (form) {
    case "Chi hội":
      return "primary";
    case "Điểm nhóm":
      return "tertiary";
    case "Hội nhánh":
      return "quaternary";
    default:
      return "default";
  }
};

const legalTypeBadgeVariant = (legalType: string) =>
  legalType === "Chính thức" ? "secondary" : "outline";

export function ChurchListCard({
  church,
  onClick,
}: {
  church: ChurchListItem;
  onClick: () => void;
}) {
  const address = church.newAddress || church.oldAddress;
  return (
    <div
      onClick={onClick}
      className="rounded-xl border border-slate-200/80 bg-white p-4 hover:border-indigo-300 transition-colors active:scale-[0.99] cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="default" className="px-2 font-mono">
              {displayRegionCode(church.regionCode)}
            </Badge>
            <Badge variant={formBadgeVariant(church.form)}>{church.form}</Badge>
            <Badge variant={legalTypeBadgeVariant(church.legalType)}>
              {church.legalType}
            </Badge>
            {church.autonomy && (
              <Badge
                variant="default"
                className="bg-slate-900 text-white border-transparent"
              >
                {church.autonomy}
              </Badge>
            )}
          </div>
          <h3 className="mt-2 text-sm font-bold text-slate-900 leading-tight">
            {displayChurchName(church.form, church.shortName ?? church.name)}
          </h3>
          {church.parentChurchName && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 leading-tight">
              <GitBranch className="h-3.5 w-3.5" />
              <span>Hội Thánh {capitalize(church.parentChurchName)}</span>
            </p>
          )}
          <p className="mt-1.5 text-sm text-slate-600 flex items-start gap-1.5 leading-snug">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
            <span>
              {address || "Đang cập nhật địa chỉ"}
              {address && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="ml-2 inline whitespace-nowrap text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Xem bản đồ
                </a>
              )}
            </span>
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-1.5 text-xs font-bold text-slate-900">
            <Users className="h-3.5 w-3.5 text-indigo-600" />
            <span>{church.memberCount.toLocaleString("vi-VN")}</span>
          </div>
          {church.affiliatedCount > 0 && (
            <p className="mt-1 text-xs font-medium text-indigo-600 leading-tight">
              +{church.affiliatedCount} ĐN/HN
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 leading-tight">
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {church.pastorName ? (
            <>
              <strong className="min-w-0 line-clamp-2 wrap-break-word text-slate-800">
                {displayPastorName(church.pastorTitle, church.pastorName)}
              </strong>
              {church.pastorRole && (
                <span className="ml-1 text-xs font-medium text-slate-400">
                  ({church.pastorRole})
                </span>
              )}
            </>
          ) : (
            <span className="italic text-slate-400">Khuyết Quản nhiệm</span>
          )}
        </span>
        {church.pastorPhone && (
          <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 leading-tight">
            <Phone className="h-3 w-3 text-slate-400" />
            <a
              href={`tel:${church.pastorPhone}`}
              onClick={(event) => event.stopPropagation()}
              className="hover:underline cursor-pointer"
            >
              {church.pastorPhone}
            </a>
          </span>
        )}
      </div>
    </div>
  );
}
