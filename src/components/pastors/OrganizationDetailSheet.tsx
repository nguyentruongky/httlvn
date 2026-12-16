import { User } from "lucide-react";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import type { PastorPreview } from "@/components/details/detail-popup-context";

type Organization = {
  name: string;
  pastors?: Array<PastorPreview & { role?: string; id?: number }>;
};

export function OrganizationDetailSheet({
  organization,
  onClose,
  onPastorClick,
}: {
  organization: Organization | null;
  onClose: () => void;
  onPastorClick: (pastor: PastorPreview) => void;
}) {
  return (
    <ResponsiveSheet
      open={Boolean(organization)}
      onOpenChange={(open) => !open && onClose()}
      title={organization?.name ?? ""}
    >
      {organization?.pastors && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200/80 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider leading-none">Nhân sự</p>
            <div className="space-y-1.5">
              {organization.pastors.map((pastor) => (
                <button
                  key={pastor.id || pastor.name}
                  type="button"
                  onClick={() => onPastorClick(pastor)}
                  className="w-full text-left flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 hover:bg-slate-50 transition-colors"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="min-w-0">
                      {pastor.title && <span className="block text-xs text-slate-500 leading-tight">{pastor.title}</span>}
                      <span className="block line-clamp-2 break-words text-xs font-medium text-slate-900 leading-tight">{pastor.name}</span>
                    </span>
                  </span>
                  <span className="shrink-0 rounded bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 leading-tight">{pastor.role}</span>
                </button>
              ))}
              {organization.pastors.length === 0 && <div className="text-xs text-slate-500 text-center py-4 leading-tight">Chưa có mục sư nào được phân công</div>}
            </div>
          </div>
        </div>
      )}
    </ResponsiveSheet>
  );
}
