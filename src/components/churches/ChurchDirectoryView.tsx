import { DirectorySearchBar } from "@/components/details/DirectorySearchBar";
import { cn } from "@/lib/utils";
import { ChurchListCard } from "@/components/churches/ChurchListCard";
import type { useChurchesPageModel } from "@/hooks/use-churches-page-model";

type Model = ReturnType<typeof useChurchesPageModel>;

export function ChurchDirectoryView({ model }: { model: Model }) {
  const {
    queryClient,
    openChurch,
    setRegionFilter,
    setFormFilter,
    search,
    handleSearchChange,
    totalChurches,
    regionFilter,
    formFilter,
    isPending,
    isFetching,
    churchList,
    loadMoreRef,
  } = model;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
            Danh bộ Hội Thánh ({totalChurches})
          </h1>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Chi hội, Hội nhánh & Điểm nhóm trực thuộc
          </p>
        </div>
      </div>

      <DirectorySearchBar
        value={search}
        onChange={handleSearchChange}
        placeholder="Tìm tên Hội Thánh, Mục sư quản nhiệm, phường/xã mới hoặc địa chỉ..."
      />

      {/* Region & Form Filter Pills */}
      <div className="space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
          {["ALL", "I", "II", "III", "IV", "V", "VI"].map((kv) => (
            <button
              key={kv}
              type="button"
              onClick={() => setRegionFilter(kv)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer min-h-9",
                regionFilter === kv
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100",
              )}
            >
              {kv === "ALL" ? "Tất cả KV" : `Khu vực ${kv}`}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none &::-webkit-scrollbar:[hidden]">
          {["ALL", "Chi hội", "Điểm nhóm", "Hội nhánh"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormFilter(f)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer min-h-9",
                formFilter === f
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50",
              )}
            >
              {f === "ALL" ? "Mọi hình thức" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Congregation Cards */}
      {(isPending || isFetching) && churchList.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white border border-slate-200/70 animate-pulse"
            />
          ))}
        </div>
      ) : churchList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-xs font-medium text-slate-900">
            Không tìm thấy cơ sở phù hợp
          </p>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Thử thay đổi bộ lọc Khu vực hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {churchList.map((ch) => (
            <ChurchListCard
              key={ch.id}
              church={ch}
              onClick={() => {
                queryClient.setQueryData(["church-preview", ch.id], ch);
                openChurch(ch.id);
              }}
            />
          ))}
          {isFetching && churchList.length > 0 && (
            <div className="text-center py-4 text-sm text-slate-500 leading-tight">
              Đang tải thêm…
            </div>
          )}
          <div ref={loadMoreRef} className="h-px" />
        </div>
      )}
    </div>
  );
}
