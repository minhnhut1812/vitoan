import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { BASE_URL } from "../lib/assetUrl.js";
import axiosClient, { getStoredAuth } from "../api/axiosClient";
import { directChatService, friendService } from "../api/services";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const SocketContext = createContext(null);

function socketOrigin() {
  const api = import.meta.env.VITE_API_URL;
  return api && /^https?:\/\//.test(api) ? new URL(api).origin : window.location.origin;
}

const readToken = () => getStoredAuth()?.accessToken || "";

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === "Student";

  const socketRef = useRef(null);
  const listenersRef = useRef(new Map());
  const [connected, setConnected] = useState(false);
  const [onlineIds, setOnlineIds] = useState(() => new Set());
  const [friendSummary, setFriendSummary] = useState({ friendCount: 0, incomingCount: 0 });
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  const emitLocal = useCallback((event, payload) => {
    const set = listenersRef.current.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch {
        // bỏ qua lỗi ở listener đơn lẻ
      }
    }
  }, []);

  const subscribe = useCallback((event, handler) => {
    let set = listenersRef.current.get(event);
    if (!set) {
      set = new Set();
      listenersRef.current.set(event, set);
    }
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }, []);

  const refreshFriendSummary = useCallback(async () => {
    if (!isStudent) return;
    try {
      const res = await friendService.summary();
      const d = res.data || {};
      setFriendSummary({
        friendCount: d.friendCount || 0,
        incomingCount: d.incomingCount || 0,
      });
      if (Array.isArray(d.onlineFriendIds)) {
        setOnlineIds(new Set(d.onlineFriendIds.map(String)));
      }
    } catch {
      // bỏ qua khi mạng yếu
    }
  }, [isStudent]);

  const refreshChatSummary = useCallback(async () => {
    if (!isStudent) return;
    try {
      const res = await directChatService.summary();
      setChatUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // bỏ qua
    }
  }, [isStudent]);

  const emitTyping = useCallback((conversationId, toUserId, typing) => {
    socketRef.current?.emit("chat:typing", { conversationId, toUserId, typing });
  }, []);

  useEffect(() => {
    if (!isStudent) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setOnlineIds(new Set());
      setFriendSummary({ friendCount: 0, incomingCount: 0 });
      setChatUnreadCount(0);
      return undefined;
    }

    refreshFriendSummary();
    refreshChatSummary();

    let retried = false;
    const socket = io(socketOrigin(), {
      auth: (cb) => cb({ token: readToken() }),
      transports: ["websocket", "polling"],
      path: `${BASE_URL}socket.io`,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      retried = false;
      socket.emit("presence:sync", null, (ack) => {
        if (ack?.ok && Array.isArray(ack.onlineFriendIds)) {
          setOnlineIds(new Set(ack.onlineFriendIds.map(String)));
        }
      });
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      if (err?.message === "unauthorized" && !retried) {
        retried = true;
        axiosClient
          .get("/auth/me")
          .catch(() => {})
          .finally(() => {
            if (socketRef.current === socket) socket.connect();
          });
      }
    });

    socket.on("presence:update", (payload) => {
      if (!payload?.userId) return;
      const uid = String(payload.userId);
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (payload.online) next.add(uid);
        else next.delete(uid);
        return next;
      });
      emitLocal("presence:update", payload);
    });

    socket.on("notification:new", (notice) => {
      emitLocal("notification:new", notice);
    });

    socket.on("friend:request", (payload) => {
      refreshFriendSummary();
      emitLocal("friend:request", payload);
      if (payload?.fromName) {
        toast.info(`${payload.fromName} vừa gửi lời mời kết bạn!`);
      }
    });

    socket.on("friend:accepted", (payload) => {
      refreshFriendSummary();
      socket.emit("presence:sync", null, (ack) => {
        if (ack?.ok && Array.isArray(ack.onlineFriendIds)) {
          setOnlineIds(new Set(ack.onlineFriendIds.map(String)));
        }
      });
      emitLocal("friend:accepted", payload);
    });

    socket.on("friend:updated", (payload) => {
      refreshFriendSummary();
      emitLocal("friend:updated", payload);
    });

    // Sự kiện Chat 1–1 realtime
    socket.on("chat:message", (payload) => {
      emitLocal("chat:message", payload);
      const fromOther = payload?.message?.senderId && String(payload.message.senderId) !== String(user?.id);
      if (fromOther) {
        refreshChatSummary();
        if (!window.location.pathname.includes("/tin-nhan") && payload.senderName) {
          toast.info(`Tin nhắn mới từ ${payload.senderName}`);
        }
      }
    });

    socket.on("chat:read", (payload) => {
      emitLocal("chat:read", payload);
    });

    socket.on("chat:typing", (payload) => {
      emitLocal("chat:typing", payload);
    });

    socket.on("chat:reaction", (payload) => {
      emitLocal("chat:reaction", payload);
    });

    socket.on("chat:deleted", (payload) => {
      emitLocal("chat:deleted", payload);
    });

    socket.on("chat:challenge_update", (payload) => {
      emitLocal("chat:challenge_update", payload);
    });

    socket.on("site:theme_update", (payload) => {
      emitLocal("site:theme_update", payload);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
      setConnected(false);
    };
  }, [isStudent, user?.id, refreshFriendSummary, refreshChatSummary, emitLocal, toast]);

  const isUserOnline = useCallback((id) => !!id && onlineIds.has(String(id)), [onlineIds]);

  const value = useMemo(
    () => ({
      socket: socketRef.current,
      connected,
      onlineIds,
      onlineCount: onlineIds.size,
      isUserOnline,
      friendSummary,
      refreshFriendSummary,
      chatUnreadCount,
      refreshChatSummary,
      emitTyping,
      subscribe,
    }),
    [
      connected,
      onlineIds,
      isUserOnline,
      friendSummary,
      refreshFriendSummary,
      chatUnreadCount,
      refreshChatSummary,
      emitTyping,
      subscribe,
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    return {
      socket: null,
      connected: false,
      onlineIds: new Set(),
      onlineCount: 0,
      isUserOnline: () => false,
      friendSummary: { friendCount: 0, incomingCount: 0 },
      refreshFriendSummary: async () => {},
      chatUnreadCount: 0,
      refreshChatSummary: async () => {},
      emitTyping: () => {},
      subscribe: () => () => {},
    };
  }
  return ctx;
}
