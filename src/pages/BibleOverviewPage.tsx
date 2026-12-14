import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";

type BibleArticle = {
  id: string;
  title: string;
  content: string;
  sourceUrl: string;
  tags: string[];
  questions: string;
  contact: string;
};

export function BibleOverviewPage() {
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState<BibleArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const allArticles: BibleArticle[] = [];
        let page = 1;
        let totalPages = 1;
        do {
          const response = await api.api.lessons.$get({
            query: {
              q: "Thánh Kinh Lược Khảo",
              page: String(page),
              limit: "50",
            },
          });
          if (!response.ok) throw new Error("Failed to load articles");
          const json = await response.json();
          allArticles.push(...(json.lessons as BibleArticle[]));
          totalPages = json.totalPages;
          page += 1;
        } while (page <= totalPages);
        if (active) setArticles(allArticles);
      } catch {
        if (active) setArticles([]);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredArticles = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const sorted = [...articles].sort((a, b) => {
      const numberA = Number(a.title.match(/BÀI\s+(\d+)/i)?.[1] ?? 0);
      const numberB = Number(b.title.match(/BÀI\s+(\d+)/i)?.[1] ?? 0);
      return numberB - numberA;
    });

    if (!normalizedSearch) return sorted;

    return sorted.filter((article) =>
      `${article.title} ${article.content}`
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [articles, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
            Thánh Kinh Lược Khảo
          </h1>
          <p className="mt-1 text-sm text-slate-500 leading-snug">
            {filteredArticles.length} bài
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm bài hoặc nội dung..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-44 animate-pulse rounded-xl border border-slate-200/70 bg-white"
            />
          ))}
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            Không tìm thấy bài phù hợp
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Thử từ khóa ngắn hơn hoặc khác.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredArticles.map((article) => (
            <Link
              key={article.id}
              to="/lessons/$lessonId"
              params={{ lessonId: article.id }}
              className="block"
            >
              <Card className="cursor-pointer p-4 transition-colors hover:border-indigo-300/60">
                <div className="mb-2">
                  <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700">
                    Bài {article.title.match(/BÀI\s+(\d+)/i)?.[1] ?? ""}
                  </span>
                </div>
                <h2 className="text-sm font-bold leading-snug text-slate-900">
                  {article.title
                    .replace(/^BÀI\s+\d+:\s*/i, "")
                    .replace(/^Bài\s+\d+:\s*/i, "")}
                </h2>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">
                  {article.content
                    .replace(/^Thánh Kinh Lược Khảo\s*/i, "")
                    .replace(/^BÀI\s+\d+:.*\n+/i, "")
                    .replace(/^Bài\s+\d+:.*\n+/i, "")
                    .trim()}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
