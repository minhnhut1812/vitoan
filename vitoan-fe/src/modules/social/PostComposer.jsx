import { useRef, useState } from "react";
import { Award, Camera, Globe, Lock, Sparkles, Users, X } from "../../components/ui/icons.jsx";
import { postService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import Button from "../../components/ui/Button.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { assetUrl } from "../../lib/assetUrl.js";
import { cn } from "../../lib/utils";
import ShareAttachmentCard, { defaultShareCaption } from "./ShareAttachmentCard.jsx";

const MAX_IMAGES = 4;

const PICKER_TABS = [
  { key: "practice", label: "Luyện tập" },
  { key: "tests", label: "Kiểm tra" },
  { key: "arena", label: "Đấu trường" },
  { key: "rewards", label: "Quà tặng" },
  { key: "badges", label: "Huy hiệu" },
];

const VISIBILITY_OPTIONS = [
  { key: "public", label: "Cộng đồng lớp 1–5", Icon: Globe },
  { key: "friends", label: "Chỉ bạn bè", Icon: Users },
  { key: "private", label: "Chỉ mình em", Icon: Lock },
];

function compressPostImage(file, maxSize = 1280, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(new File([blob], "post.jpg", { type: "image/jpeg" })) : reject(new Error("Không xử lý được ảnh"))),
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Không đọc được ảnh"));
    };
    img.src = objectUrl;
  });
}

