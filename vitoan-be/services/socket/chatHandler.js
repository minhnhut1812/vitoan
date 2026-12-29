// ============================================================================
// SOCKET.IO HANDLER CHO CHAT HỌC SINH: trạng thái "đang nhập..." (typing).
// ============================================================================
const { emitToUser } = require("./index");

function bindChatSocket(_io, socket) {
  const uid = String(socket.data.user._id);

  socket.on("chat:typing", (payload) => {
    const toUserId = payload?.toUserId;
    const conversationId = payload?.conversationId;
    if (!toUserId || !conversationId) return;
    emitToUser(toUserId, "chat:typing", {
      conversationId: String(conversationId),
      fromUserId: uid,
      typing: !!payload.typing,
    });
  });
}

module.exports = { bindChatSocket };
