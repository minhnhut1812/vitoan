import { useEffect, useMemo, useState } from "react";
import { adminFarmService } from "../../../api/services";
import { useToast } from "../../../context/ToastContext.jsx";
import Spinner from "../../../components/ui/Spinner.jsx";
import LoadError from "../../../components/ui/LoadError.jsx";
import { AdminPage, Card, Field, inputClass } from "../components/adminUi.jsx";
import { Save, Sprout } from "lucide-react";

const CATEGORY_LABELS = {
  all: "Tất cả",
  seed: "Hạt giống",
  pot: "Chậu hoa",
  fertilizer: "Phân dưỡng",
  pesticide: "Thuốc trừ sâu",
  pet_egg: "Trứng Pet",
  pet_food: "Đồ ăn Pet",
  pet_bed: "Giường Pet",
  pet_toy: "Đồ chơi Pet",
  crop: "Nông sản",
};

export default function AdminFarmPage() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [config, setConfig] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingCode, setSavingCode] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [ovRes, catRes] = await Promise.all([
        adminFarmService.overview(),
        adminFarmService.catalog(),
      ]);
      setOverview(ovRes.data);
      setConfig(ovRes.data?.config || {});
      setCatalog(catRes.data || []);
      setError("");
    } catch (err) {
      setError(err.apiMessage || "Không tải được dữ liệu quản trị Nông trại");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredCatalog = useMemo(() => {
    if (categoryFilter === "all") return catalog;
    return catalog.filter((it) => it.category === categoryFilter);
  }, [catalog, categoryFilter]);

  function getRow(item) {
    return drafts[item.code] || item;
  }

  function updateRow(code, patch) {
    const base = drafts[code] || catalog.find((c) => c.code === code) || {};
    setDrafts((prev) => ({ ...prev, [code]: { ...base, ...patch } }));
  }

  function updateRowEffect(code, effectKey, val) {
    const base = drafts[code] || catalog.find((c) => c.code === code) || {};
    setDrafts((prev) => ({
      ...prev,
      [code]: {
        ...base,
        effects: { ...(base.effects || {}), [effectKey]: Number(val) || 0 },
      },
    }));
  }

  async function handleSaveConfig(e) {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await adminFarmService.updateConfig(config);
      setConfig(res.data);
      toast.success(res.message || "Đã lưu cấu hình Nông trại");
    } catch (err) {
      toast.error(err.apiMessage || "Không lưu được cấu hình");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleSaveItem(item) {
    const row = getRow(item);
    setSavingCode(item.code);
    try {
      const res = await adminFarmService.updateCatalogItem(item.code, {
        pricePoints: Number(row.pricePoints) || 0,
        sellGold: Number(row.sellGold) || 0,
        unlockLevel: Number(row.unlockLevel) || 1,
        isActive: Boolean(row.isActive),
        effects: row.effects || {},
      });
      setCatalog((prev) => prev.map((c) => (c.code === item.code ? res.data : c)));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[item.code];
        return next;
      });
      toast.success(res.message || `Đã cập nhật ${item.name}`);
    } catch (err) {
      toast.error(err.apiMessage || "Không cập nhật được vật phẩm");
    } finally {
      setSavingCode("");
    }
  }

  if (loading) {
    return (
      <AdminPage title="Quản trị Nông trại Học tập" icon={Sprout}>
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      </AdminPage>
    );
  }

  if (error) {
    return (
      <AdminPage title="Quản trị Nông trại Học tập" icon={Sprout}>
        <LoadError message={error} onRetry={loadAll} />
      </AdminPage>
    );
  }

  const s = overview?.summary || {};

  return (
    <AdminPage
      title="Quản trị Nông trại Học tập"
      subtitle="Theo dõi mức độ quay lại học tập, cân bằng tỷ giá Xu vàng và giá Điểm thưởng các vật phẩm"
      icon={Sprout}
    >
      <div className="space-y-6">
        {/* 1. Thống kê tổng quan & tỉ lệ quay lại học */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[
            { label: "Học sinh chơi vườn", val: s.totalFarmers ?? 0, tone: "text-emerald-600" },
            { label: "Học lại trong 7 ngày", val: `${s.activeLearners7d ?? 0} (${s.retentionPct7d ?? 0}%)`, tone: "text-sky-600" },
            { label: "TB chuỗi 30 ngày", val: `${s.avgJourneyDays ?? 0} ngày`, tone: "text-violet-600" },
            { label: "Tổng thú cưng", val: s.totalPets ?? 0, tone: "text-amber-600" },
            { label: "Vụ thu hoạch", val: s.totalHarvests ?? 0, tone: "text-lime-600" },
            { label: "Đơn đã giao", val: s.completedOrders ?? 0, tone: "text-orange-600" },
          ].map((k) => (
            <Card key={k.label} className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{k.label}</p>
              <p className={`mt-1.5 font-display text-2xl font-black ${k.tone}`}>{k.val}</p>
            </Card>
          ))}
        </div>

        {/* 2. Cấu hình cân bằng kinh tế */}
        {config && (
          <Card>
            <h2 className="font-display text-lg font-extrabold text-slate-800">
              Cân bằng Kinh tế & Hạn mức chống cày game bỏ học
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Điều chỉnh tỷ giá quy đổi Xu vàng → Điểm thưởng học tập và thưởng thăm vườn bạn bè theo thời gian thực.
            </p>
            <form onSubmit={handleSaveConfig} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Tỷ giá (Xu vàng = 1 Điểm học)">
                <input
                  type="number"
                  min={1}
                  max={100}
                  className={inputClass}
                  value={config.goldPerPoint ?? 10}
                  onChange={(e) => setConfig((c) => ({ ...c, goldPerPoint: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Hạn mức đổi gốc / ngày (điểm)">
                <input
                  type="number"
                  min={0}
                  max={50}
                  className={inputClass}
                  value={config.baseDailyConvertLimit ?? 5}
                  onChange={(e) => setConfig((c) => ({ ...c, baseDailyConvertLimit: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Mở thêm / mỗi bài học (+điểm)">
                <input
                  type="number"
                  min={0}
                  max={50}
                  className={inputClass}
                  value={config.bonusLimitPerStudy ?? 5}
                  onChange={(e) => setConfig((c) => ({ ...c, bonusLimitPerStudy: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Trần đổi tối đa / ngày (điểm)">
                <input
                  type="number"
                  min={1}
                  max={200}
                  className={inputClass}
                  value={config.maxDailyConvertLimit ?? 25}
                  onChange={(e) => setConfig((c) => ({ ...c, maxDailyConvertLimit: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Thăm vườn bạn tối đa / ngày">
                <input
                  type="number"
                  min={1}
                  max={30}
                  className={inputClass}
                  value={config.friendHelpDailyLimit ?? 5}
                  onChange={(e) => setConfig((c) => ({ ...c, friendHelpDailyLimit: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Thưởng giúp bạn (Xu vàng)">
                <input
                  type="number"
                  min={1}
                  max={50}
                  className={inputClass}
                  value={config.friendHelpGoldReward ?? 5}
                  onChange={(e) => setConfig((c) => ({ ...c, friendHelpGoldReward: Number(e.target.value) }))}
                />
              </Field>
              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-display text-sm font-black text-white shadow transition hover:brightness-105 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> {savingConfig ? "Đang lưu..." : "Lưu cấu hình cân bằng"}
                </button>
              </div>
            </form>
          </Card>
        )}

        {/* 3. Bảng quản lý danh mục vật phẩm Nông trại */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-800">
                Danh mục Vật phẩm Nông trại ({filteredCatalog.length})
              </h2>
              <p className="text-sm text-slate-500">Chỉnh giá Điểm thưởng, cấp mở khóa, thời gian lớn và sản lượng trực tiếp.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCategoryFilter(k)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    categoryFilter === k
                      ? "bg-primary text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-extrabold uppercase text-slate-400">
                  <th className="py-2 pr-3">Vật phẩm</th>
                  <th className="py-2 pr-3">Nhóm</th>
                  <th className="py-2 pr-3">Giá (Điểm học)</th>
                  <th className="py-2 pr-3">Giá bán (Xu)</th>
                  <th className="py-2 pr-3">Cấp mở</th>
                  <th className="py-2 pr-3">Thời gian (phút)</th>
                  <th className="py-2 pr-3">Sản lượng</th>
                  <th className="py-2 pr-3">Bật</th>
                  <th className="py-2 text-right">Lưu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCatalog.map((item) => {
                  const row = getRow(item);
                  const isSeed = item.category === "seed";
                  const isEgg = item.category === "pet_egg";
                  const dirty = Boolean(drafts[item.code]);
                  return (
                    <tr key={item.code} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-slate-800">{item.name}</p>
                        <p className="font-mono text-[11px] text-slate-400">{item.code}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-xs font-semibold text-slate-500">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm font-bold"
                          value={row.pricePoints ?? 0}
                          onChange={(e) => updateRow(item.code, { pricePoints: Number(e.target.value) })}
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm font-bold"
                          value={row.sellGold ?? 0}
                          onChange={(e) => updateRow(item.code, { sellGold: Number(e.target.value) })}
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={1}
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-sm font-bold"
                          value={row.unlockLevel ?? 1}
                          onChange={(e) => updateRow(item.code, { unlockLevel: Number(e.target.value) })}
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        {isSeed || isEgg ? (
                          <input
                            type="number"
                            min={1}
                            className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm font-bold"
                            value={isSeed ? row.effects?.growMinutes ?? 3 : row.effects?.hatchMinutes ?? 15}
                            onChange={(e) =>
                              updateRowEffect(item.code, isSeed ? "growMinutes" : "hatchMinutes", e.target.value)
                            }
                          />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {isSeed ? (
                          <input
                            type="number"
                            min={1}
                            className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-sm font-bold"
                            value={row.effects?.yieldQty ?? 2}
                            onChange={(e) => updateRowEffect(item.code, "yieldQty", e.target.value)}
                          />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="checkbox"
                          checked={Boolean(row.isActive)}
                          onChange={(e) => updateRow(item.code, { isActive: e.target.checked })}
                          className="h-4 w-4 accent-emerald-600"
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          disabled={!dirty || savingCode === item.code}
                          onClick={() => handleSaveItem(item)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          {savingCode === item.code ? "..." : "Lưu"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 4. Top nông dân chăm chỉ */}
        {(overview?.topFarmers || []).length > 0 && (
          <Card>
            <h2 className="font-display text-lg font-extrabold text-slate-800">Top Nông dân Chăm chỉ</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-extrabold uppercase text-slate-400">
                    <th className="py-2">#</th>
                    <th className="py-2">Học sinh</th>
                    <th className="py-2">Lớp</th>
                    <th className="py-2">Cấp vườn</th>
                    <th className="py-2">Số chậu</th>
                    <th className="py-2">Thu hoạch</th>
                    <th className="py-2">Đơn hàng</th>
                    <th className="py-2">Xu vàng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.topFarmers.map((f, idx) => (
                    <tr key={f.id}>
                      <td className="py-2 font-black text-slate-500">{idx + 1}</td>
                      <td className="py-2 font-bold text-slate-800">{f.studentName}</td>
                      <td className="py-2 text-slate-500">{f.gradeName || "—"}</td>
                      <td className="py-2 font-black text-emerald-600">Cấp {f.level}</td>
                      <td className="py-2">{f.unlockedSlots}/15</td>
                      <td className="py-2 font-bold">{f.totalHarvests}</td>
                      <td className="py-2 font-bold">{f.totalOrdersCompleted}</td>
                      <td className="py-2 font-black text-amber-600">{f.goldCoins}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminPage>
  );
}
