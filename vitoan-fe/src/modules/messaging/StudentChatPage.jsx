import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Flag,
  MessageCircle,
  Mic,
  Search,
  Send,
  Smile,
  Swords,
  Trash2,
  User,
} from "../../components/ui/icons.jsx";
import ReportModal from "../social/ReportModal.jsx";
import { directChatService, friendService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import UserName from "../../components/common/UserName.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { assetUrl } from "../../lib/assetUrl.js";
import { cn } from "../../lib/utils";
import BackButton from "../social/BackButton.jsx";
import { GradeBadge, OnlineStatus } from "../social/GradeBadge.jsx";
import { timeAgo } from "../notifications/NoticeItem.jsx";
import { MESSAGE_REACTIONS, OWL_STICKERS, QUICK_EMOJIS, StickerView } from "./chatStickers.jsx";
import VoiceRecorderBar from "./VoiceRecorderBar.jsx";
import ChallengeInviteModal from "./ChallengeInviteModal.jsx";
import ChatChallengeCard from "./ChatChallengeCard.jsx";

function fmtTime(d) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

export default function StudentChatPage() {
  const { conversationId: paramConvId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isUserOnline, refreshChatSummary, emitTyping, subscribe } = useSocket();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchText, setSearchText] = useState("");

  const [activeId, setActiveId] = useState(paramConvId || "");
  const [messages, setMessages] = useState([]);
  const [nextBefore, setNextBefore] = useState(null);
  const [otherLastReadAt, setOtherLastReadAt] = useState(null);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState("sticker"); // sticker | emoji
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [reactMenuMsgId, setReactMenuMsgId] = useState("");
  const [reportMsgId, setReportMsgId] = useState("");

  const endRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    if (paramConvId) setActiveId(paramConvId);
  }, [paramConvId]);

  const loadSidebar = useCallback(async () => {
    try {
      const [cRes, fRes] = await Promise.all([directChatService.listConversations(), friendService.list()]);
      const convList = cRes.data || [];
      setConversations(convList);
      setFriends(fRes.data || []);
      if (!paramConvId && !activeId && convList.length > 0 && window.innerWidth >= 1024) {
        setActiveId(convList[0].id);
      }
    } catch {
      // bỏ qua
    } finally {
      setLoadingList(false);
    }
  }, [paramConvId, activeId]);

  useEffect(() => {
    loadSidebar();
  }, [loadSidebar]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  const loadMessages = useCallback(
    async (convId, before = "") => {
      if (!convId) return;
      if (before) setLoadingOlder(true);
      else setLoadingMsgs(true);
      try {
        const res = await directChatService.listMessages(convId, { before: before || undefined, limit: 40 });
        const items = res.data?.items || [];
        setMessages((prev) => (before ? [...items, ...prev] : items));
        setNextBefore(res.data?.nextBefore || null);
        setOtherLastReadAt(res.data?.otherLastReadAt || null);
        setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)));
        refreshChatSummary();
        if (!before) {
          setTimeout(() => endRef.current?.scrollIntoView({ behavior: "auto" }), 30);
        }
      } catch (err) {
        toast.error(err.apiMessage || "Không tải được tin nhắn");
      } finally {
        setLoadingMsgs(false);
        setLoadingOlder(false);
      }
    },
    [refreshChatSummary, toast]
  );

  useEffect(() => {
    setOtherTyping(false);
    setRecording(false);
    setPickerOpen(false);
    if (activeId) {
      loadMessages(activeId);
    } else {
      setMessages([]);
    }
  }, [activeId, loadMessages]);

  // Lắng nghe sự kiện Chat realtime
  useEffect(() => {
    const u1 = subscribe("chat:message", ({ conversationId, message }) => {
      if (!message) return;
      if (conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
        if (String(message.senderId) !== String(user?.id)) {
          directChatService.markRead(activeId).then(() => refreshChatSummary()).catch(() => {});
        }
      }
      loadSidebar();
    });

    const u2 = subscribe("chat:typing", ({ conversationId, typing }) => {
      if (conversationId === activeId) setOtherTyping(!!typing);
    });

    const u3 = subscribe("chat:read", ({ conversationId, readAt }) => {
      if (conversationId === activeId) setOtherLastReadAt(readAt);
    });

    const u4 = subscribe("chat:reaction", ({ conversationId, messageId, reactions }) => {
      if (conversationId !== activeId) return;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    });

    const u5 = subscribe("chat:deleted", ({ conversationId, messageId }) => {
      if (conversationId !== activeId) return;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, deleted: true, text: "", mediaUrl: "" } : m)));
    });

    const u6 = subscribe("chat:challenge_update", () => {
      if (activeId) loadMessages(activeId);
    });

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, [subscribe, activeId, user?.id, loadSidebar, loadMessages, refreshChatSummary]);

  async function selectConversation(convId) {
    setActiveId(convId);
    navigate(`/tin-nhan/${convId}`, { replace: true });
  }

  async function startChatWithFriend(friendId) {
    try {
      const res = await directChatService.openConversation(friendId);
      await loadSidebar();
      selectConversation(res.data.id);
    } catch (err) {
      toast.error(err.apiMessage || "Không mở được cuộc trò chuyện");
    }
  }

  function handleTextChange(val) {
    setText(val);
    if (!activeConv) return;
    emitTyping(activeConv.id, activeConv.otherUser.id, true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitTyping(activeConv.id, activeConv.otherUser.id, false);
    }, 1800);
  }

  async function handleSendText(e) {
    e.preventDefault();
    if (!activeConv || !text.trim() || sending) return;
    const body = text.trim();
    setText("");
    setPickerOpen(false);
    setSending(true);
    emitTyping(activeConv.id, activeConv.otherUser.id, false);
    try {
      const res = await directChatService.sendMessage(activeConv.id, { type: "text", text: body });
      setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
      loadSidebar();
    } catch (err) {
      setText(body);
      toast.error(err.apiMessage || "Không gửi được tin nhắn");
    } finally {
      setSending(false);
    }
  }

  async function handleSendSticker(stickerId) {
    if (!activeConv || sending) return;
    setPickerOpen(false);
    setSending(true);
    try {
      const res = await directChatService.sendMessage(activeConv.id, { type: "sticker", stickerId });
      setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
      loadSidebar();
    } catch (err) {
      toast.error(err.apiMessage || "Không gửi được sticker");
    } finally {
      setSending(false);
    }
  }

  async function handleSendVoiceBlob(blob, durationSec, filename) {
    if (!activeConv) return;
    setSending(true);
    try {
      const up = await directChatService.uploadVoice(blob, filename);
      const res = await directChatService.sendMessage(activeConv.id, {
        type: "voice",
        mediaUrl: up.data.url,
        durationSec,
      });
      setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
      setRecording(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
      loadSidebar();
    } catch (err) {
      toast.error(err.apiMessage || "Không gửi được tin nhắn thoại");
      setRecording(false);
    } finally {
      setSending(false);
    }
  }

  async function handleCreateChallenge(payload) {
    if (!activeConv) return;
    setChallengeBusy(true);
    try {
      const res = await directChatService.sendChallenge(activeConv.id, payload);
      setChallengeModalOpen(false);
      if (res.data?.message) {
        setMessages((prev) => (prev.some((m) => m.id === res.data.message.id) ? prev : [...prev, res.data.message]));
      }
      loadSidebar();
      if (!res.data.live && res.data.run) {
        toast.success("Đã gửi lời mời! Chơi lượt của em ngay nào!");
        navigate("/dau-truong", {
          state: { startRun: res.data.run, oppLabel: activeConv.otherUser.fullName },
        });
      } else {
        toast.success(`Đã gửi lời mời Đấu trực tuyến tới ${activeConv.otherUser.fullName}!`);
      }
    } catch (err) {
      toast.error(err.apiMessage || "Không tạo được lời mời thách đấu");
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleAcceptLive(ch) {
    setChallengeBusy(true);
    try {
      const res = await directChatService.acceptLiveChallenge(ch.challengeId);
      const d = res.data;
      navigate(
        `/dau-truong?liveChallenge=${encodeURIComponent(d.challengeId)}&opp=${encodeURIComponent(d.opponentName)}&sub=${encodeURIComponent(d.subjectName)}`
      );
    } catch (err) {
      toast.error(err.apiMessage || "Không nhận được lời mời này");
      loadMessages(activeId);
    } finally {
      setChallengeBusy(false);
    }
  }

  function handleEnterLive(ch) {
    navigate(
      `/dau-truong?liveChallenge=${encodeURIComponent(ch.challengeId)}&opp=${encodeURIComponent(activeConv?.otherUser?.fullName || "Bạn")}&sub=${encodeURIComponent(ch.subjectName || "Đấu trường")}`
    );
  }

  function handleAcceptDuel(ch) {
    navigate(
      `/dau-truong?acceptChallenge=${encodeURIComponent(ch.challengeId)}&opp=${encodeURIComponent(activeConv?.otherUser?.fullName || "Bạn")}`
    );
  }

  async function handleDeclineChallenge(ch) {
    setChallengeBusy(true);
    try {
      await directChatService.declineChallenge(ch.challengeId);
      toast.info("Đã từ chối lời mời thách đấu");
      loadMessages(activeId);
    } catch (err) {
      toast.error(err.apiMessage || "Không từ chối được");
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleCancelChallenge(ch) {
    setChallengeBusy(true);
    try {
      await directChatService.cancelChallenge(ch.challengeId);
      toast.info("Đã huỷ lời mời thách đấu");
      loadMessages(activeId);
    } catch (err) {
      toast.error(err.apiMessage || "Không huỷ được lời mời");
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleReactMessage(msgId, emoji) {
    setReactMenuMsgId("");
    try {
      const res = await directChatService.reactMessage(msgId, emoji);
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, reactions: res.data.reactions } : m)));
    } catch {
      // bỏ qua
    }
  }

  async function handleDeleteMessage(msgId) {
    try {
      await directChatService.deleteMessage(msgId);
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, deleted: true, text: "", mediaUrl: "" } : m)));
    } catch (err) {
      toast.error(err.apiMessage || "Không thu hồi được tin nhắn");
    }
  }

  const q = searchText.trim().toLowerCase();
  const filteredConvs = conversations.filter(
    (c) => !q || c.otherUser.fullName.toLowerCase().includes(q) || c.otherUser.username.toLowerCase().includes(q)
  );
  const existingOtherIds = new Set(conversations.map((c) => c.otherUser.id));
  const friendsWithoutConv = friends.filter(
    (f) => !existingOtherIds.has(f.id) && (!q || f.fullName.toLowerCase().includes(q) || f.username.toLowerCase().includes(q))
  );

  const otherOnline = activeConv ? activeConv.otherUser.online || isUserOnline(activeConv.otherUser.id) : false;

  return (
    <div className="mx-auto flex h-full w-full max-w-[92rem] flex-col px-3 py-3 sm:px-6 lg:px-8">
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[1.5rem] bg-white shadow-elevation-2 ring-1 ring-slate-200/70">
        {/* ===== Cột trái: Danh sách hội thoại & Bạn bè ===== */}
        <aside
          className={cn(
            "flex w-full shrink-0 flex-col border-r border-slate-100 bg-slate-50/50 lg:w-80 xl:w-96",
            activeId ? "hidden lg:flex" : "flex"
          )}
        >
          <div className="border-b border-slate-100 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BackButton fallbackTo="/cong-dong" label="" className="px-2.5 py-1.5" />
                <h1 className="flex items-center gap-1.5 font-display text-lg font-black text-slate-800">
                  <MessageCircle className="h-5 w-5" /> Tin nhắn
                </h1>
              </div>
              <Link to="/cong-dong?panel=discover" className="text-xs font-extrabold text-primary hover:underline">
                + Thêm bạn
              </Link>
            </div>
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm bạn bè để nhắn tin..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-semibold text-slate-700 focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {loadingList ? (
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            ) : (
              <>
                {filteredConvs.length > 0 && (
                  <div className="space-y-1">
                    {filteredConvs.map((c) => {
                      const online = c.otherUser.online || isUserOnline(c.otherUser.id);
                      const selected = c.id === activeId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectConversation(c.id)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition",
                            selected ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-white"
                          )}
                        >
                          <div className="relative shrink-0">
                            <UserAvatar user={c.otherUser} size="h-11 w-11" decoSize="text-[10px]" showVip={false} />
                            {online && (
                              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-display text-sm font-black text-slate-800">
                                {c.otherUser.fullName}
                              </span>
                              {c.lastMessageAt && (
                                <span className="shrink-0 text-[10px] font-bold text-slate-400">
                                  {timeAgo(c.lastMessageAt)}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-1">
                              <p
                                className={cn(
                                  "truncate text-xs",
                                  c.unreadCount > 0 ? "font-extrabold text-slate-800" : "font-semibold text-slate-400"
                                )}
                              >
                                {c.lastMessage?.text || "Bắt đầu cuộc trò chuyện..."}
                              </p>
                              {c.unreadCount > 0 && (
                                <span className="flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white">
                                  {c.unreadCount > 9 ? "9+" : c.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {friendsWithoutConv.length > 0 && (
                  <div className="mt-3">
                    <p className="px-2.5 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Bạn bè sẵn sàng trò chuyện
                    </p>
                    <div className="space-y-1">
                      {friendsWithoutConv.map((f) => {
                        const online = f.online || isUserOnline(f.id);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => startChatWithFriend(f.id)}
                            className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-white"
                          >
                            <div className="relative shrink-0">
                              <UserAvatar user={f} size="h-10 w-10" decoSize="text-[10px]" showVip={false} />
                              {online && (
                                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-display text-sm font-bold text-slate-700">{f.fullName}</p>
                              <GradeBadge grade={f.grade} className="mt-0.5 px-2 py-0 text-[10px]" />
                            </div>
                            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-extrabold text-violet-600">
                              Nhắn
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredConvs.length === 0 && friendsWithoutConv.length === 0 && (
                  <div className="px-4 py-10 text-center">
                    <p className="font-display text-sm font-black text-slate-600">Chưa có cuộc trò chuyện nào</p>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      Hãy kết bạn với các bạn lớp 1–5 rồi bắt đầu nhắn tin và rủ đấu nhé!
                    </p>
                    <Link
                      to="/cong-dong?panel=discover"
                      className="mt-3 inline-block rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Tìm bạn lớp 1–5
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* ===== Cột phải: Khung chat chính ===== */}
        <section className={cn("flex min-w-0 flex-1 flex-col bg-white", !activeId && "hidden lg:flex")}>
          {!activeConv ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageCircle className="h-16 w-16 opacity-80" />
              <h2 className="mt-3 font-display text-xl font-black text-slate-800">
                Chọn một bạn học để bắt đầu trò chuyện
              </h2>
              <p className="mt-1 max-w-sm text-sm font-semibold text-slate-500">
                Gửi tin nhắn chữ, sticker Cú ViToan, tin nhắn thoại Voice Message hoặc mời thách đấu Đấu trường xuyên lớp 1–5!
              </p>
            </div>
          ) : (
            <>
              {/* Đầu khung chat */}
              <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId("");
                      navigate("/tin-nhan", { replace: true });
                    }}
                    aria-label="Quay lại danh sách"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 lg:hidden"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <Link to={`/trang-ca-nhan/${activeConv.otherUser.id}`} className="relative shrink-0">
                    <UserAvatar user={activeConv.otherUser} size="h-11 w-11" decoSize="text-[10px]" showVip={false} />
                    {otherOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link to={`/trang-ca-nhan/${activeConv.otherUser.id}`} className="truncate hover:underline">
                        <UserName user={activeConv.otherUser} className="text-base" showTitle={false} />
                      </Link>
                      <GradeBadge grade={activeConv.otherUser.grade} className="px-2 py-0 text-[10px]" />
                    </div>
                    <div className="mt-0.5">
                      {otherTyping ? (
                        <span className="text-xs font-extrabold text-primary">Đang nhập tin nhắn…</span>
                      ) : (
                        <OnlineStatus online={otherOnline} lastActiveAt={activeConv.otherUser.lastActiveAt} />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChallengeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110"
                  >
                    <Swords className="h-4 w-4" /> <span className="hidden sm:inline">Thách đấu</span>
                  </button>
                  <Link
                    to={`/trang-ca-nhan/${activeConv.otherUser.id}`}
                    title="Xem trang cá nhân"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-primary/10 hover:text-primary"
                  >
                    <User className="h-5 w-5" />
                  </Link>
                </div>
              </header>

              {/* Danh sách tin nhắn */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-slate-50/70 to-sky-50/30 p-4">
                {nextBefore && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={loadingOlder}
                      onClick={() => loadMessages(activeId, nextBefore)}
                      className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-slate-500 shadow-sm ring-1 ring-slate-200 hover:text-primary"
                    >
                      {loadingOlder ? "Đang tải..." : "Xem tin nhắn cũ hơn"}
                    </button>
                  </div>
                )}

                {loadingMsgs ? (
                  <div className="flex justify-center py-12">
                    <Spinner />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-display text-base font-black text-slate-600">
                      Gửi lời chào tới {activeConv.otherUser.fullName} nào!
                    </p>
                    <div className="mt-3 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSendSticker("owl_hi")}
                        className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-primary shadow-sm ring-1 ring-primary/20 hover:bg-primary/5"
                      >
                        🦉 Gửi sticker "Chào bạn!"
                      </button>
                    </div>
                  </div>
                ) : (
                  messages.map((m, i) => {
                    const mine = String(m.senderId) === String(user?.id);
                    const isLastMine =
                      mine &&
                      i === messages.length - 1 &&
                      otherLastReadAt &&
                      new Date(otherLastReadAt) >= new Date(m.createdAt);

                    return (
                      <div key={m.id} className={cn("group flex flex-col", mine ? "items-end" : "items-start")}>
                        <div className={cn("flex max-w-[85%] items-end gap-2", mine && "flex-row-reverse")}>
                          {!mine && (
                            <UserAvatar user={activeConv.otherUser} size="h-7 w-7" decoSize="text-[9px]" showVip={false} />
                          )}

                          <div className="relative">
                            {m.deleted ? (
                              <div className="rounded-2xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold italic text-slate-400">
                                Tin nhắn đã được thu hồi
                              </div>
                            ) : m.type === "sticker" ? (
                              <StickerView stickerId={m.stickerId} />
                            ) : m.type === "voice" ? (
                              <div
                                className={cn(
                                  "flex flex-col gap-1.5 rounded-3xl px-3.5 py-2.5 shadow-sm",
                                  mine ? "bg-primary text-white" : "bg-white text-slate-800 ring-1 ring-slate-200/80"
                                )}
                              >
                                <div className="flex items-center gap-2 text-xs font-extrabold">
                                  <Mic className="h-3.5 w-3.5" />
                                  <span>Tin nhắn thoại · {m.durationSec || 1}s</span>
                                </div>
                                <audio
                                  controls
                                  preload="metadata"
                                  src={assetUrl(m.mediaUrl)}
                                  className="h-9 w-56 max-w-[68vw]"
                                />
                              </div>
                            ) : m.type === "challenge_invite" ? (
                              <ChatChallengeCard
                                challenge={m.challenge}
                                opponentName={activeConv.otherUser.fullName}
                                onAcceptLive={handleAcceptLive}
                                onEnterLive={handleEnterLive}
                                onAcceptDuel={handleAcceptDuel}
                                onDecline={handleDeclineChallenge}
                                onCancel={handleCancelChallenge}
                                busy={challengeBusy}
                              />
                            ) : (
                              <div
                                className={cn(
                                  "whitespace-pre-line break-words rounded-3xl px-4 py-2.5 text-sm font-semibold shadow-sm",
                                  mine
                                    ? "rounded-br-md bg-primary text-white"
                                    : "rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200/80"
                                )}
                              >
                                {m.text}
                              </div>
                            )}

                            {/* Biểu tượng cảm xúc đã thả */}
                            {!m.deleted && m.reactions?.length > 0 && (
                              <div
                                className={cn(
                                  "mt-1 flex flex-wrap gap-1",
                                  mine ? "justify-end" : "justify-start"
                                )}
                              >
                                {m.reactions.map((r, idx) => (
                                  <span
                                    key={`${r.userId}-${idx}`}
                                    className="rounded-full bg-white px-1.5 py-0.5 text-xs shadow-sm ring-1 ring-slate-200"
                                  >
                                    {r.emoji}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Nút thả cảm xúc / thu hồi */}
                          {!m.deleted && (
                            <div className="relative flex items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={() => setReactMenuMsgId((cur) => (cur === m.id ? "" : m.id))}
                                title="Thả cảm xúc"
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 hover:text-amber-500"
                              >
                                <Smile className="h-3.5 w-3.5" />
                              </button>
                              {mine && m.type !== "challenge_invite" && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(m.id)}
                                  title="Thu hồi"
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 hover:text-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {!mine && (
                                <button
                                  type="button"
                                  onClick={() => setReportMsgId(m.id)}
                                  title="Báo cáo tin nhắn"
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 hover:text-rose-500"
                                >
                                  <Flag className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {reactMenuMsgId === m.id && (
                                <div
                                  className={cn(
                                    "absolute bottom-8 z-20 flex items-center gap-1 rounded-full bg-white px-2 py-1 shadow-lg ring-1 ring-slate-200",
                                    mine ? "right-0" : "left-0"
                                  )}
                                >
                                  {MESSAGE_REACTIONS.map((em) => (
                                    <button
                                      key={em}
                                      type="button"
                                      onClick={() => handleReactMessage(m.id, em)}
                                      className="rounded-full p-1 text-base transition hover:scale-125"
                                    >
                                      {em}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <span className={cn("mt-0.5 px-2 text-[10px] font-bold text-slate-400", !mine && "ml-8")}>
                          {fmtTime(m.createdAt)}
                          {isLastMine && " · Đã xem"}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Popover chọn Sticker Cú ViToan & Emoji */}
              {pickerOpen && (
                <div className="border-t border-slate-100 bg-white px-4 py-3">
                  <div className="mb-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerTab("sticker")}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-extrabold",
                        pickerTab === "sticker" ? "bg-primary text-white" : "bg-slate-100 text-slate-600"
                      )}
                    >
                      🦉 Sticker Cú ViToan
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerTab("emoji")}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-extrabold",
                        pickerTab === "emoji" ? "bg-primary text-white" : "bg-slate-100 text-slate-600"
                      )}
                    >
                      😊 Biểu tượng nhanh
                    </button>
                  </div>

                  {pickerTab === "sticker" ? (
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                      {OWL_STICKERS.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSendSticker(st.id)}
                          className="transition hover:-translate-y-0.5"
                        >
                          <StickerView stickerId={st.id} size="sm" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setText((t) => t + em)}
                          className="rounded-xl bg-slate-50 px-2.5 py-1.5 text-xl transition hover:bg-slate-100"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Thanh nhập tin nhắn / Ghi âm thoại */}
              <div className="border-t border-slate-100 bg-white p-3">
                {recording ? (
                  <VoiceRecorderBar
                    sending={sending}
                    onSendBlob={handleSendVoiceBlob}
                    onCancel={() => setRecording(false)}
                  />
                ) : (
                  <form onSubmit={handleSendText} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerOpen((o) => !o)}
                      title="Sticker & Emoji"
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition",
                        pickerOpen ? "bg-amber-100 text-amber-600" : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-600"
                      )}
                    >
                      <Smile className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPickerOpen(false);
                        setRecording(true);
                      }}
                      title="Ghi âm tin nhắn thoại (Voice Message)"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                    >
                      <Mic className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setChallengeModalOpen(true)}
                      title="Mời thách đấu Đấu trường"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600 transition hover:bg-violet-100"
                    >
                      <Swords className="h-5 w-5" />
                    </button>

                    <input
                      value={text}
                      onChange={(e) => handleTextChange(e.target.value)}
                      maxLength={1000}
                      placeholder="Nhập tin nhắn cho bạn..."
                      className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />

                    <button
                      type="submit"
                      disabled={sending || !text.trim()}
                      aria-label="Gửi tin nhắn"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Hộp thoại mời thách đấu qua chat */}
      <ChallengeInviteModal
        open={challengeModalOpen}
        onClose={() => setChallengeModalOpen(false)}
        opponent={activeConv?.otherUser}
        opponentOnline={otherOnline}
        onSubmit={handleCreateChallenge}
        busy={challengeBusy}
      />

      <ReportModal
        open={!!reportMsgId}
        onClose={() => setReportMsgId("")}
        targetType="message"
        targetId={reportMsgId}
        targetLabel="tin nhắn"
      />
    </div>
  );
}
