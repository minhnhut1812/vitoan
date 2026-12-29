// ============================================================================
// LÕI SOCKET.IO DÙNG CHUNG (Đấu trường trực tuyến, Online Presence, Thông báo,
// và mở rộng cho Chat/Social ở các giai đoạn tiếp theo).
// ============================================================================
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const Friendship = require("../../models/Friendship");
const { getAllowedOrigins } = require("../../config/corsOrigins");

let io = null;
const onlineSockets = new Map(); // userId -> Set<socketId>
const connectionHandlers = [];

const key = (id) => String(id);
const userRoom = (id) => `user:${key(id)}`;

function getIO() {
  return io;
}

function isOnline(userId) {
  const set = onlineSockets.get(key(userId));
  return !!set && set.size > 0;
}

function getOnlineUserIds(userIds) {
  const out = [];
  for (const id of userIds || []) {
    if (isOnline(id)) out.push(key(id));
  }
  return out;
}

function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(userRoom(userId)).emit(event, payload);
}

function registerHandler(fn) {
  if (typeof fn === "function") connectionHandlers.push(fn);
}

async function listAcceptedFriendIds(uid) {
  const docs = await Friendship.find({
    status: "accepted",
    $or: [{ requester: uid }, { recipient: uid }],
  })
    .select("requester recipient")
    .lean();
  return docs.map((d) => (key(d.requester) === uid ? key(d.recipient) : key(d.requester)));
}

async function broadcastPresence(uid, online) {
  try {
    const friendIds = await listAcceptedFriendIds(uid);
    const payload = { userId: uid, online, at: Date.now() };
    for (const fid of friendIds) {
      if (isOnline(fid)) emitToUser(fid, "presence:update", payload);
    }
  } catch (err) {
    console.error("[socket] lỗi cập nhật trạng thái online:", err.message);
  }
}

function attach(server) {
  if (io) return io;
  const allowed = getAllowedOrigins();
  io = new Server(server, {
    cors: {
      origin: (origin, cb) => cb(null, !origin || allowed.length === 0 || allowed.includes(origin)),
      credentials: true,
    },
  });

  // Đăng nhập bằng cùng access token với API.
  io.use(async (socket, next) => {
    try {
      const decoded = jwt.verify(socket.handshake.auth?.token || "", process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("fullName role isActive status").lean();
      if (!user || !user.isActive || user.status !== "active" || user.role !== "Student") {
        return next(new Error("unauthorized"));
      }
      socket.data.user = user;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const uid = key(socket.data.user._id);
    socket.join(userRoom(uid));

    let set = onlineSockets.get(uid);
    const becameOnline = !set || set.size === 0;
    if (!set) {
      set = new Set();
      onlineSockets.set(uid, set);
    }
    set.add(socket.id);

    if (becameOnline) {
      broadcastPresence(uid, true);
    }

    // Gửi danh sách bạn đang online cho client vừa kết nối.
    socket.on("presence:sync", async (_payload, ack) => {
      try {
        const friendIds = await listAcceptedFriendIds(uid);
        const onlineFriendIds = getOnlineUserIds(friendIds);
        ack?.({ ok: true, onlineFriendIds });
      } catch {
        ack?.({ ok: false, onlineFriendIds: [] });
      }
    });

    // Chạy các handler đã đăng ký (Đấu trường live, Chat sau này…).
    for (const handler of connectionHandlers) {
      try {
        handler(io, socket);
      } catch (err) {
        console.error("[socket] lỗi handler:", err.message);
      }
    }

    socket.on("disconnect", () => {
      const current = onlineSockets.get(uid);
      if (!current) return;
      current.delete(socket.id);
      if (current.size === 0) {
        onlineSockets.delete(uid);
        User.updateOne({ _id: uid }, { $set: { lastActiveAt: new Date() } }).catch(() => {});
        broadcastPresence(uid, false);
      }
    });
  });

  return io;
}

module.exports = {
  attach,
  getIO,
  isOnline,
  getOnlineUserIds,
  emitToUser,
  registerHandler,
};
