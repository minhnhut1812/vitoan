const Notification = require("../models/Notification");
const { emitToUser } = require("../services/socket");

// Tạo thông báo cho học sinh và đẩy realtime qua Socket.IO; lỗi thông báo không làm hỏng luồng chính.
async function notify(userId, data) {
  try {
    const doc = await Notification.create({ user: userId, ...data });
    emitToUser(userId, "notification:new", {
      _id: doc._id,
      type: doc.type,
      icon: doc.icon,
      title: doc.title,
      body: doc.body,
      link: doc.link,
      meta: doc.meta,
      createdAt: doc.createdAt,
      read: false,
    });
    return doc;
  } catch (err) {
    console.error("notify lỗi:", err.message);
    return null;
  }
}

module.exports = { notify };
