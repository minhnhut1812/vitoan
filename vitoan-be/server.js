require("dotenv").config({ override: true });
const mongoose = require("mongoose");
const app = require("./app");
const seedAdmin = require("./scripts/seedAdmin");

const PORT = process.env.PORT || 9002;

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("[vitoan-be] Đã kết nối MongoDB");
  await seedAdmin();
  // Tác vụ định kỳ của Đấu trường: dọn thách đấu quá hạn.
  require("./services/arena/arenaJobs").startArenaJobs();
  const server = app.listen(PORT, () => {
    console.log(`[vitoan-be] Server đang chạy tại port ${PORT}`);
  });
  // Socket.IO dùng chung (Đấu trường trực tuyến, trạng thái online, thông báo realtime, chat học sinh…).
  const socketCore = require("./services/socket");
  socketCore.registerHandler(require("./services/arena/liveRealtime").bindSocket);
  socketCore.registerHandler(require("./services/socket/chatHandler").bindChatSocket);
  socketCore.attach(server);
  require("./utils/migrations")
    .runMigrations()
    .catch((err) => console.error("[migration] lỗi:", err));
}

start().catch((err) => {
  console.error("[vitoan-be] Lỗi khởi động server:", err);
  process.exit(1);
});
