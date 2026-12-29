const mongoose = require("mongoose");

// Theo dõi chuỗi Nhiệm vụ Học tập 30 Ngày cho mỗi học sinh.
// Tiến độ ngày học được đồng bộ trực tiếp từ bài học thật (Attempt / TestAttempt / ReviewLog).
const farmJourney30Schema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    cycleNumber: { type: Number, default: 1, min: 1 },
    startedAt: { type: Date, default: Date.now },
    // Danh sách các ngày (YYYY-MM-DD giờ VN) học sinh đã hoàn thành bài học trong chu kỳ
    studyDayKeys: { type: [String], default: [] },
    // Các mốc ngày (1..30) đã nhận quà trong chu kỳ hiện tại
    claimedDays: { type: [Number], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FarmJourney30", farmJourney30Schema);
