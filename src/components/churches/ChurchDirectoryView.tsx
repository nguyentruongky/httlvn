import { SearchBar } from "@/components/ui/search-bar";
import { ChurchListCard } from "@/components/churches/ChurchListCard";
import { DirectoryCardSkeleton } from "@/components/details/DirectoryCardSkeleton";
import type { useChurchesPageModel } from "@/hooks/use-churches-page-model";
import {
  DirectoryEmptyState,
  DirectoryPageFrame,
} from "@/components/details/DirectoryPageFrame";
import { FilterChips } from "@/components/ui/filter-chips";

type Model = ReturnType<typeof useChurchesPageModel>;

export function ChurchDirectoryView({ model }: { model: Model }) {
  const {
    queryClient,
    openChurch,
    setRegionFilter,
    setFormFilter,
    search,
    handleSearchChange,
    handleSearchSubmit,
    totalChurches,
    regionFilter,
    formFilter,
    isPending,
    isFetching,
    churchList,
  } = model;
  return (
    <DirectoryPageFrame
      title={`Danh bộ Hội Thánh (${totalChurches})`}
      subtitle="Chi hội, Hội nhánh & Điểm nhóm trực thuộc"
    >

      <SearchBar
        value={search}
        onChange={handleSearchChange}
        onSubmit={handleSearchSubmit}
        placeholder="Tìm tên Hội Thánh, Mục sư quản nhiệm, phường/xã mới hoặc địa chỉ..."
      />

      {/* Region & Form Filter Pills */}
      <div className="space-y-2">
        <FilterChips
          value={regionFilter}
          onChange={setRegionFilter}
        options={["ALL", "I", "II", "III", "IV", "V", "VI"].map(
          (kv) => ({
            value: kv,
            label: kv === "ALL" ? "Tất cả KV" : `Khu vực ${kv}`,
          }),
        )}
        />
        <FilterChips
          value={formFilter}
          onChange={setFormFilter}
        options={["ALL", "Chi hội", "Điểm nhóm", "Hội nhánh"].map(
          (form) => ({
            value: form,
            label: form === "ALL" ? "Mọi hình thức" : form,
          }),
        )}
        />
      </div>

      {/* Congregation Cards */}
      {(isPending || isFetching) && churchList.length === 0 ? (
        <DirectoryCardSkeleton />
      ) : churchList.length === 0 ? (
        <DirectoryEmptyState
          title="Không tìm thấy cơ sở phù hợp"
          description="Thử thay đổi bộ lọc Khu vực hoặc từ khóa tìm kiếm."
        />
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
        </div>
      )}
    </DirectoryPageFrame>
  );
}
