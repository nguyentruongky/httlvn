import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getToken, getUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  churchFields,
  pastorFields,
  formatChange,
  type Changes,
} from "@/shared/edit-requests";

type Request = {
  id: number;
  targetId: number;
  targetType: "church" | "pastor";
  targetName: string;
  requesterName: string;
  requesterEmail: string;
  reason: string;
  changes: Changes;
  previousValues: Changes;
  status: string;
  notificationSentAt: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: number | null;
};
type RequestPage = { requests: Request[]; hasMore: boolean };
async function requestApi(path = "", body?: unknown) {
  const response = await fetch(`/api/edit-requests${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${getToken() ?? ""}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      typeof result.error === "string"
        ? result.error
        : "Không thể xử lý yêu cầu.",
    );
  return result;
}
export function EditRequestsPage() {
  const client = useQueryClient();
  const user = getUser();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [filter, setFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const query = useQuery<RequestPage>({
    queryKey: ["edit-requests", user?.id, filter, page],
    queryFn: () => requestApi(`?status=${filter}&page=${page}`),
    enabled: user?.role === "admin",
    retry: false,
  });
  async function act(id: number, action: string, body: unknown) {
    setBusy(id);
    setError("");
    setMessage("");
    try {
      const result = await requestApi(`/${id}/${action}`, body);
      // Update the visible queue immediately from the committed server response.
      if (result.request) {
        client.setQueryData<RequestPage>(
          ["edit-requests", user?.id, filter, page],
          (previous) =>
            previous
              ? {
                  ...previous,
                  requests: previous.requests.filter((item) => item.id !== id),
                }
              : previous,
        );
        setMessage(
          result.request.status === "approved"
            ? `Đã phê duyệt yêu cầu #${id} và cập nhật dữ liệu.`
            : `Đã từ chối yêu cầu #${id}.`,
        );
      } else setMessage(`Đã gửi thông báo cho yêu cầu #${id}.`);
      await client.invalidateQueries();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể xử lý yêu cầu.");
    } finally {
      setBusy(null);
    }
  }
  if (user?.role !== "admin")
    return (
      <div className="p-6">
        <p>Chỉ quản trị viên được duyệt yêu cầu chỉnh sửa.</p>
        <a href="/login" className="underline">
          Đăng nhập quản trị
        </a>
      </div>
    );
  return (
    <div className="max-w-4xl mx-auto min-w-0 space-y-4 p-4">
      <h1 className="text-lg font-bold">Duyệt yêu cầu chỉnh sửa</h1>
      <p className="text-sm text-slate-500">
        Phê duyệt sẽ cập nhật dữ liệu chính thức. Từ chối giữ nguyên dữ liệu.
      </p>
      <select
        aria-label="Trạng thái"
        disabled={busy !== null}
        className="rounded border p-2"
        value={filter}
        onChange={(e) => {
          setFilter(e.target.value);
          setPage(1);
          setError("");
          setMessage("");
        }}
      >
        <option value="pending">Chờ duyệt</option>
        <option value="approved">Đã duyệt</option>
        <option value="rejected">Đã từ chối</option>
      </select>
      {message && (
        <p
          role="status"
          className="rounded border border-green-200 bg-green-50 p-3 text-green-800"
        >
          {message}
        </p>
      )}
      {(error || query.error) && (
        <p role="alert" className="text-red-600">
          {error || query.error?.message}{" "}
          <Button variant="outline" onClick={() => query.refetch()}>
            Tải lại
          </Button>{" "}
          <a href="/login" className="underline">
            Đăng nhập quản trị
          </a>
        </p>
      )}
      {query.isPending && <p>Đang tải…</p>}
      {query.data?.requests.length === 0 && (
        <p>Không có yêu cầu trong trang này.</p>
      )}
      {query.data?.requests.map((r) => (
        <article
          key={r.id}
          className="min-w-0 rounded-xl border bg-white p-4 space-y-3"
        >
          <h2 className="font-semibold">
            #{r.id} · {r.targetName}
          </h2>
          <p className="text-xs text-slate-500">
            {r.targetType === "church" ? "Hội Thánh" : "Giáo phẩm"} #
            {r.targetId}
          </p>
          <p className="text-sm break-words">
            {r.requesterName || "Khách truy cập"}
            {r.requesterEmail ? ` · ${r.requesterEmail}` : ""} ·{" "}
            {new Date(r.createdAt).toLocaleString("vi-VN")}
          </p>
          {r.reason && (
            <p className="text-sm whitespace-pre-wrap break-words">
              {r.reason}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr>
                  <th className="p-2">Thông tin</th>
                  <th className="p-2">Trước</th>
                  <th className="p-2">Đề nghị</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(r.changes).map(([key, value]) => (
                  <tr key={key} className="border-t align-top">
                    <td className="p-2">
                      {key === "pastorHistories"
                        ? "Cập nhật quá trình hầu việc Chúa"
                        : key === "pastorHistoryRemovals"
                          ? "Xóa quá trình hầu việc Chúa"
                        : key === "pastorUpdates"
                          ? "Cập nhật giáo phẩm"
                          : key === "pastorRemovals"
                            ? "Gỡ giáo phẩm khỏi Hội Thánh"
                            : key === "ministryContact"
                              ? "Người phụ trách mục vụ"
                              : ((r.targetType === "church"
                                  ? (churchFields as Record<string, string>)
                                  : (pastorFields as Record<string, string>))[
                                  key
                                ] ?? key)}
                    </td>
                    <td className="p-2 whitespace-pre-wrap break-words">
                      {formatChange(r.previousValues[key])}
                    </td>
                    <td className="p-2 whitespace-pre-wrap break-words">
                      {key === "pastorHistoryRemovals" && Array.isArray(value)
                        ? value
                            .map((id) => {
                              const previous = r.previousValues[key];
                              const history = Array.isArray(previous)
                                ? previous.find(
                                    (item) =>
                                      typeof item === "object" &&
                                      item !== null &&
                                      !Array.isArray(item) &&
                                      item.id === id,
                                  )
                                : null;
                              return history && typeof history === "object" && !Array.isArray(history)
                                ? `${history.workplace} (${history.startYear ?? "?"}–${history.endYear ?? "nay"})`
                                : `#${id}`;
                            })
                            .join("\n")
                        : formatChange(value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {r.reviewedAt && (
            <p className="text-xs text-slate-500">
              {r.status === "approved" ? "Đã phê duyệt" : "Đã từ chối"} ·{" "}
              {new Date(r.reviewedAt).toLocaleString("vi-VN")} · Quản trị viên #
              {r.reviewedBy}
            </p>
          )}
          {!r.notificationSentAt && (
            <div className="text-sm text-amber-700">
              Chưa gửi được email.{" "}
              <Button
                disabled={busy !== null}
                variant="outline"
                onClick={() => act(r.id, "notify", {})}
              >
                Gửi lại thông báo
              </Button>
            </div>
          )}
          {r.status === "pending" && (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy !== null}
                onClick={() => act(r.id, "review", { decision: "approved" })}
              >
                {busy === r.id ? "Đang xử lý…" : "Phê duyệt"}
              </Button>
              <Button
                disabled={busy !== null}
                variant="outline"
                onClick={() => act(r.id, "review", { decision: "rejected" })}
              >
                Từ chối
              </Button>
            </div>
          )}
        </article>
      ))}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          disabled={page === 1 || busy !== null || query.isFetching}
          onClick={() => setPage((value) => value - 1)}
        >
          Trang trước
        </Button>
        <span className="text-sm">Trang {page}</span>
        <Button
          variant="outline"
          disabled={!query.data?.hasMore || busy !== null || query.isFetching}
          onClick={() => setPage((value) => value + 1)}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
}
