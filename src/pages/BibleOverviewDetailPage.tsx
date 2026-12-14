import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import bibleOverviewData from "../../thanh_kinh_luoc_khao_all.json";

type BibleArticle = {
  page: number;
  title: string;
  url: string;
  content: string;
};

export function BibleOverviewDetailPage({ articleId }: { articleId: string }) {
  const article = (bibleOverviewData.articles as BibleArticle[]).find(
    (item, index) => String(index) === articleId,
  );

  if (!article) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm font-medium text-slate-900">Không tìm thấy bài</p>
      </div>
    );
  }

  const articleNumber = article.title.match(/BÀI\s+(\d+)/i)?.[1];
  const body = article.content
    .replace(/^Thánh Kinh Lược Khảo\s*/i, "")
    .replace(/^Bài\s+\d+:.*\n+/i, "")
    .replace(/^BÀI\s+\d+:.*\n+/i, "")
    .replace(
      new RegExp(
        `^${article.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\s*`,
        "i",
      ),
      "",
    )
    .replace(/^Nguồn:\s*.*$/gm, "")
    .trim();

  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <Link
        to="/bible-overview"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Tất cả bài
      </Link>

      <header className="space-y-3">
        <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
          Thánh Kinh Lược Khảo
          {articleNumber ? ` · Bài ${articleNumber}` : ""}
        </span>
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-slate-900">
          {article.title.replace(/^BÀI\s+\d+:\s*/i, "")}
        </h1>
      </header>

      <div className="whitespace-pre-line text-base leading-8 text-slate-700">
        {body}
      </div>

      <div className="border-t border-slate-200 pt-4 text-sm text-slate-500">
        Nguồn:{" "}
        <a
          href={article.url}
          target="_blank"
          rel="noreferrer"
          className="break-all font-medium text-indigo-600 hover:text-indigo-700"
        >
          {article.url}
        </a>
      </div>
    </article>
  );
}
