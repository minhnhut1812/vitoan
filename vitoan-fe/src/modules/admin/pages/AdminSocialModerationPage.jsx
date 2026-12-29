import { useCallback, useEffect, useState } from "react";
import { Check, Flag, Lock, MessageSquare, Search, ShieldAlert, Trash2, Unlock, X } from "lucide-react";
import { adminModerationService } from "../../../api/services";
import { useToast } from "../../../context/ToastContext.jsx";
import { useDialog } from "../../../context/DialogContext.jsx";
import { AdminPage, Card, inputClass } from "../components/adminUi.jsx";
import Spinner from "../../../components/ui/Spinner.jsx";
import { assetUrl } from "../../../lib/assetUrl.js";
import { cn } from "../../../lib/utils";

const MAIN_TABS = [
  { key: "posts", label: "Bài đăng" },
  { key: "comments", label: "Bình luận bài đăng" },
  { key: "reports", label: "Báo cáo vi phạm" },
  { key: "users", label: "Vi phạm & Khoá tương tác" },
];

const STATUS_BADGE = {
  pending: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-800" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Không duyệt", cls: "bg-rose-100 text-rose-700" },
  resolved_violation: { label: "Đã xử lý vi phạm", cls: "bg-rose-100 text-rose-700" },
  dismissed: { label: "Đã bỏ qua", cls: "bg-slate-100 text-slate-600" },
};

const TARGET_LABEL = {
  post: "Bài viết",
  comment: "Bình luận",
  message: "Tin nhắn",
  user: "Tài khoản",
};

function fmtDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleString("vi-VN");
}

