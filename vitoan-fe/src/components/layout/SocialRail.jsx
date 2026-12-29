import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight, MessageCircle, Sparkles, X } from "../ui/icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import UserAvatar from "../common/UserAvatar.jsx";
import { cn } from "../../lib/utils";

const COLLAPSE_KEY = "vitoan_social_rail_collapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function RailTooltip({ label, sub }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-2xl bg-slate-800/95 px-3 py-1.5 text-left text-xs font-bold text-white opacity-0 shadow-lg transition duration-150 group-hover:opacity-100"
    >
      <span className="block leading-tight">{label}</span>
      {sub && <span className="mt-0.5 block text-[11px] font-semibold text-sky-200">{sub}</span>}
    </span>
  );
}

// Icon cánh cửa gỗ phép thuật dẫn vào Nông trại trên mây
function FarmDoorIcon({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="fdArch" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
        <linearGradient id="fdWood" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="55%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* Vòm lá xanh bao quanh cửa */}
      <path d="M12 54 V28 C12 14 21 7 32 7 C43 7 52 14 52 28 V54 Z" fill="url(#fdArch)" stroke="#14532d" strokeWidth="2.5" />
      {/* Cánh cửa gỗ vòm */}
      <path d="M18 54 V30 C18 19 24 14 32 14 C40 14 46 19 46 30 V54 Z" fill="url(#fdWood)" stroke="#451a03" strokeWidth="2.2" />
      {/* Đường ván gỗ */}
      <line x1="27" y1="16" x2="27" y2="54" stroke="#78350f" strokeWidth="1.5" opacity="0.65" />
      <line x1="37" y1="16" x2="37" y2="54" stroke="#78350f" strokeWidth="1.5" opacity="0.65" />
      {/* Ô kính nhỏ trên cửa tỏa ánh nắng */}
      <circle cx="32" cy="27" r="5.5" fill="#fef08a" stroke="#78350f" strokeWidth="2" />
      <path d="M32 21.5 V32.5 M26.5 27 H37.5" stroke="#b45309" strokeWidth="1.4" />
      {/* Tay nắm cửa vàng */}
      <circle cx="40.5" cy="39" r="3" fill="#fde047" stroke="#92400e" strokeWidth="1.4" />
      {/* Hoa & lá nhỏ trang trí trên vòm */}
      <circle cx="17" cy="18" r="3.5" fill="#facc15" />
      <circle cx="47" cy="18" r="3.5" fill="#fb7185" />
      <circle cx="32" cy="8.5" r="3.2" fill="#fde047" />
      {/* Bậc thềm gỗ */}
      <rect x="10" y="52" width="44" height="5" rx="2.5" fill="#92400e" stroke="#451a03" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * Thanh điều hướng nổi dọc cạnh phải màn hình (dùng chung lớp 1–5):
 * - Bong bóng Cánh cửa vào Nông trại (nổi tách biệt ngay bên trên nhóm Bảng tin)
 * - Nhóm Cộng đồng: 1. Trang cá nhân  2. Cộng đồng & Bạn bè  3. Tin nhắn & Voice
 */
export default function SocialRail() {
  const { user } = useAuth();
  const { friendSummary, onlineCount, chatUnreadCount, connected } = useSocket();
  const { pathname } = useLocation();

  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user || user.role !== "Student") return null;

  const incomingCount = friendSummary?.incomingCount || 0;
  const totalBadge = incomingCount + chatUnreadCount;
  const isMyProfile = pathname === "/trang-ca-nhan" || pathname === "/trang-ca-nhan/me" || pathname === `/trang-ca-nhan/${user.id}`;
  const isCommunity = pathname.startsWith("/cong-dong") || pathname.startsWith("/ban-be");
  const isChat = pathname.startsWith("/tin-nhan");

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // bỏ qua
      }
      return next;
    });
  }

  const iconBtnBase =
    "group relative flex h-12 w-12 items-center justify-center rounded-2xl transition duration-150 active:scale-[0.95]";

  return (
    <>
      {/* ===== Thanh dọc cố định ở mép phải (Desktop / Tablet) ===== */}
      <aside aria-label="Nông trại và Giao lưu lớp 1 đến 5" className="fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        {/* Bong bóng tròn Cánh cửa vào Nông trại — tách biệt phía trên nhóm Bảng tin */}
        <NavLink
          to="/nong-trai"
          aria-label="Mở cánh cửa vào Nông trại"
          className="group relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-emerald-400 via-teal-400 to-sky-500 shadow-[0_14px_30px_-8px_rgba(16,185,129,0.75)] ring-4 ring-white/90 transition duration-200 hover:-translate-y-1 hover:scale-105 active:scale-95"
        >
          <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-full bg-emerald-400/35 blur-md transition group-hover:bg-amber-300/50" />
          <FarmDoorIcon className="relative h-11 w-11 drop-shadow-md transition duration-200 group-hover:scale-110" />
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-950 shadow ring-2 ring-white">
            Nông trại
          </span>
          <RailTooltip label="Cánh cửa Nông trại 3D" sub="Nhấn để vào thế giới vườn cây" />
        </NavLink>

        {/* Nhóm Bảng tin & Giao lưu */}
        {collapsed ? (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Mở thanh giao lưu"
            title="Mở thanh giao lưu"
            className="relative -mr-3 flex flex-col items-center gap-1 rounded-l-2xl border border-r-0 border-white/80 bg-white/90 px-2 py-3 text-primary shadow-[0_12px_30px_-10px_rgba(30,64,175,0.4)] backdrop-blur-xl transition hover:bg-white hover:pr-2.5"
          >
            <ChevronLeft className="h-5 w-5" />
            <Sparkles className="h-5 w-5" />
            {totalBadge > 0 && (
              <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-extrabold text-white">
                {totalBadge > 9 ? "9+" : totalBadge}
              </span>
            )}
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-[1.75rem] border border-white/80 bg-white/85 p-2 shadow-[0_18px_40px_-14px_rgba(30,64,175,0.38)] backdrop-blur-xl backdrop-saturate-150">
            {/* 1. Trang cá nhân của em */}
            <NavLink
              to="/trang-ca-nhan/me"
              aria-label="Trang cá nhân"
              className={cn(
                iconBtnBase,
                isMyProfile ? "bg-primary/15 ring-2 ring-primary" : "hover:bg-primary/10"
              )}
            >
              <div className="relative">
                <UserAvatar user={user} size="h-9 w-9" decoSize="text-[10px]" showVip={false} />
                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white",
                    connected ? "bg-emerald-500" : "bg-slate-300"
                  )}
                />
              </div>
              <RailTooltip label="Trang cá nhân" sub={connected ? "Đang trực tuyến" : "Hồ sơ của em"} />
            </NavLink>

            <span className="h-px w-8 bg-slate-200/80" />

            {/* 2. Cộng đồng & Bạn bè lớp 1–5 (gộp gọn) */}
            <NavLink
              to="/cong-dong"
              aria-label="Cộng đồng và Bạn bè"
              className={cn(
                iconBtnBase,
                isCommunity
                  ? "bg-amber-500 text-white shadow-[0_6px_16px_-6px_rgba(245,158,11,0.85)]"
                  : "bg-amber-50/90 text-amber-600 hover:bg-amber-100"
              )}
            >
              <Sparkles className="h-7 w-7" />
              {incomingCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                  {incomingCount > 9 ? "9+" : incomingCount}
                </span>
              )}
              {onlineCount > 0 && (
                <span
                  title={`${onlineCount} bạn đang online`}
                  className="absolute -bottom-1 -right-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white"
                >
                  {onlineCount > 9 ? "9+" : onlineCount}
                </span>
              )}
              <RailTooltip
                label="Bảng tin & Bạn bè (1–5)"
                sub={
                  incomingCount > 0
                    ? `${incomingCount} lời mời · ${onlineCount} bạn online`
                    : `${friendSummary.friendCount} bạn · ${onlineCount} online`
                }
              />
            </NavLink>

            {/* 3. Tin nhắn & Voice Message */}
            <NavLink
              to="/tin-nhan"
              aria-label="Tin nhắn"
              className={cn(
                iconBtnBase,
                isChat
                  ? "bg-violet-600 text-white shadow-[0_6px_16px_-6px_rgba(124,58,237,0.85)]"
                  : "bg-violet-50/90 text-violet-600 hover:bg-violet-100"
              )}
            >
              <MessageCircle className="h-7 w-7" />
              {chatUnreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                  {chatUnreadCount > 9 ? "9+" : chatUnreadCount}
                </span>
              )}
              <RailTooltip
                label="Tin nhắn & Voice"
                sub={chatUnreadCount > 0 ? `${chatUnreadCount} tin nhắn chưa đọc` : "Chat, sticker & mời đấu"}
              />
            </NavLink>

            <span className="h-px w-8 bg-slate-200/80" />

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Thu gọn thanh giao lưu"
              title="Thu gọn"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {/* ===== Nút nổi góc phải dưới cho điện thoại ===== */}
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2.5 md:hidden">
        {mobileOpen && (
          <div className="flex flex-col gap-1.5 rounded-3xl border border-white/80 bg-white/95 p-2 shadow-[0_18px_40px_-14px_rgba(30,64,175,0.45)] backdrop-blur-xl">
            <NavLink
              to="/trang-ca-nhan/me"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-bold transition",
                isMyProfile ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"
              )}
            >
              <UserAvatar user={user} size="h-7 w-7" decoSize="text-[9px]" showVip={false} />
              Trang cá nhân
            </NavLink>
            <NavLink
              to="/cong-dong"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl px-3 py-2 text-sm font-bold transition",
                isCommunity ? "bg-amber-100 text-amber-800" : "text-slate-700 hover:bg-slate-50"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="h-6 w-6" /> Bảng tin &amp; Bạn bè
              </span>
              {incomingCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-extrabold text-white">
                  {incomingCount}
                </span>
              )}
            </NavLink>
            <NavLink
              to="/tin-nhan"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl px-3 py-2 text-sm font-bold transition",
                isChat ? "bg-violet-100 text-violet-800" : "text-slate-700 hover:bg-slate-50"
              )}
            >
              <span className="flex items-center gap-2.5">
                <MessageCircle className="h-6 w-6" /> Tin nhắn
              </span>
              {chatUnreadCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-extrabold text-white">
                  {chatUnreadCount}
                </span>
              )}
            </NavLink>
          </div>
        )}

        {/* Bong bóng cánh cửa Nông trại nằm ngay phía trên nút Bảng tin trên mobile */}
        <NavLink
          to="/nong-trai"
          aria-label="Vào Nông trại"
          className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-emerald-400 to-sky-500 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.8)] ring-4 ring-white transition active:scale-95"
        >
          <FarmDoorIcon className="h-9 w-9 drop-shadow" />
        </NavLink>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? "Đóng menu giao lưu" : "Mở menu giao lưu"}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-[0_8px_24px_-6px_rgba(37,99,235,0.75)] ring-4 ring-white transition active:scale-[0.95]"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Sparkles className="h-7 w-7" />}
          {!mobileOpen && totalBadge > 0 && (
            <span className="absolute -right-1 -top-1 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-extrabold text-white ring-2 ring-white">
              {totalBadge > 9 ? "9+" : totalBadge}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
