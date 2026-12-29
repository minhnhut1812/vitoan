import { useEffect, useState } from "react";
import { Sparkles, Check, Calendar, Palette } from "lucide-react";
import { siteThemeService } from "../../../api/services";
import { useToast } from "../../../context/ToastContext.jsx";
import { AdminPage, Card, inputClass } from "../components/adminUi.jsx";
import Spinner from "../../../components/ui/Spinner.jsx";
import Button from "../../../components/ui/Button.jsx";
import { SEASON_VISUALS } from "../../../components/layout/SeasonalBackdrop.jsx";
import { cn } from "../../../lib/utils";

const QUICK_GREETINGS = [
  { label: "Noel", text: "🎄 Giáng sinh an lành! Học Toán & Tiếng Việt thật vui cùng ViToan!" },
  { label: "Tết", text: "🌸 Chúc mừng năm mới! Chúc các bé chăm ngoan, học giỏi rạng ngời!" },
  { label: "Trung thu", text: "🏮 Trung thu vui vẻ! Đón trăng rằm cùng chú Cú ViToan nhé!" },
  { label: "20/11", text: "🍁 Chào mừng Ngày Nhà giáo Việt Nam 20/11!" },
];

export default function AdminThemePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalog, setCatalog] = useState([]);
  const [autoTheme, setAutoTheme] = useState("default");
  const [form, setForm] = useState({
    mode: "auto",
    theme: "default",
    intensity: "medium",
    effectsEnabled: true,
    bannerText: "",
  });

  useEffect(() => {
    siteThemeService
      .adminGet()
      .then((res) => {
        const d = res.data || {};
        setCatalog(d.catalog || []);
        setAutoTheme(d.autoTheme || "default");
        setForm({
          mode: d.mode || "auto",
          theme: d.theme || "default",
          intensity: d.intensity || "medium",
          effectsEnabled: d.effectsEnabled !== false,
          bannerText: d.bannerText || "",
        });
      })
      .catch((err) => toast.error(err.apiMessage || "Không tải được cấu hình giao diện"))
      .finally(() => setLoading(false));
  }, [toast]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await siteThemeService.adminUpdate(form);
      setAutoTheme(res.data?.autoTheme || autoTheme);
      toast.success("Đã cập nhật giao diện mùa & lễ hội cho toàn trang học sinh!");
    } catch (err) {
      toast.error(err.apiMessage || "Không lưu được cấu hình");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AdminPage title="Giao diện mùa & lễ hội" subtitle="Cập nhật nền trang web và hiệu ứng Noel, Tết, Trung thu, Xuân/Hạ/Thu">
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      </AdminPage>
    );
  }

  const effectiveKey = form.mode === "manual" ? form.theme : autoTheme;
  const activeVisual = SEASON_VISUALS[effectiveKey] || SEASON_VISUALS.default;

  return (
    <AdminPage
      title="Giao diện mùa & lễ hội"
      subtitle="Tuỳ chỉnh nền và hiệu ứng rơi/bay (Noel, Tết, Trung thu, các mùa) cho toàn bộ trang học sinh"
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* Xem trước chủ đề đang áp dụng */}
        <Card className="overflow-hidden p-0">
          <div
            className="relative flex flex-wrap items-center justify-between gap-4 p-6"
            style={{ background: activeVisual.bg }}
          >
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-slate-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Đang áp dụng: {activeVisual.label}
              </span>
              <h2 className="mt-2 font-display text-2xl font-black text-slate-800">
                {form.mode === "auto" ? "Chế độ tự động theo lịch lễ & mùa" : "Chế độ chọn thủ công"}
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Hiệu ứng: {form.effectsEnabled ? `Bật (${form.intensity})` : "Đang tắt"} · Biểu tượng:{" "}
                {activeVisual.cornerEmoji.join(" ")}
              </p>
              {form.bannerText && (
                <p className="mt-2 inline-block rounded-full bg-white/90 px-3.5 py-1 text-xs font-extrabold text-slate-700 shadow-sm">
                  {form.bannerText}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 text-4xl drop-shadow">
              {activeVisual.cornerEmoji.map((e, i) => (
                <span key={i}>{e}</span>
              ))}
            </div>
          </div>
        </Card>

        {/* Chế độ Tự động / Thủ công */}
        <Card>
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-800">
            <Calendar className="h-5 w-5 text-primary" /> Chế độ kích hoạt
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                key: "auto",
                title: "Tự động theo lịch mùa / lễ hội",
                desc: `Hệ thống tự đổi nền theo ngày hiện tại (hôm nay tự chọn: ${SEASON_VISUALS[autoTheme]?.label || autoTheme}).`,
              },
              {
                key: "manual",
                title: "Chọn chủ đề thủ công",
                desc: "Chủ động bật Noel, Tết, Trung thu hoặc bất kỳ mùa nào bạn muốn ngay lập tức.",
              },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setForm((f) => ({ ...f, mode: m.key }))}
                className={cn(
                  "rounded-2xl p-4 text-left ring-2 transition",
                  form.mode === m.key ? "bg-primary/5 ring-primary" : "bg-slate-50 ring-transparent hover:bg-slate-100"
                )}
              >
                <p className="font-display text-base font-black text-slate-800">{m.title}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">{m.desc}</p>
              </button>
            ))}
          </div>
        </Card>

        {/* Chọn chủ đề */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-800">
              <Palette className="h-5 w-5 text-violet-600" /> Danh sách chủ đề mùa &amp; lễ hội
            </h3>
            {form.mode === "auto" && (
              <span className="text-xs font-bold text-slate-400">
                Chọn bất kỳ thẻ nào bên dưới để chuyển sang chế độ thủ công
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {catalog.map((item) => {
              const vis = SEASON_VISUALS[item.key] || SEASON_VISUALS.default;
              const selected = form.mode === "manual" ? form.theme === item.key : autoTheme === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, mode: "manual", theme: item.key }))}
                  className={cn(
                    "relative overflow-hidden rounded-2xl text-left ring-2 transition hover:-translate-y-0.5",
                    selected ? "ring-primary shadow-md" : "ring-slate-200 hover:ring-slate-300"
                  )}
                >
                  <div className="flex h-20 items-center justify-between px-4" style={{ background: vis.bg }}>
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-extrabold text-slate-700">
                      {item.period}
                    </span>
                    <span className="flex gap-1.5 text-2xl">
                      {vis.cornerEmoji.map((e, idx) => (
                        <span key={idx}>{e}</span>
                      ))}
                    </span>
                  </div>
                  <div className="bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-black text-slate-800">{item.name}</p>
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-500">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Hiệu ứng & Lời chúc */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-extrabold text-slate-700">
              <input
                type="checkbox"
                checked={form.effectsEnabled}
                onChange={(e) => setForm((f) => ({ ...f, effectsEnabled: e.target.checked }))}
                className="h-4 w-4 rounded accent-primary"
              />
              Bật hiệu ứng rơi / bay (tuyết Noel, hoa mai/đào Tết, lá thu, đèn lồng…)
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Mật độ hiệu ứng:</span>
              {[
                { key: "light", label: "Nhẹ" },
                { key: "medium", label: "Vừa" },
                { key: "vivid", label: "Rực rỡ" },
              ].map((lv) => (
                <button
                  key={lv.key}
                  type="button"
                  disabled={!form.effectsEnabled}
                  onClick={() => setForm((f) => ({ ...f, intensity: lv.key }))}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-extrabold transition disabled:opacity-40",
                    form.intensity === lv.key ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {lv.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="theme-banner-text" className="block text-sm font-bold text-slate-700">
              Lời chúc lễ hội hiển thị góc màn hình (tuỳ chọn, để trống để ẩn)
            </label>
            <input
              id="theme-banner-text"
              maxLength={140}
              value={form.bannerText}
              onChange={(e) => setForm((f) => ({ ...f, bannerText: e.target.value }))}
              placeholder="Ví dụ: Giáng sinh an lành cùng ViToan!"
              className={cn(inputClass, "mt-1.5 text-sm")}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_GREETINGS.map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, bannerText: g.text }))}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-primary/10 hover:text-primary"
                >
                  Mẫu {g.label}
                </button>
              ))}
              {form.bannerText && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, bannerText: "" }))}
                  className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                >
                  Xoá lời chúc
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <Button type="submit" disabled={saving}>
              {saving ? "Đang áp dụng..." : "Lưu & Áp dụng ngay"}
            </Button>
          </div>
        </Card>
      </form>
    </AdminPage>
  );
}
