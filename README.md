# 📚 ViToan — Hệ thống Ôn tập Toán & Tiếng Việt Tiểu học

**ViToan** là nền tảng web học tập và ôn luyện **Toán & Tiếng Việt** dành cho học sinh tiểu học (Lớp 1 – Lớp 5), kết hợp **trò chơi hóa (Gamification)**, **Đấu trường trực tuyến**, **Nông trại học tập**, **Cộng đồng học sinh** và **Trợ lý AI (Google Gemini)** cùng hệ thống quản trị phân quyền chi tiết.

![Node.js](https://img.shields.io/badge/Backend-Express_5_%2B_Socket.IO-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React_19_%2B_Vite_%2B_Tailwind-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/Database-MongoDB_%2B_Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Gemini AI](https://img.shields.io/badge/AI-Google_Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)

---

## ✨ Tính năng chính

### 🎓 Học tập & Ôn luyện
- **Lộ trình theo Khối lớp & Môn học**: Phân cấp rõ ràng theo Khối lớp → Môn học (Toán, Tiếng Việt) → Chương → Bài học.
- **Lý thuyết, Luyện tập & Kiểm tra**: Học nội dung bài học, làm bộ câu hỏi luyện tập, bài kiểm tra định kỳ có chấm điểm và thống kê lịch sử.
- **Ôn lại câu sai & Gợi ý thông minh**: Tự động tổng hợp các câu làm sai, sinh câu hỏi tương tự bằng AI và hỗ trợ đọc nội dung (TTS).

### ⚔️ Đấu trường & Trò chơi hóa (Gamification)
- **Đấu trường trực tuyến (Arena)**: Thi đấu đối kháng và thử thách thời gian thực qua **Socket.IO**, kèm bảng xếp hạng.
- **Nông trại học tập (Farm Garden)**: Gieo trồng, thu hoạch, nuôi thú cưng, hoàn thành đơn hàng, nhiệm vụ ngày và hành trình 30 ngày gắn với tiến độ học tập.
- **Điểm danh, Nhiệm vụ & Đổi quà**: Điểm danh hàng ngày, nhận nhiệm vụ, mở khóa huy hiệu thành tích, tích điểm đổi quà và theo dõi đơn đổi quà.

### 💬 Cộng đồng, Nhắn tin & Trợ lý AI
- **Mạng xã hội học tập**: Trang cá nhân, kết bạn, đăng bài viết (kèm ảnh), tương tác, bình luận và báo cáo nội dung vi phạm.
- **Nhắn tin trực tiếp (Direct Chat)**: Trò chuyện thời gian thực giữa học sinh (hỗ trợ văn bản, hình ảnh, tin nhắn thoại) và thông báo realtime.
- **Bạn đồng hành AI**: Trợ lý học tập tích hợp **Google Gemini** hỗ trợ giải thích bài tập, gợi ý cách làm và nhận xét kết quả.

### 🛡️ Quản trị hệ thống phân quyền (RBAC)
Hệ thống hỗ trợ 4 nhóm quyền tách biệt:
- **`Student`**: Học tập, thi đấu, nông trại, cộng đồng, nhắn tin, đổi quà.
- **`Manager` (Quản trị học tập)**: Quản lý lớp/môn/bài học, ngân hàng câu hỏi, đề kiểm tra, nhập/xuất dữ liệu Excel, tin tức, bình luận và báo cáo học tập.
- **`Operator` (Vận hành)**: Cấu hình đấu trường, nông trại, nhiệm vụ, huy hiệu, quà tặng/đơn đổi quà, kiểm duyệt cộng đồng, giao diện theo mùa và gửi thông báo toàn hệ thống.
- **`Admin` (Quản trị tổng)**: Toàn quyền hệ thống và quản lý/phân quyền tài khoản.

---

## 🏗️ Kiến trúc & Công nghệ

| Thành phần | Công nghệ chính |
| :--- | :--- |
| **Backend (`vitoan-be`)** | Node.js, Express 5, Mongoose (MongoDB), Socket.IO 4, JWT + Refresh Cookie, Google Auth, Nodemailer, Multer, Google Gemini API, Helmet, Rate Limiter, HPP |
| **Frontend (`vitoan-fe`)** | React 19, Vite 7, React Router 7, Tailwind CSS 3, Axios, Socket.IO Client, Lucide React, `read-excel-file` / `write-excel-file` |
| **Triển khai (`deploy`)** | Nginx (reverse proxy API + WebSocket), PM2, MongoDB Atlas |

---

## 📂 Cấu trúc thư mục

```text
vitoan/
├── vitoan-be/          # REST API & Socket.IO Server
│   ├── config/         # Cấu hình DB, CORS
│   ├── controllers/    # Xử lý request theo module
│   ├── middleware/     # Xác thực JWT, rate limit, upload, sanitize
│   ├── models/         # Mongoose schemas (Học tập, Arena, Farm, Social, RBAC...)
│   ├── routes/         # Định tuyến REST API (/api/*)
│   ├── services/       # Nghiệp vụ (AI Gemini, Arena, Farm, Social, Socket...)
│   ├── scripts/        # Script seed dữ liệu & quản trị
│   └── tests/          # Bộ kiểm thử tích hợp (node --test)
├── vitoan-fe/          # Ứng dụng Web React + Vite
│   └── src/
│       ├── api/        # HTTP client & API services
│       ├── components/ # Layout, bảo vệ route, UI dùng chung
│       ├── context/    # Auth, Socket.IO, Theme
│       └── modules/    # learning, practice, tests, arena, farm, social, messaging, chat, rewards, admin...
└── deploy/             # Cấu hình Nginx & script triển khai VPS
```

---

## 🚀 Hướng dẫn cài đặt & chạy cục bộ

### Yêu cầu môi trường
- **Node.js** `>= 20.19`
- **MongoDB** (local hoặc MongoDB Atlas)

### 1. Cài đặt & cấu hình Backend
```bash
cd vitoan-be
npm install
cp .env.example .env
```
Cập nhật các biến môi trường cần thiết trong `vitoan-be/.env` (`MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_CLIENT_ID`, `SMTP_*`, `GEMINI_API_KEY`...).

Khởi tạo dữ liệu mẫu (tùy chọn) và chạy server:
```bash
npm run seed
npm run dev
```
Backend mặc định chạy tại `http://localhost:9002` (kiểm tra nhanh tại `GET /api/health`).

### 2. Cài đặt & chạy Frontend
```bash
cd vitoan-fe
npm install
cp .env.example .env
npm run dev
```

### 3. Chạy kiểm thử Backend
```bash
cd vitoan-be
npm test
```

---

## 👤 Tác giả

- **Võ Minh Nhựt** ([@minhnhut1812](https://github.com/minhnhut1812))