export default function PostComposer({
  onCreated,
  placeholder = "Hôm nay em học được gì vui? Khoe thành tích với các bạn lớp 1–5 nhé!",
  compact = false,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);

  const [expanded, setExpanded] = useState(!compact);
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [images, setImages] = useState([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Bộ chọn thành tích đính kèm
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState("practice");
  const [shareable, setShareable] = useState(null);
  const [loadingShareable, setLoadingShareable] = useState(false);

  async function togglePicker() {
    const next = !pickerOpen;
    setPickerOpen(next);
    if (next && !shareable) {
      setLoadingShareable(true);
      try {
        const res = await postService.shareable();
        setShareable(res.data || { practice: [], tests: [], arena: [], rewards: [], badges: [] });
      } catch (err) {
        toast.error(err.apiMessage || "Không tải được danh sách thành tích");
      } finally {
        setLoadingShareable(false);
      }
    }
  }

  async function handleFileSelect(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const slots = MAX_IMAGES - images.length;
    if (slots <= 0) {
      toast.error(`Mỗi bài viết tối đa ${MAX_IMAGES} ảnh`);
      return;
    }
    setUploadingImg(true);
    try {
      const uploaded = [];
      let needsApprovalNotice = false;
      for (const f of files.slice(0, slots)) {
        if (!f.type.startsWith("image/")) continue;
        const resized = await compressPostImage(f);
        const res = await postService.uploadImage(resized);
        if (res.data?.url) {
          uploaded.push(res.data.url);
          if (res.data.requiresApproval) needsApprovalNotice = true;
        }
      }
      if (uploaded.length) {
        setImages((prev) => [...prev, ...uploaded]);
        if (needsApprovalNotice) {
          toast.info("Ảnh đã tải lên — bài đăng có ảnh sẽ chờ thầy/cô duyệt trước khi hiển thị công khai.");
        }
      }
    } catch (err) {
      toast.error(err.apiMessage || err.message || "Ảnh không hợp lệ hoặc tải lên thất bại");
    } finally {
      setUploadingImg(false);
    }
  }

  function pickAchievement(item) {
    setAttachment(item);
    if (!content.trim()) {
      setContent(defaultShareCaption(item));
    }
    setPickerOpen(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!content.trim() && images.length === 0 && !attachment) {
      toast.error("Em hãy viết nội dung, thêm ảnh hoặc chọn thành tích để khoe nhé!");
      return;
    }
    setSubmitting(true);
    try {
      const res = await postService.create({
        content,
        images,
        visibility,
        attachment: attachment ? { kind: attachment.kind, refId: attachment.refId } : null,
      });
      setContent("");
      setImages([]);
      setAttachment(null);
      setPickerOpen(false);
      if (compact) setExpanded(false);
      if (res.data?.pendingApproval) {
        toast.info("Bài viết có yếu tố cần kiểm tra cho lớp 1–5 nên đang Chờ thầy/cô duyệt!");
      } else {
        toast.success("Đã đăng bài lên Bảng tin!");
      }
      onCreated?.(res.data);
    } catch (err) {
      toast.error(err.apiMessage || "Không đăng bài được");
    } finally {
      setSubmitting(false);
    }
  }

  const currentItems = shareable?.[pickerTab] || [];

  // Chế độ thu gọn 1 dòng ở đầu Bảng tin: ưu tiên hiện ngay bài đăng phía dưới.
  if (compact && !expanded) {
    return (
      <div className="flex flex-wrap items-center gap-2.5 rounded-3xl bg-white px-4 py-3 shadow-elevation-1">
        <UserAvatar user={user} size="h-10 w-10" decoSize="text-xs" showVip={false} />
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="min-w-0 flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-left text-sm font-semibold text-slate-500 transition hover:bg-slate-200/70"
        >
          {placeholder}
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              togglePicker();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-700 transition hover:bg-amber-100"
          >
            <Award className="h-4 w-4" /> <span className="hidden sm:inline">Khoe thành tích</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              setTimeout(() => fileRef.current?.click(), 50);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-700 transition hover:bg-sky-100"
          >
            <Camera className="h-4 w-4" /> <span className="hidden sm:inline">Ảnh</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl bg-white p-4 shadow-elevation-1 sm:p-5">
      <div className="flex items-start gap-3">
        <UserAvatar user={user} size="h-11 w-11" decoSize="text-xs" />
        <div className="min-w-0 flex-1">
          <textarea
            rows={2}
            maxLength={1000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Thẻ thành tích đang chọn */}
      {attachment && (
        <div className="relative mt-3">
          <ShareAttachmentCard attachment={attachment} compact />
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label="Bỏ thẻ thành tích"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow hover:bg-rose-50 hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Ảnh đã tải lên */}
      {images.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {images.map((url, idx) => (
            <div key={url} className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
              <img src={assetUrl(url)} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Xoá ảnh"
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Bộ chọn thành tích mở rộng */}
      {pickerOpen && (
        <div className="mt-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {PICKER_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setPickerTab(t.key)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-extrabold transition",
                    pickerTab === t.key ? "bg-primary text-white" : "bg-white text-slate-600 hover:text-primary"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
            {loadingShareable ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : currentItems.length === 0 ? (
              <p className="py-5 text-center text-xs font-semibold text-slate-400">
                Em chưa có thành tích nào ở mục này. Hãy học bài, đấu Đấu trường hoặc đổi quà nhé!
              </p>
            ) : (
              currentItems.map((item) => (
                <button
                  key={`${item.kind}-${item.refId}`}
                  type="button"
                  onClick={() => pickAchievement(item)}
                  className="block w-full text-left transition hover:scale-[0.995]"
                >
                  <ShareAttachmentCard attachment={item} compact />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Thanh công cụ dưới cùng */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={togglePicker}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition",
              pickerOpen || attachment
                ? "bg-amber-100 text-amber-800"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            )}
          >
            <Award className="h-4 w-4" /> Khoe thành tích
          </button>

          <button
            type="button"
            disabled={uploadingImg || images.length >= MAX_IMAGES}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-700 transition hover:bg-sky-100 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" /> {uploadingImg ? "Đang tải..." : `Thêm ảnh (${images.length}/${MAX_IMAGES})`}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />

          <select
            aria-label="Quyền xem bài viết"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            className="rounded-full border-0 bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {VISIBILITY_OPTIONS.map((v) => (
              <option key={v.key} value={v.key}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {compact && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-full px-3 py-1.5 text-xs font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              Thu gọn
            </button>
          )}
          <Button type="submit" disabled={submitting || uploadingImg} className="px-5 py-2 text-sm">
            <Sparkles className="h-4 w-4" /> {submitting ? "Đang đăng..." : "Đăng bài"}
          </Button>
        </div>
      </div>
    </form>
  );
}