export default function AdminSocialModerationPage() {
  const toast = useToast();
  const dialog = useDialog();

  const [tab, setTab] = useState("posts");
  const [summary, setSummary] = useState({ pendingPosts: 0, pendingComments: 0, pendingReports: 0, mutedUsers: 0, violators: 0 });
  const [statusFilter, setStatusFilter] = useState("pending");
  const [userFilter, setUserFilter] = useState("violators");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [noteById, setNoteById] = useState({});

  const loadSummary = useCallback(() => {
    adminModerationService
      .summary()
      .then((res) => setSummary(res.data || {}))
      .catch(() => {});
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (tab === "posts") res = await adminModerationService.posts({ status: statusFilter, q: q.trim() || undefined, page });
      else if (tab === "comments") res = await adminModerationService.comments({ status: statusFilter, q: q.trim() || undefined, page });
      else if (tab === "reports") res = await adminModerationService.reports({ status: statusFilter, page });
      else res = await adminModerationService.users({ filter: userFilter, q: q.trim() || undefined, page });
      setData(res.data || { items: [], total: 0, pages: 1 });
    } catch (err) {
      toast.error(err.apiMessage || "Không tải được dữ liệu kiểm duyệt");
    } finally {
      setLoading(false);
    }
  }, [tab, statusFilter, userFilter, q, page, toast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  function switchTab(next) {
    setTab(next);
    setPage(1);
    setStatusFilter("pending");
  }

  async function run(id, fn, fallbackMsg) {
    setBusyId(id);
    try {
      const res = await fn();
      const penalty = res.data?.penalty;
      if (penalty?.autoMuted) {
        toast.info(`Đã xử lý! Học sinh vượt quá 5 lần vi phạm (${penalty.violationCount} lần) → đã tự động khoá tương tác 7 ngày.`);
      } else {
        toast.success(res.message || fallbackMsg || "Đã xử lý");
      }
      await Promise.all([loadList(), loadSummary()]);
    } catch (err) {
      toast.error(err.apiMessage || "Thao tác thất bại");
    } finally {
      setBusyId("");
    }
  }

  async function handleDeletePost(id) {
    const ok = await dialog.confirm({
      message: "Xoá vĩnh viễn bài viết này?",
      confirmText: "Xoá",
      danger: true,
    });
    if (!ok) return;
    await run(id, () => adminModerationService.deletePost(id), "Đã xoá bài viết");
  }

  async function handleMute(u, days) {
    const note = noteById[u._id] || `Tạm khoá tương tác ${days} ngày do vi phạm quy định lớp 1–5`;
    await run(u._id, () => adminModerationService.muteUser(u._id, { days, reason: note }), `Đã khoá tương tác ${days} ngày`);
  }

  return (
    <AdminPage
      title="Kiểm duyệt cộng đồng lớp 1–5"
      subtitle="Tự động lọc nội dung chưa phù hợp lứa tuổi 1–5 (từ điển + AI ngữ cảnh) vào hàng chờ duyệt, xử lý báo cáo và tự khoá tương tác khi vi phạm quá 5 lần"
      actions={
        <button
          type="button"
          disabled={busyId === "scan"}
          onClick={() => run("scan", () => adminModerationService.scanExisting(), "Đã quét xong nội dung hiện có")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50"
        >
          <ShieldAlert className="h-4 w-4" /> {busyId === "scan" ? "Đang quét..." : "Quét lại bài đang hiển thị"}
        </button>
      }
    >
      {/* Thống kê tổng quan */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Bài đăng chờ duyệt</p>
          <p className="mt-1 font-display text-3xl font-black text-amber-600">{summary.pendingPosts || 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Bình luận chờ duyệt</p>
          <p className="mt-1 font-display text-3xl font-black text-sky-600">{summary.pendingComments || 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Báo cáo chưa xử lý</p>
          <p className="mt-1 font-display text-3xl font-black text-rose-600">{summary.pendingReports || 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Đang bị khoá tương tác</p>
          <p className="mt-1 font-display text-3xl font-black text-violet-600">{summary.mutedUsers || 0}</p>
          <p className="text-xs font-semibold text-slate-400">{summary.violators || 0} học sinh từng vi phạm</p>
        </Card>
      </div>

      {/* Thanh Tabs + Bộ lọc */}
      <Card className="mb-5 space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {MAIN_TABS.map((t) => {
            const count =
              t.key === "posts"
                ? summary.pendingPosts
                : t.key === "comments"
                ? summary.pendingComments
                : t.key === "reports"
                ? summary.pendingReports
                : summary.mutedUsers;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition",
                  tab === t.key ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {t.label}
                {count > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-black",
                      tab === t.key ? "bg-white/25 text-white" : "bg-rose-500 text-white"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {tab === "users" ? (
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "violators", label: "Có vi phạm / bị khoá" },
                { key: "muted", label: "Đang bị khoá" },
                { key: "all", label: "Tất cả học sinh" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => {
                    setUserFilter(f.key);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-extrabold",
                    userFilter === f.key ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(tab === "reports"
                ? [
                    { key: "pending", label: "Chờ xử lý" },
                    { key: "resolved_violation", label: "Đã xử lý vi phạm" },
                    { key: "dismissed", label: "Đã bỏ qua" },
                    { key: "all", label: "Tất cả" },
                  ]
                : [
                    { key: "pending", label: "Chờ duyệt" },
                    { key: "approved", label: "Đã duyệt" },
                    { key: "rejected", label: "Không duyệt" },
                    { key: "all", label: "Tất cả" },
                  ]
              ).map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s.key);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-extrabold",
                    statusFilter === s.key ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {tab !== "reports" && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm nội dung hoặc học sinh..."
                className={cn(inputClass, "py-2 pl-9 text-sm")}
              />
            </div>
          )}
        </div>
      </Card>

      {/* Danh sách nội dung */}
      {loading ? (
        <div className="flex justify-center py-14">
          <Spinner />
        </div>
      ) : data.items.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="font-display text-lg font-black text-slate-700">Không có mục nào trong danh sách này</p>
          <p className="mt-1 text-sm font-semibold text-slate-400">Mọi nội dung cộng đồng lớp 1–5 đang sạch sẽ và an toàn.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {tab === "posts" &&
            data.items.map((p) => {
              const st = STATUS_BADGE[p.moderationStatus || "approved"] || STATUS_BADGE.approved;
              const vCount = p.author?.socialViolationCount || 0;
              return (
                <Card key={p._id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-black text-slate-800">{p.author?.fullName || "Học sinh"}</span>
                        <span className="text-xs font-semibold text-slate-400">@{p.author?.username}</span>
                        {p.author?.grade?.name && (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-700">
                            {p.author.grade.name}
                          </span>
                        )}
                        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", st.cls)}>{st.label}</span>
                        {vCount > 0 && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-extrabold text-rose-600">
                            Vi phạm: {vCount}/5
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-slate-400">{fmtDate(p.createdAt)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === p._id}
                      onClick={() => handleDeletePost(p._id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xoá
                    </button>
                  </div>

                  {p.content && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-700">{p.content}</p>}

                  {p.images?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {p.images.map((url) => (
                        <img key={url} src={assetUrl(url)} alt="" className="h-24 w-24 rounded-xl object-cover ring-1 ring-slate-200" />
                      ))}
                    </div>
                  )}

                  {p.moderationReasons?.length > 0 && (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                      Hệ thống tự gắn cờ: {p.moderationReasons.join(" · ")}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      value={noteById[p._id] || ""}
                      onChange={(e) => setNoteById((prev) => ({ ...prev, [p._id]: e.target.value }))}
                      placeholder="Ghi chú lý do gửi về học sinh nếu không duyệt..."
                      className={cn(inputClass, "min-w-[220px] flex-1 py-1.5 text-xs")}
                    />
                    {p.moderationStatus !== "approved" && (
                      <button
                        type="button"
                        disabled={busyId === p._id}
                        onClick={() => run(p._id, () => adminModerationService.approvePost(p._id), "Đã duyệt bài viết")}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" /> Duyệt hiển thị
                      </button>
                    )}
                    {p.moderationStatus !== "rejected" && (
                      <button
                        type="button"
                        disabled={busyId === p._id}
                        onClick={() =>
                          run(p._id, () => adminModerationService.rejectPost(p._id, noteById[p._id] || ""), "Đã từ chối bài viết")
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-600 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" /> Không duyệt (+1 vi phạm)
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}

          {tab === "comments" &&
            data.items.map((c) => {
              const st = STATUS_BADGE[c.moderationStatus || "approved"] || STATUS_BADGE.approved;
              const vCount = c.user?.socialViolationCount || 0;
              return (
                <Card key={c._id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-sky-500" />
                      <span className="font-display font-black text-slate-800">{c.user?.fullName || "Học sinh"}</span>
                      <span className="text-xs text-slate-400">@{c.user?.username}</span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", st.cls)}>{st.label}</span>
                      {vCount > 0 && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-extrabold text-rose-600">
                          Vi phạm: {vCount}/5
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-400">{fmtDate(c.createdAt)}</span>
                  </div>

                  <p className="rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-700">{c.text}</p>
                  {c.moderationReasons?.length > 0 && (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                      Hệ thống tự gắn cờ: {c.moderationReasons.join(" · ")}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      value={noteById[c._id] || ""}
                      onChange={(e) => setNoteById((prev) => ({ ...prev, [c._id]: e.target.value }))}
                      placeholder="Ghi chú lý do gửi học sinh nếu không duyệt..."
                      className={cn(inputClass, "min-w-[220px] flex-1 py-1.5 text-xs")}
                    />
                    {c.moderationStatus !== "approved" && (
                      <button
                        type="button"
                        disabled={busyId === c._id}
                        onClick={() => run(c._id, () => adminModerationService.approveComment(c._id), "Đã duyệt bình luận")}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
                      >
                        <Check className="h-4 w-4" /> Duyệt
                      </button>
                    )}
                    {c.moderationStatus !== "rejected" && (
                      <button
                        type="button"
                        disabled={busyId === c._id}
                        onClick={() =>
                          run(c._id, () => adminModerationService.rejectComment(c._id, noteById[c._id] || ""), "Đã từ chối bình luận")
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
                      >
                        <X className="h-4 w-4" /> Không duyệt (+1 vi phạm)
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}

          {tab === "reports" &&
            data.items.map((r) => {
              const st = STATUS_BADGE[r.status] || STATUS_BADGE.pending;
              const vCount = r.targetUser?.socialViolationCount || 0;
              return (
                <Card key={r._id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Flag className="h-4 w-4 text-rose-500" />
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-extrabold text-violet-700">
                        {TARGET_LABEL[r.targetType] || r.targetType}
                      </span>
                      <span className="font-display font-black text-slate-800">{r.reasonLabel}</span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", st.cls)}>{st.label}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">{fmtDate(r.createdAt)}</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-slate-600 sm:grid-cols-2">
                    <p>
                      Người báo cáo: <b className="text-slate-800">{r.reporter?.fullName}</b> (@{r.reporter?.username})
                    </p>
                    <p>
                      Tài khoản bị báo cáo: <b className="text-slate-800">{r.targetUser?.fullName}</b> (@{r.targetUser?.username}) ·{" "}
                      <span className="text-rose-600">Vi phạm {vCount}/5</span>
                    </p>
                  </div>

                  {r.targetSnapshot?.text && (
                    <p className="rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-700">
                      Nội dung: “{r.targetSnapshot.text}”
                    </p>
                  )}
                  {r.detail && <p className="text-xs font-semibold text-slate-500">Chi tiết người báo cáo: {r.detail}</p>}

                  {r.status === "pending" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <input
                        value={noteById[r._id] || ""}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [r._id]: e.target.value }))}
                        placeholder="Ghi chú xử lý..."
                        className={cn(inputClass, "min-w-[200px] flex-1 py-1.5 text-xs")}
                      />
                      <button
                        type="button"
                        disabled={busyId === r._id}
                        onClick={() =>
                          run(
                            r._id,
                            () => adminModerationService.resolveReport(r._id, { action: "violation", note: noteById[r._id] || "" }),
                            "Đã xác nhận vi phạm & ẩn nội dung"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
                      >
                        <ShieldAlert className="h-4 w-4" /> Xác nhận vi phạm (+1)
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r._id}
                        onClick={() =>
                          run(
                            r._id,
                            () => adminModerationService.resolveReport(r._id, { action: "dismiss", note: noteById[r._id] || "" }),
                            "Đã bỏ qua báo cáo"
                          )
                        }
                        className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-200"
                      >
                        Bỏ qua
                      </button>
                    </div>
                  )}
                </Card>
              );
            })}

          {tab === "users" &&
            data.items.map((u) => {
              const isMuted = u.socialMutedUntil && new Date(u.socialMutedUntil) > new Date();
              return (
                <Card key={u._id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-black text-slate-800">{u.fullName}</span>
                        <span className="text-xs font-semibold text-slate-400">@{u.username}</span>
                        {u.grade?.name && (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-700">
                            {u.grade.name}
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                            (u.socialViolationCount || 0) > 5 ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-800"
                          )}
                        >
                          Vi phạm: {u.socialViolationCount || 0}/5
                        </span>
                        {isMuted && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
                            <Lock className="h-3 w-3" /> Khoá đến {fmtDate(u.socialMutedUntil)}
                          </span>
                        )}
                      </div>
                      {u.socialMuteReason && <p className="mt-1 text-xs font-semibold text-rose-600">Lý do khoá: {u.socialMuteReason}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isMuted ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === u._id}
                            onClick={() => run(u._id, () => adminModerationService.unmuteUser(u._id, { resetViolations: false }), "Đã mở khoá")}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                          >
                            <Unlock className="h-3.5 w-3.5" /> Mở khoá
                          </button>
                          <button
                            type="button"
                            disabled={busyId === u._id}
                            onClick={() =>
                              run(u._id, () => adminModerationService.unmuteUser(u._id, { resetViolations: true }), "Đã mở khoá & đặt lại 0 vi phạm")
                            }
                            className="rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
                          >
                            Mở khoá &amp; Reset 0
                          </button>
                        </>
                      ) : (
                        <>
                          {[1, 3, 7].map((d) => (
                            <button
                              key={d}
                              type="button"
                              disabled={busyId === u._id}
                              onClick={() => handleMute(u, d)}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-600 hover:bg-rose-100"
                            >
                              <Lock className="h-3 w-3" /> Khoá {d} ngày
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}

          {/* Phân trang */}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-200 disabled:opacity-40"
              >
                Trang trước
              </button>
              <span className="text-xs font-bold text-slate-500">
                Trang {page} / {data.pages}
              </span>
              <button
                type="button"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-200 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </AdminPage>
  );
}
