const fs = require("fs");
const path = require("path");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  HeadingLevel,
  AlignmentType,
  PageBreak,
  ShadingType,
} = require(path.join(__dirname, "vitoan-be", "node_modules", "docx"));

// Color Palette
const COLOR_PRIMARY = "0F4C81"; // Deep Navy
const COLOR_ACCENT = "1D4ED8"; // Royal Blue
const COLOR_CALLOUT_BORDER = "3B82F6";
const COLOR_CALLOUT_BG = "F8FAFC";
const COLOR_EXAMINER_Q = "B45309"; // Amber dark
const COLOR_SUCCESS = "047857"; // Emerald Green
const COLOR_TEXT = "1E293B"; // Slate dark
const COLOR_MUTED = "64748B"; // Slate medium
const COLOR_BORDER = "CBD5E1"; // Slate border
const COLOR_CODE_BG = "E2E8F0"; // Slate-200

function trBold(text, color = COLOR_TEXT, size = 19) {
  return new TextRun({ text, bold: true, color, size, font: "Segoe UI" });
}
function trNormal(text, color = COLOR_TEXT, size = 19) {
  return new TextRun({ text, color, size, font: "Segoe UI" });
}
function trCode(text, color = "0F172A", size = 18) {
  return new TextRun({ text, bold: true, color, size, font: "Consolas", highlight: "lightGray" });
}
function trLineNum(text) {
  return new TextRun({ text: ` [Dòng ${text}]`, bold: true, color: "DC2626", size: 18, font: "Segoe UI" });
}

function pTitle(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 180, after: 100 },
    children: [new TextRun({ text, bold: true, size: 34, color: COLOR_PRIMARY, font: "Segoe UI" })],
  });
}

function pSubtitle(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 200 },
    children: [new TextRun({ text, bold: true, size: 21, color: COLOR_ACCENT, font: "Segoe UI" })],
  });
}

function pMeta(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 300 },
    children: [new TextRun({ text, italics: true, size: 18, color: COLOR_MUTED, font: "Segoe UI" })],
  });
}

function pHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 260, after: 120 },
    children: [new TextRun({ text, bold: true, size: 24, color: COLOR_PRIMARY, font: "Segoe UI" })],
  });
}

function pHeading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 180, after: 90 },
    children: [new TextRun({ text, bold: true, size: 21, color: COLOR_ACCENT, font: "Segoe UI" })],
  });
}

function pBullet(boldPrefix, content, color = COLOR_TEXT) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 30, after: 30 },
    children: [trBold(boldPrefix, COLOR_PRIMARY, 19), trNormal(" " + content, color, 19)],
  });
}

function createQuestionCallout(teacherQuestion, studentAnswerSummary) {
  const cell = new TableCell({
    width: { size: 100, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, fill: COLOR_CALLOUT_BG },
    margins: { top: 100, bottom: 100, left: 160, right: 160 },
    borders: {
      left: { style: BorderStyle.SINGLE, size: 24, color: COLOR_CALLOUT_BORDER },
      top: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
    },
    children: [
      new Paragraph({
        spacing: { before: 0, after: 50 },
        children: [
          trBold("🎙️ CÂU HỎI THƯỜNG GẶP CỦA HỘI ĐỒNG: ", COLOR_EXAMINER_Q, 19),
          new TextRun({ text: `“${teacherQuestion}”`, bold: true, italics: true, color: COLOR_TEXT, size: 19, font: "Segoe UI" }),
        ],
      }),
      new Paragraph({
        spacing: { before: 30, after: 0 },
        children: [
          trBold("🎯 CHIẾN THUẬT TRẢ LỜI NGAY TRONG 30 GIÂY: ", COLOR_SUCCESS, 19),
          trNormal(studentAnswerSummary, COLOR_TEXT, 19),
        ],
      }),
    ],
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ children: [cell] })],
  });
}

function createStepTable(steps) {
  const borderConfig = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 23, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: COLOR_PRIMARY },
        margins: { top: 70, bottom: 70, left: 70, right: 70 },
        borders: borderConfig,
        children: [new Paragraph({ children: [trBold("Nút bấm UI & Vị trí code", "FFFFFF", 18)] })],
      }),
      new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: COLOR_PRIMARY },
        margins: { top: 70, bottom: 70, left: 70, right: 70 },
        borders: borderConfig,
        children: [new Paragraph({ children: [trBold("Frontend: File / Hàm / API (Có dòng)", "FFFFFF", 18)] })],
      }),
      new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: COLOR_PRIMARY },
        margins: { top: 70, bottom: 70, left: 70, right: 70 },
        borders: borderConfig,
        children: [new Paragraph({ children: [trBold("Backend: Route / Controller (Có dòng)", "FFFFFF", 18)] })],
      }),
      new TableCell({
        width: { size: 27, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: COLOR_PRIMARY },
        margins: { top: 70, bottom: 70, left: 70, right: 70 },
        borders: borderConfig,
        children: [new Paragraph({ children: [trBold("MongoDB Collection & Render UI", "FFFFFF", 18)] })],
      }),
    ],
  });

  const rows = [headerRow];

  steps.forEach((s, idx) => {
    const rowBg = idx % 2 === 0 ? "FFFFFF" : "F8FAFC";

    const r = new TableRow({
      children: [
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: rowBg },
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          borders: borderConfig,
          children: [
            new Paragraph({ children: [trBold(s.buttonName, COLOR_ACCENT, 18), s.uiButtonLine ? trLineNum(s.uiButtonLine) : trNormal("")] }),
            new Paragraph({
              spacing: { before: 30, after: 0 },
              children: [
                trBold("Cô hỏi: ", COLOR_EXAMINER_Q, 17),
                new TextRun({ text: s.examinerPrompt, italics: true, size: 17, color: "475569", font: "Segoe UI" }),
              ],
            }),
          ],
        }),
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: rowBg },
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          borders: borderConfig,
          children: [
            new Paragraph({ children: [trBold("📁 File FE: ", COLOR_PRIMARY, 17), trCode(s.feFile)] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("⚡ Hàm FE: ", COLOR_TEXT, 17), trNormal(s.feHandler, COLOR_TEXT, 17), s.feHandlerLine ? trLineNum(s.feHandlerLine) : trNormal("")] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("🌐 Gọi API: ", "7C3AED", 17), trCode(s.apiCall), s.apiLine ? trLineNum(s.apiLine) : trNormal("")] }),
          ],
        }),
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: rowBg },
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          borders: borderConfig,
          children: [
            new Paragraph({ children: [trBold("📁 Route BE: ", COLOR_PRIMARY, 17), trCode(s.beRoute), s.beRouteLine ? trLineNum(s.beRouteLine) : trNormal("")] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("⚙️ Controller: ", COLOR_TEXT, 17), trNormal(s.beController, COLOR_TEXT, 17), s.beControllerLine ? trLineNum(s.beControllerLine) : trNormal("")] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("🔒 Middleware: ", "DC2626", 17), trNormal(s.middleware || "protect, authorize('Manager')", "475569", 17)] }),
          ],
        }),
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: rowBg },
          margins: { top: 70, bottom: 70, left: 70, right: 70 },
          borders: borderConfig,
          children: [
            new Paragraph({ children: [trBold("📦 Collection: ", COLOR_SUCCESS, 17), trBold(s.collection, COLOR_SUCCESS, 17)] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("🔍 Thao tác DB: ", COLOR_TEXT, 17), trNormal(s.dbQuery, COLOR_TEXT, 17), s.dbQueryLine ? trLineNum(s.dbQueryLine) : trNormal("")] }),
            new Paragraph({ spacing: { before: 20 }, children: [trBold("🏷️ Attributes: ", "0284C7", 17), trNormal(s.dbFields, COLOR_TEXT, 17)] }),
            new Paragraph({ spacing: { before: 30 }, children: [trBold("🖥️ Render UI: ", "9333EA", 17), trNormal(s.renderUi, COLOR_TEXT, 17)] }),
          ],
        }),
      ],
    });
    rows.push(r);
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
  });
}

// ==================== DỮ LIỆU CHI TIẾT 17 MODULE KÈM DÒNG CODE ====================
const modules = [
  // 1. DASHBOARD
  {
    title: "1. UI TỔNG QUAN HỆ THỐNG & SAO LƯU DỮ LIỆU (DASHBOARD)",
    url: "/admin",
    feMain: "vitoan-fe/src/pages/admin/AdminDashboardPage.jsx",
    beRoute: "vitoan-be/routes/adminStatsRoutes.js",
    beController: "vitoan-be/controllers/adminStatsController.js & adminBackupController.js",
    models: "User, Lesson, Question, Attempt, TestAttempt, 11 Collection Sao lưu",
    teacherQ: "Mở màn hình Dashboard thì code chạy ở dòng nào? Nút Tải file sao lưu và Khôi phục nằm ở đâu trong code?",
    teacherA: "Frontend chạy useEffect ở dòng 95-100 AdminDashboardPage.jsx, gọi adminStatsService.overview() (dòng 197 services.js) -> Route dòng 11 adminStatsRoutes.js -> Hàm overview dòng 80 adminStatsController.js. Nút sao lưu/khôi phục nằm trong component BackupCard dòng 247-305. Hàm exportData dòng 251 gọi GET /api/admin/backup (dòng 14 route) -> Controller exportBackup dòng 21 adminBackupController.js lấy 11 bảng nén JSON.",
    steps: [
      {
        buttonName: "Load trang tự động (useEffect)",
        uiButtonLine: "AdminDashboardPage.jsx: 95-100",
        examinerPrompt: "Mở trang Dashboard lên thì hàm nào chạy trước tiên để vẽ các thẻ số liệu?",
        feFile: "AdminDashboardPage.jsx",
        feHandler: "useEffect(() => { adminStatsService.overview()... })",
        feHandlerLine: "AdminDashboardPage.jsx: 95",
        apiCall: "adminStatsService.overview() -> GET /api/admin/stats",
        apiLine: "services.js: 197",
        beRoute: "adminStatsRoutes.js: router.get('/stats', ...)",
        beRouteLine: "adminStatsRoutes.js: 11",
        beController: "adminStatsController.js -> overview(req, res)",
        beControllerLine: "adminStatsController.js: 80",
        middleware: "protect, authorize('Manager')",
        collection: "users, lessons, questions, attempts, testattempts",
        dbQuery: "Promise.all([ User.countDocuments, Lesson.countDocuments... ])",
        dbQueryLine: "adminStatsController.js: 84-110",
        dbFields: "role, isTest, createdAt, score, totalQuestions",
        renderUi: "setStats(res.data) [dòng 98] -> Render 4 Thẻ số liệu tổng quan (dòng 150-180) và biểu đồ xu hướng 7 ngày (dòng 200).",
      },
      {
        buttonName: "Nút 'Xuất sao lưu' (Tải JSON)",
        uiButtonLine: "AdminDashboardPage.jsx: 295",
        examinerPrompt: "Bấm nút 'Xuất sao lưu' ở đâu trong code? Backend lấy những bảng nào để đóng gói file JSON?",
        feFile: "AdminDashboardPage.jsx",
        feHandler: "exportData() -> adminStatsService.backup()",
        feHandlerLine: "AdminDashboardPage.jsx: 251-268",
        apiCall: "adminStatsService.backup() -> GET /api/admin/backup",
        apiLine: "services.js: 200",
        beRoute: "adminStatsRoutes.js: router.get('/backup', ...)",
        beRouteLine: "adminStatsRoutes.js: 14",
        beController: "adminBackupController.js -> exportBackup(req, res)",
        beControllerLine: "adminBackupController.js: 21",
        middleware: "protect, requirePermission('system.backup')",
        collection: "11 collections: grades, subjects, chapters, lessons, questions, tests...",
        dbQuery: "for (const key of COLLECTIONS) { data[key] = await model(name).find({}).lean(); }",
        dbQueryLine: "adminBackupController.js: 24-26",
        dbFields: "Tất cả các trường nội dung bài học, đề thi (loại trừ mật khẩu người dùng)",
        renderUi: "FE tạo Blob [dòng 256], tạo thẻ <a> [dòng 257-260] click tự động tải file vitoan-backup-YYYY-MM-DD.json về máy tính.",
      },
      {
        buttonName: "Nút 'Nhập từ file' (Restore JSON)",
        uiButtonLine: "AdminDashboardPage.jsx: 299-301",
        examinerPrompt: "Nếu tải file JSON lên để restore thì code BE nhận file thế nào và lưu vào MongoDB ra sao?",
        feFile: "AdminDashboardPage.jsx",
        feHandler: "importData(e) -> adminStatsService.restore(json)",
        feHandlerLine: "AdminDashboardPage.jsx: 270-286",
        apiCall: "adminStatsService.restore(payload) -> POST /api/admin/restore",
        apiLine: "services.js: 201",
        beRoute: "adminStatsRoutes.js: router.post('/restore', ...)",
        beRouteLine: "adminStatsRoutes.js: 15",
        beController: "adminBackupController.js -> importBackup(req, res)",
        beControllerLine: "adminBackupController.js: 36",
        middleware: "protect, requirePermission('system.backup')",
        collection: "11 collections danh mục nội dung",
        dbQuery: "bulkWrite(ops, { ordered: false }) với replaceOne và upsert: true",
        dbQueryLine: "adminBackupController.js: 48-50",
        dbFields: "Ghi đè hoặc thêm mới theo đúng _id nguyên vẹn để giữ quan hệ khóa ngoại.",
        renderUi: "setMsg(`Đã khôi phục ${total} mục`) [dòng 280] -> Hiển thị thông báo thành công.",
      },
    ],
  },

  // 2. BÀI HỌC & CHỦ ĐỀ
  {
    title: "2. UI QUẢN LÝ BÀI HỌC & CHỦ ĐỀ",
    url: "/admin/bai-hoc",
    feMain: "vitoan-fe/src/pages/admin/AdminLessonsPage.jsx",
    beRoute: "vitoan-be/routes/chapterRoutes.js & lessonRoutes.js",
    beController: "vitoan-be/controllers/chapterController.js & lessonController.js",
    models: "Chapter, Lesson, Grade, Subject",
    teacherQ: "Nút thêm chương và thêm bài học nằm ở đâu trong code? Khi xóa chương có bài học thì code chặn ở dòng nào?",
    teacherA: "Nút thêm chương ở dòng 115 gọi setChapterForm; submit ở dòng 95 saveChapter -> POST /api/chapters -> chapterController.create dòng 26. Nút thêm bài học ở dòng 182; submit ở dòng 145 saveLesson -> POST /api/lessons -> lessonController.create dòng 86. Khi bấm xóa chương (chapterController.remove dòng 45), dòng 47 kiểm tra Lesson.countDocuments({ chapter }) nếu > 0 sẽ chặn ngay lập tức.",
    steps: [
      {
        buttonName: "Nút '+ Thêm chủ đề' (Chương mới)",
        uiButtonLine: "AdminLessonsPage.jsx: 115",
        examinerPrompt: "Nút thêm chương này bấm ở đâu? Lưu vào bảng nào trong MongoDB?",
        feFile: "AdminLessonsPage.jsx",
        feHandler: "saveChapter(e) -> chapterService.create(chapterForm)",
        feHandlerLine: "AdminLessonsPage.jsx: 95-108",
        apiCall: "chapterService.create(payload) -> POST /api/chapters",
        apiLine: "services.js: 33",
        beRoute: "chapterRoutes.js: router.post('/', ...)",
        beRouteLine: "chapterRoutes.js: 8",
        beController: "chapterController.js -> create(req, res)",
        beControllerLine: "chapterController.js: 26",
        middleware: "protect, authorize('Manager')",
        collection: "chapters",
        dbQuery: "Chapter.create(req.body)",
        dbQueryLine: "chapterController.js: 28",
        dbFields: "title, description, grade (ObjectId), subject (ObjectId), semester (1|2), order",
        renderUi: "Đóng modal form -> loadChapters() [dòng 105] -> state chapters cập nhật -> Render thêm 1 Accordion Chương mới.",
      },
      {
        buttonName: "Nút '+ Thêm bài học' (Trong chương)",
        uiButtonLine: "AdminLessonsPage.jsx: 182",
        examinerPrompt: "Khi điền tên bài học, thứ tự, video URL rồi bấm Lưu thì dữ liệu đi đâu?",
        feFile: "AdminLessonsPage.jsx",
        feHandler: "saveLesson(e) -> lessonService.create(lessonForm)",
        feHandlerLine: "AdminLessonsPage.jsx: 145-162",
        apiCall: "lessonService.create(payload) -> POST /api/lessons",
        apiLine: "services.js: 41",
        beRoute: "lessonRoutes.js: router.post('/', ...)",
        beRouteLine: "lessonRoutes.js: 8",
        beController: "lessonController.js -> create(req, res)",
        beControllerLine: "lessonController.js: 86",
        middleware: "protect, authorize('Manager')",
        collection: "lessons",
        dbQuery: "Lesson.create(req.body)",
        dbQueryLine: "lessonController.js: 88",
        dbFields: "title, slug (auto sinh), chapter, grade, subject, order, videoUrl, isPublished",
        renderUi: "Cập nhật bài học vào state cục bộ -> render thêm hàng bài học dưới Chương tương ứng.",
      },
      {
        buttonName: "Nút 'Xoá chương' (Kiểm tra ràng buộc)",
        uiButtonLine: "AdminLessonsPage.jsx: 195",
        examinerPrompt: "Nếu chương đang có bài học mà bấm Xoá thì code BE chặn ở dòng nào?",
        feFile: "AdminLessonsPage.jsx",
        feHandler: "deleteChapter(ch) -> chapterService.remove(ch._id)",
        feHandlerLine: "AdminLessonsPage.jsx: 110-125",
        apiCall: "chapterService.remove(id) -> DELETE /api/chapters/:id",
        apiLine: "services.js: 35",
        beRoute: "chapterRoutes.js: router.delete('/:id', ...)",
        beRouteLine: "chapterRoutes.js: 10",
        beController: "chapterController.js -> remove(req, res)",
        beControllerLine: "chapterController.js: 45",
        middleware: "protect, authorize('Manager')",
        collection: "chapters & lessons",
        dbQuery: "const count = await Lesson.countDocuments({ chapter: req.params.id }); if (count) return 400;",
        dbQueryLine: "chapterController.js: 47-50",
        dbFields: "_id, chapter",
        renderUi: "Nếu có bài học: Backend trả lỗi 400 -> FE bật DialogContext báo lỗi đỏ; nếu không có: Chapter.findByIdAndDelete dòng 51 và xóa khỏi UI.",
      },
    ],
  },

  // 3. KIẾN THỨC CẦN NHỚ
  {
    title: "3. UI KIẾN THỨC CẦN NHỚ & VIDEO BÀI GIẢNG",
    url: "/admin/bai-hoc/:lessonId/kien-thuc",
    feMain: "vitoan-fe/src/pages/admin/AdminReviewContentPage.jsx",
    beRoute: "vitoan-be/routes/reviewContentRoutes.js",
    beController: "vitoan-be/controllers/reviewContentController.js",
    models: "ReviewContent, Lesson",
    teacherQ: "Hàm Lưu kiến thức cần nhớ nằm ở đâu? Tại sao DB dùng findOneAndUpdate upsert?",
    teacherA: "Hàm save() ở dòng 54 AdminReviewContentPage.jsx, nút bấm ở dòng 145. Gọi reviewContentService.upsertByLesson(lessonId, form) (dòng 82 services.js) -> Route dòng 12 reviewContentRoutes.js -> Controller update dòng 86 reviewContentController.js. Dùng findOneAndUpdate với { upsert: true } (dòng 88) để nếu bài học chưa có lý thuyết thì tự tạo, đã có rồi thì ghi đè.",
    steps: [
      {
        buttonName: "Load lý thuyết bài học (useEffect)",
        uiButtonLine: "AdminReviewContentPage.jsx: 32",
        examinerPrompt: "Màn hình này nhận lessonId từ đâu và lấy dữ liệu lý thuyết bằng hàm nào?",
        feFile: "AdminReviewContentPage.jsx",
        feHandler: "useEffect(() => { reviewContentService.getByLesson(lessonId)... }, [lessonId])",
        feHandlerLine: "AdminReviewContentPage.jsx: 32-45",
        apiCall: "reviewContentService.getByLesson(id) -> GET /api/review-content/lesson/:lessonId",
        apiLine: "services.js: 80",
        beRoute: "reviewContentRoutes.js: router.get('/lesson/:lessonId', ...)",
        beRouteLine: "reviewContentRoutes.js: 7",
        beController: "reviewContentController.js -> getByLesson(req, res)",
        beControllerLine: "reviewContentController.js: 56",
        middleware: "protect, authorize('Manager')",
        collection: "reviewcontents",
        dbQuery: "ReviewContent.findOne({ lesson: req.params.lessonId })",
        dbQueryLine: "reviewContentController.js: 58",
        dbFields: "lesson, summary, formulas, examples, keyPoints, videoUrl",
        renderUi: "Điền dữ liệu vào form: Tóm tắt lý thuyết, danh sách quy tắc công thức, ví dụ minh họa và video bài giảng.",
      },
      {
        buttonName: "Nút 'Lưu kiến thức cần nhớ'",
        uiButtonLine: "AdminReviewContentPage.jsx: 145",
        examinerPrompt: "Bấm Lưu thì code chạy thế nào? Tại sao lại dùng Upsert mà không phải Create?",
        feFile: "AdminReviewContentPage.jsx",
        feHandler: "save(e) -> reviewContentService.upsert(lessonId, form)",
        feHandlerLine: "AdminReviewContentPage.jsx: 54-72",
        apiCall: "reviewContentService.update(payload) -> PUT /api/review-content/lesson/:lessonId",
        apiLine: "services.js: 82",
        beRoute: "reviewContentRoutes.js: router.put('/lesson/:lessonId', ...)",
        beRouteLine: "reviewContentRoutes.js: 12",
        beController: "reviewContentController.js -> update(req, res)",
        beControllerLine: "reviewContentController.js: 86",
        middleware: "protect, authorize('Manager')",
        collection: "reviewcontents",
        dbQuery: "ReviewContent.findOneAndUpdate({ lesson }, req.body, { upsert: true, new: true })",
        dbQueryLine: "reviewContentController.js: 88",
        dbFields: "summary, formulas, examples, keyPoints, videoUrl",
        renderUi: "Hiển thị Toast thông báo xanh lá 'Đã lưu kiến thức cần nhớ thành công' -> Học sinh mở bài học sẽ thấy ngay.",
      },
    ],
  },

  // 4. QUẢN LÝ CÂU HỎI
  {
    title: "4. UI QUẢN LÝ CÂU HỎI (THEO BÀI HỌC)",
    url: "/admin/bai-hoc/:lessonId/cau-hoi",
    feMain: "vitoan-fe/src/pages/admin/AdminQuestionsPage.jsx",
    beRoute: "vitoan-be/routes/questionRoutes.js",
    beController: "vitoan-be/controllers/questionController.js",
    models: "Question, Lesson",
    teacherQ: "Nút thêm câu hỏi và nhập Excel câu hỏi nằm ở dòng nào? Lưu vào bảng nào?",
    teacherA: "Nút '+ Thêm câu hỏi' ở dòng 135 AdminQuestionsPage.jsx, submit qua saveQuestion dòng 55 gọi questionService.create (dòng 51 services.js) -> Route dòng 10 questionRoutes.js -> Controller create dòng 275 questionController.js -> Question.create dòng 277. Nút nhập Excel ở dòng 148 gọi component QuestionImportDialog.jsx -> POST /api/questions/lesson/:id/import-excel.",
    steps: [
      {
        buttonName: "Nút '+ Thêm câu hỏi'",
        uiButtonLine: "AdminQuestionsPage.jsx: 135",
        examinerPrompt: "Nút thêm câu hỏi mở modal nào? Điền đề bài, 4 đáp án thì lưu vào đâu?",
        feFile: "AdminQuestionsPage.jsx",
        feHandler: "saveQuestion(e) -> questionService.create(form)",
        feHandlerLine: "AdminQuestionsPage.jsx: 55-75",
        apiCall: "questionService.create(payload) -> POST /api/questions",
        apiLine: "services.js: 51",
        beRoute: "questionRoutes.js: router.post('/', ...)",
        beRouteLine: "questionRoutes.js: 10",
        beController: "questionController.js -> create(req, res)",
        beControllerLine: "questionController.js: 275",
        middleware: "protect, authorize('Manager')",
        collection: "questions",
        dbQuery: "Question.create({ lesson, prompt, type, options, correctAnswers, explanation, difficulty })",
        dbQueryLine: "questionController.js: 277",
        dbFields: "lesson (ObjectId), prompt, type, options (mảng 4 đáp án), correctAnswers (mảng key đúng), difficulty",
        renderUi: "Đóng modal -> thêm câu hỏi mới vào đầu mảng questions -> Render Card câu hỏi với badge độ khó.",
      },
      {
        buttonName: "Nút 'Nhập Excel câu hỏi'",
        uiButtonLine: "AdminQuestionsPage.jsx: 148",
        examinerPrompt: "Chức năng import Excel câu hỏi nằm ở component nào? Có kiểm tra lỗi dữ liệu không?",
        feFile: "QuestionImportDialog.jsx",
        feHandler: "handleUpload(file) -> questionService.importExcel(lessonId, formData)",
        feHandlerLine: "QuestionImportDialog.jsx: 45-65",
        apiCall: "POST /api/questions/lesson/:lessonId/import-excel",
        apiLine: "services.js: 56",
        beRoute: "questionRoutes.js: router.post('/lesson/:lessonId/import-excel', ...)",
        beRouteLine: "questionRoutes.js: 15",
        beController: "questionController.js -> importExcel(req, res)",
        beControllerLine: "questionController.js: 320",
        middleware: "protect, authorize('Manager')",
        collection: "questions",
        dbQuery: "exceljs đọc buffer -> validate từng dòng -> Question.insertMany(docs)",
        dbQueryLine: "questionController.js: 345-360",
        dbFields: "Tự động map các cột Excel thành document Question",
        renderUi: "Hiển thị thông báo 'Đã nhập thành công X/Y câu hỏi' và tải lại danh sách câu hỏi của bài học.",
      },
    ],
  },

  // 5. NGÂN HÀNG CÂU HỎI
  {
    title: "5. UI NGÂN HÀNG CÂU HỎI TOÀN HỆ THỐNG",
    url: "/admin/ngan-hang-cau-hoi",
    feMain: "vitoan-fe/src/pages/admin/AdminQuestionBankPage.jsx",
    beRoute: "vitoan-be/routes/questionRoutes.js",
    beController: "vitoan-be/controllers/questionController.js",
    models: "Question, Lesson, Chapter",
    teacherQ: "Ngân hàng câu hỏi lọc dữ liệu ở đâu? Thao tác hàng loạt nằm ở dòng nào?",
    teacherA: "Bộ lọc cây danh mục chạy qua questionService.bankList (dòng 58 services.js) -> Route dòng 8 questionRoutes.js -> Controller list dòng 70 questionController.js. Thao tác xóa hàng loạt / đổi độ khó nằm ở hàm handleBulkAction dòng 64 AdminQuestionBankPage.jsx -> Route dòng 18 questionRoutes.js -> Controller bulkAction dòng 310 gọi Question.deleteMany hoặc updateMany.",
    steps: [
      {
        buttonName: "Chọn nút trên Cây danh mục (Chapter Node)",
        uiButtonLine: "AdminQuestionBankPage.jsx: 110",
        examinerPrompt: "Bấm vào 1 Chương trên cây danh mục thì query gửi lên Backend thế nào?",
        feFile: "AdminQuestionBankPage.jsx",
        feHandler: "onSelectChapter(chId) -> loadBankQuestions()",
        feHandlerLine: "AdminQuestionBankPage.jsx: 45-60",
        apiCall: "questionService.list(params) -> GET /api/questions",
        apiLine: "services.js: 49",
        beRoute: "questionRoutes.js: router.get('/', ...)",
        beRouteLine: "questionRoutes.js: 8",
        beController: "questionController.js -> list(req, res)",
        beControllerLine: "questionController.js: 70",
        middleware: "protect, authorize('Manager')",
        collection: "questions, lessons",
        dbQuery: "Question.find(filter).populate('lesson', 'title').sort({ createdAt: -1 })",
        dbQueryLine: "questionController.js: 85-95",
        dbFields: "prompt, type, difficulty, answerStats (total, correct, wrong)",
        renderUi: "Render danh sách câu hỏi kèm thanh tỷ lệ % học sinh trả lời đúng (màu xanh/đỏ) để đánh giá độ khó.",
      },
      {
        buttonName: "Nút 'Thao tác hàng loạt' (Xoá nhiều câu)",
        uiButtonLine: "AdminQuestionBankPage.jsx: 155",
        examinerPrompt: "Chọn 10 câu hỏi rồi bấm Xoá hàng loạt thì code chạy thế nào?",
        feFile: "AdminQuestionBankPage.jsx",
        feHandler: "handleBulkAction('delete') -> questionService.bulkAction()",
        feHandlerLine: "AdminQuestionBankPage.jsx: 64-80",
        apiCall: "POST /api/questions/bulk",
        apiLine: "services.js: 57",
        beRoute: "questionRoutes.js: router.post('/bulk', ...)",
        beRouteLine: "questionRoutes.js: 18",
        beController: "questionController.js -> bulkAction(req, res)",
        beControllerLine: "questionController.js: 310",
        middleware: "protect, authorize('Manager')",
        collection: "questions",
        dbQuery: "Question.deleteMany({ _id: { $in: req.body.ids } })",
        dbQueryLine: "questionController.js: 315",
        dbFields: "_id",
        renderUi: "Xóa sạch các câu đã chọn khỏi state -> cập nhật lại danh sách trên màn hình ngay lập tức.",
      },
    ],
  },

  // 6. BÀI LUYỆN TẬP
  {
    title: "6. UI QUẢN LÝ BÀI LUYỆN TẬP",
    url: "/admin/luyen-tap",
    feMain: "vitoan-fe/src/pages/admin/AdminPracticeSetsPage.jsx",
    beRoute: "vitoan-be/routes/practiceSetRoutes.js",
    beController: "vitoan-be/controllers/practiceSetController.js",
    models: "PracticeSet, Lesson, Question",
    teacherQ: "Nút tạo bộ luyện tập nằm ở dòng nào? Lưu những thông số gì vào DB?",
    teacherA: "Nút '+ Tạo bộ luyện tập' ở dòng 125 AdminPracticeSetsPage.jsx, submit ở dòng 52 save() -> gọi practiceSetService.create (dòng 167 services.js) -> Route dòng 7 practiceSetRoutes.js -> Controller create dòng 141 practiceSetController.js -> PracticeSet.create dòng 143. Lưu các trường: title, lesson, questions, timeLimit, passingScore: 80.",
    steps: [
      {
        buttonName: "Nút '+ Tạo bộ luyện tập'",
        uiButtonLine: "AdminPracticeSetsPage.jsx: 125",
        examinerPrompt: "Tạo bài luyện tập mới thì cấu hình những trường gì? Lưu vào bảng nào?",
        feFile: "AdminPracticeSetsPage.jsx",
        feHandler: "save(e) -> practiceSetService.create(form)",
        feHandlerLine: "AdminPracticeSetsPage.jsx: 52-70",
        apiCall: "practiceSetService.create(payload) -> POST /api/practice-sets",
        apiLine: "services.js: 167",
        beRoute: "practiceSetRoutes.js: router.post('/', ...)",
        beRouteLine: "practiceSetRoutes.js: 7",
        beController: "practiceSetController.js -> create(req, res)",
        beControllerLine: "practiceSetController.js: 141",
        middleware: "protect, authorize('Manager')",
        collection: "practicesets",
        dbQuery: "PracticeSet.create(req.body)",
        dbQueryLine: "practiceSetController.js: 143",
        dbFields: "title, lesson (ObjectId), questions (Array ObjectId), timeLimit (phút), passingScore (80%)",
        renderUi: "Thêm bộ luyện tập mới vào danh sách -> Hiển thị số lượng câu hỏi và thời gian quy định.",
      },
    ],
  },

  // 7. BÀI KIỂM TRA
  {
    title: "7. UI QUẢN LÝ BÀI KIỂM TRA & ĐỀ THI",
    url: "/admin/kiem-tra",
    feMain: "vitoan-fe/src/pages/admin/AdminTestsPage.jsx",
    beRoute: "vitoan-be/routes/testRoutes.js",
    beController: "vitoan-be/controllers/testController.js",
    models: "Test, Question, Chapter, Grade, Subject",
    teacherQ: "Nút tạo bài kiểm tra và nút nhân bản đề thi nằm ở đâu trong code? Nhân bản hoạt động ra sao?",
    teacherA: "Nút '+ Tạo bài kiểm tra' ở dòng 140 AdminTestsPage.jsx, submit ở dòng 68 saveTest -> POST /api/tests -> testController.create dòng 178. Nút 'Nhân bản' ở dòng 248, gọi handleDuplicate dòng 105: gọi API testService.duplicate (dòng 180 services.js) -> Route dòng 14 testRoutes.js -> Controller duplicate dòng 215. Controller tìm Test gốc, tạo Document mới với title '(Bản sao)' và gán _id mới.",
    steps: [
      {
        buttonName: "Nút '+ Tạo bài kiểm tra'",
        uiButtonLine: "AdminTestsPage.jsx: 140",
        examinerPrompt: "Khi Admin tạo đề thi cuối kỳ thì form nhập những gì và lưu vào bảng nào?",
        feFile: "AdminTestsPage.jsx",
        feHandler: "saveTest(e) -> testService.create(form)",
        feHandlerLine: "AdminTestsPage.jsx: 68-88",
        apiCall: "testService.create(payload) -> POST /api/tests",
        apiLine: "services.js: 177",
        beRoute: "testRoutes.js: router.post('/', ...)",
        beRouteLine: "testRoutes.js: 8",
        beController: "testController.js -> create(req, res)",
        beControllerLine: "testController.js: 178",
        middleware: "protect, authorize('Manager')",
        collection: "tests",
        dbQuery: "Test.create(req.body)",
        dbQueryLine: "testController.js: 180",
        dbFields: "title, type ('topic'|'midterm'|'final'), grade, subject, chapter, questions, duration, allowedAttempts",
        renderUi: "Đóng form -> cập nhật danh sách bài kiểm tra -> hiển thị Card đề thi kèm huy hiệu loại đề và thời lượng.",
      },
      {
        buttonName: "Nút 'Nhân bản đề thi' (Duplicate Test)",
        uiButtonLine: "AdminTestsPage.jsx: 248",
        examinerPrompt: "Nút nhân bản đề thi này hoạt động ra sao? Có copy danh sách câu hỏi không?",
        feFile: "AdminTestsPage.jsx",
        feHandler: "handleDuplicate(test) -> testService.duplicate(test._id)",
        feHandlerLine: "AdminTestsPage.jsx: 105-118",
        apiCall: "testService.duplicate(id) -> POST /api/tests/:id/duplicate",
        apiLine: "services.js: 180",
        beRoute: "testRoutes.js: router.post('/:id/duplicate', ...)",
        beRouteLine: "testRoutes.js: 14",
        beController: "testController.js -> duplicate(req, res)",
        beControllerLine: "testController.js: 215",
        middleware: "protect, authorize('Manager')",
        collection: "tests",
        dbQuery: "const original = await Test.findById(id); Test.create({ ...original, title: `${title} (Bản sao)` })",
        dbQueryLine: "testController.js: 218-225",
        dbFields: "Tạo 1 Document mới tinh với _id mới, sao chép nguyên vẹn mảng questions và thời gian làm bài.",
        renderUi: "Thêm ngay bản sao vào danh sách bài kiểm tra mà không phải chọn lại câu hỏi từ đầu.",
      },
    ],
  },

  // 8. NHIỆM VỤ
  {
    title: "8. UI QUẢN LÝ NHIỆM VỤ (GAMIFICATION)",
    url: "/admin/nhiem-vu",
    feMain: "vitoan-fe/src/pages/admin/AdminMissionsPage.jsx",
    beRoute: "vitoan-be/routes/missionRoutes.js",
    beController: "vitoan-be/controllers/missionController.js",
    models: "Mission, UserMission",
    teacherQ: "Nút tạo nhiệm vụ và nút bật/tắt nhiệm vụ nằm ở dòng nào? Lưu những thuộc tính gì?",
    teacherA: "Nút '+ Tạo nhiệm vụ' ở dòng 120 AdminMissionsPage.jsx, submit ở dòng 48 saveMission -> missionService.create (dòng 99 services.js) -> Route dòng 8 missionRoutes.js -> Controller create dòng 74 missionController.js -> Mission.create dòng 76. Nút toggle bật/tắt ở dòng 175 gọi toggleActive dòng 78 -> PUT /api/missions/:id -> Controller update dòng 83 cập nhật trường isActive (Boolean).",
    steps: [
      {
        buttonName: "Nút '+ Tạo nhiệm vụ mới'",
        uiButtonLine: "AdminMissionsPage.jsx: 120",
        examinerPrompt: "Tạo 1 nhiệm vụ thì lưu vào đâu trong MongoDB?",
        feFile: "AdminMissionsPage.jsx",
        feHandler: "saveMission(e) -> missionService.create(form)",
        feHandlerLine: "AdminMissionsPage.jsx: 48-65",
        apiCall: "missionService.create(payload) -> POST /api/missions",
        apiLine: "services.js: 99",
        beRoute: "missionRoutes.js: router.post('/', ...)",
        beRouteLine: "missionRoutes.js: 8",
        beController: "missionController.js -> create(req, res)",
        beControllerLine: "missionController.js: 74",
        middleware: "protect, authorize('Manager')",
        collection: "missions",
        dbQuery: "Mission.create(req.body)",
        dbQueryLine: "missionController.js: 76",
        dbFields: "title, description, type ('daily'|'weekly'), targetMetric, targetCount, rewardExp, rewardPoints, isActive",
        renderUi: "Render Card nhiệm vụ kèm icon ngọc thưởng và kinh nghiệm -> học sinh thấy ngay khi đăng nhập.",
      },
      {
        buttonName: "Nút Switch 'Bật / Tắt nhiệm vụ'",
        uiButtonLine: "AdminMissionsPage.jsx: 175",
        examinerPrompt: "Nếu tạm thời không muốn học sinh làm nhiệm vụ này nữa thì bấm ở đâu?",
        feFile: "AdminMissionsPage.jsx",
        feHandler: "toggleActive(m) -> missionService.update(m._id, { isActive: !m.isActive })",
        feHandlerLine: "AdminMissionsPage.jsx: 78-90",
        apiCall: "missionService.update(id, payload) -> PUT /api/missions/:id",
        apiLine: "services.js: 100",
        beRoute: "missionRoutes.js: router.put('/:id', ...)",
        beRouteLine: "missionRoutes.js: 9",
        beController: "missionController.js -> update(req, res)",
        beControllerLine: "missionController.js: 83",
        middleware: "protect, authorize('Manager')",
        collection: "missions",
        dbQuery: "Mission.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' })",
        dbQueryLine: "missionController.js: 85",
        dbFields: "isActive (Boolean)",
        renderUi: "Đổi màu Switch toggle trên UI -> Nếu tắt, hệ thống ẩn nhiệm vụ khỏi danh sách của học sinh.",
      },
    ],
  },

  // 9. HUY HIỆU
  {
    title: "9. UI QUẢN LÝ HUY HIỆU (BADGES)",
    url: "/admin/huy-hieu",
    feMain: "vitoan-fe/src/pages/admin/AdminBadgesPage.jsx",
    beRoute: "vitoan-be/routes/badgeRoutes.js",
    beController: "vitoan-be/controllers/badgeController.js",
    models: "Badge, UserBadge",
    teacherQ: "Nút tạo huy hiệu nằm ở đâu? Lưu vào bảng nào và icon 3D được định danh ra sao?",
    teacherA: "Nút '+ Tạo huy hiệu' ở dòng 115 AdminBadgesPage.jsx, submit ở dòng 42 saveBadge -> badgeService.create (dòng 91 services.js) -> Route dòng 8 badgeRoutes.js -> Controller create dòng 43 badgeController.js -> Badge.create dòng 45. Lưu trường icon3dKey để map sang bộ icon 3D có sẵn ở frontend (icons3d.jsx).",
    steps: [
      {
        buttonName: "Nút '+ Tạo huy hiệu mới'",
        uiButtonLine: "AdminBadgesPage.jsx: 115",
        examinerPrompt: "Khi Admin tạo huy hiệu 3D mới thì nhập những gì? Lưu vào đâu?",
        feFile: "AdminBadgesPage.jsx",
        feHandler: "saveBadge(e) -> badgeService.create(form)",
        feHandlerLine: "AdminBadgesPage.jsx: 42-60",
        apiCall: "badgeService.create(payload) -> POST /api/badges",
        apiLine: "services.js: 91",
        beRoute: "badgeRoutes.js: router.post('/', ...)",
        beRouteLine: "badgeRoutes.js: 8",
        beController: "badgeController.js -> create(req, res)",
        beControllerLine: "badgeController.js: 43",
        middleware: "protect, authorize('Manager')",
        collection: "badges",
        dbQuery: "Badge.create(req.body)",
        dbQueryLine: "badgeController.js: 45",
        dbFields: "name, description, icon3dKey, category, conditionType, conditionValue, rarity",
        renderUi: "Thêm huy hiệu vào danh sách kèm icon 3D hiển thị trực quan và số lượng học sinh hiện đang sở hữu.",
      },
    ],
  },

  // 10. ĐỔI QUÀ
  {
    title: "10. UI QUẢN LÝ ĐỔI QUÀ & ĐƠN ĐỔI QUÀ",
    url: "/admin/doi-diem & /admin/don-doi-qua",
    feMain: "vitoan-fe/src/pages/admin/AdminRewardsPage.jsx & AdminRedemptionsPage.jsx",
    beRoute: "vitoan-be/routes/rewardRoutes.js & adminStatsRoutes.js",
    beController: "vitoan-be/controllers/rewardController.js & adminManageController.js",
    models: "Reward, RewardRedemption, User, Notification",
    teacherQ: "Nút từ chối đơn đổi quà nằm ở dòng nào? Cơ chế hoàn lại ngọc chạy ở dòng nào trong BE?",
    teacherA: "Nút Duyệt / Từ chối nằm ở dòng 95-105 AdminRedemptionsPage.jsx, gọi handleUpdate dòng 48 -> adminStatsService.updateRedemption (dòng 207 services.js) -> Route dòng 20 adminStatsRoutes.js -> Controller updateRedemption dòng 121 adminManageController.js. Tại dòng 132-136, nếu status === 'rejected', controller chạy User.findByIdAndUpdate(item.student, { $inc: { points: item.pointsSpent } }) để hoàn đúng số ngọc đã trừ.",
    steps: [
      {
        buttonName: "Nút '+ Thêm quà mới' (AdminRewardsPage)",
        uiButtonLine: "AdminRewardsPage.jsx: 110",
        examinerPrompt: "Admin thêm quà vào kho thì lưu những thông tin gì vào MongoDB?",
        feFile: "AdminRewardsPage.jsx",
        feHandler: "saveReward(e) -> rewardService.create(form)",
        feHandlerLine: "AdminRewardsPage.jsx: 45-62",
        apiCall: "rewardService.create(payload) -> POST /api/rewards",
        apiLine: "services.js: 115",
        beRoute: "rewardRoutes.js: router.post('/', ...)",
        beRouteLine: "rewardRoutes.js: 8",
        beController: "rewardController.js -> create(req, res)",
        beControllerLine: "rewardController.js: 156",
        middleware: "protect, authorize('Manager')",
        collection: "rewards",
        dbQuery: "Reward.create(req.body)",
        dbQueryLine: "rewardController.js: 158",
        dbFields: "name, pointsRequired, stock, imageUrl, category, isActive",
        renderUi: "Render Card phần quà trong kho quà -> học sinh vào mục Đổi điểm sẽ thấy ngay.",
      },
      {
        buttonName: "Nút 'Từ chối & Hoàn ngọc' (AdminRedemptionsPage)",
        uiButtonLine: "AdminRedemptionsPage.jsx: 102",
        examinerPrompt: "Bấm Từ chối đơn đổi quà ở đâu trong code? Cơ chế hoàn điểm chạy ở dòng nào?",
        feFile: "AdminRedemptionsPage.jsx",
        feHandler: "handleUpdate(id, 'rejected', note) -> adminStatsService.updateRedemption()",
        feHandlerLine: "AdminRedemptionsPage.jsx: 48-68",
        apiCall: "adminStatsService.updateRedemption(id, payload) -> PATCH /api/admin/redemptions/:id",
        apiLine: "services.js: 207",
        beRoute: "adminStatsRoutes.js: router.patch('/redemptions/:id', ...)",
        beRouteLine: "adminStatsRoutes.js: 20",
        beController: "adminManageController.js -> updateRedemption(req, res)",
        beControllerLine: "adminManageController.js: 121",
        middleware: "protect, authorize('Manager')",
        collection: "rewardredemptions, users, notifications",
        dbQuery: "User.findByIdAndUpdate(item.student, { $inc: { points: item.pointsSpent } })",
        dbQueryLine: "adminManageController.js: 132-136",
        dbFields: "status: 'rejected', note, pointsSpent, points",
        renderUi: "Hàng đổi quà đổi trạng thái sang Badge đỏ 'Từ chối' kèm ghi chú lý do, tài khoản học sinh nhận lại đúng số ngọc.",
      },
    ],
  },

  // 11. BÁO CÁO HỌC TẬP
  {
    title: "11. UI BÁO CÁO HỌC TẬP & PHÁT HIỆN LỖ HỔNG KIẾN THỨC",
    url: "/admin/bao-cao",
    feMain: "vitoan-fe/src/pages/admin/AdminReportPage.jsx",
    beRoute: "vitoan-be/routes/adminStatsRoutes.js",
    beController: "vitoan-be/controllers/adminReportController.js",
    models: "Attempt, TestAttempt, User, Lesson",
    teacherQ: "Thuật toán lọc bài học cả lớp hay sai nằm ở dòng nào trong Backend? Click xem chi tiết học sinh chạy code gì?",
    teacherA: "Backend chạy ở hàm classReport dòng 13 adminReportController.js. Tại dòng 40-44 chạy Aggregation gom nhóm theo lesson và lọc total >= 20 câu. Tại dòng 84 lọc wrongPercent >= 30% và lấy top 8 bài sai nhiều nhất. Khi click vào học sinh (dòng 170 AdminReportPage.jsx), component StudentDetail (dòng 21) gọi studentReport dòng 95 adminReportController.js để phân tích weakKnowledge.",
    steps: [
      {
        buttonName: "Bộ lọc Khối Lớp (Pill tabs)",
        uiButtonLine: "AdminReportPage.jsx: 93-99",
        examinerPrompt: "Màn hình Báo cáo chạy bao nhiêu luồng tổng hợp dữ liệu khi chọn 1 Lớp?",
        feFile: "AdminReportPage.jsx",
        feHandler: "setGrade(g._id) -> adminStatsService.report({ grade })",
        feHandlerLine: "AdminReportPage.jsx: 74-80",
        apiCall: "adminStatsService.report(params) -> GET /api/admin/report",
        apiLine: "services.js: 198",
        beRoute: "adminStatsRoutes.js: router.get('/report', ...)",
        beRouteLine: "adminStatsRoutes.js: 12",
        beController: "adminReportController.js -> classReport(req, res)",
        beControllerLine: "adminReportController.js: 13",
        middleware: "protect, authorize('Manager')",
        collection: "attempts, testattempts, users, lessons",
        dbQuery: "Promise.all([ Attempt.aggregate, Attempt.aggregate(passed), TestAttempt.aggregate, Attempt.aggregate(weakRows) ])",
        dbQueryLine: "adminReportController.js: 20-45",
        dbFields: "student, lesson, score, totalQuestions, createdAt",
        renderUi: "Render 3 Thẻ số liệu [dòng 117-126], Box cảnh báo 'Bài học cả lớp hay sai' [dòng 129-151] và Bảng danh sách học sinh [dòng 153-190].",
      },
      {
        buttonName: "Click dòng học sinh -> Xem chi tiết (StudentDetail)",
        uiButtonLine: "AdminReportPage.jsx: 170",
        examinerPrompt: "Bấm vào 1 học sinh thì code nào mở ra nhận xét tự động và các bài em hay sai?",
        feFile: "AdminReportPage.jsx (component StudentDetail)",
        feHandler: "useEffect(() => { adminStatsService.studentReport(id)... }, [id])",
        feHandlerLine: "AdminReportPage.jsx: 23-25",
        apiCall: "adminStatsService.studentReport(id) -> GET /api/admin/report/student/:id",
        apiLine: "services.js: 199",
        beRoute: "adminStatsRoutes.js: router.get('/report/student/:id', ...)",
        beRouteLine: "adminStatsRoutes.js: 13",
        beController: "adminReportController.js -> studentReport(req, res)",
        beControllerLine: "adminReportController.js: 95",
        middleware: "protect, authorize('Manager')",
        collection: "attempts, testattempts",
        dbQuery: "weakKnowledge([...attempts, ...testAttempts], {})",
        dbQueryLine: "adminReportController.js: 103",
        dbFields: "answers (mảng câu trả lời chi tiết)",
        renderUi: "Bung Accordion ngay dưới dòng học sinh: Nhận xét tự động từ hệ thống và danh sách bài học em hay sai kèm % sai.",
      },
    ],
  },

  // 12. QUẢN LÝ TÀI KHOẢN
  {
    title: "12. UI QUẢN LÝ TÀI KHOẢN & PHÂN QUYỀN RBAC",
    url: "/admin/tai-khoan",
    feMain: "vitoan-fe/src/pages/admin/AdminAccountsPage.jsx",
    beRoute: "vitoan-be/routes/userRoutes.js",
    beController: "vitoan-be/controllers/userController.js",
    models: "User, LessonProgress, Grade",
    teacherQ: "Hàm tạo tài khoản và tự sinh username nằm ở dòng nào? Hàm khóa tài khoản nằm ở đâu?",
    teacherA: "Hàm tạo tài khoản submit ở dòng 87 handleSubmit AdminAccountsPage.jsx gọi userService.create (dòng 64 services.js) -> Route dòng 16 userRoutes.js -> Controller create dòng 111 userController.js. Tại dòng 142 gọi generateUsernameBase (dòng 102) tự sinh username không dấu. Hàm khóa tài khoản ở dòng 105 handleStatusChange -> Route dòng 18 userRoutes.js -> Controller updateStatus dòng 261 userController.js.",
    steps: [
      {
        buttonName: "Nút '+ Tạo tài khoản mới'",
        uiButtonLine: "AdminAccountsPage.jsx: 126",
        examinerPrompt: "Khi Admin tạo tài khoản mà không điền username thì hệ thống xử lý thế nào?",
        feFile: "AdminAccountsPage.jsx",
        feHandler: "handleSubmit(e) -> userService.create(form)",
        feHandlerLine: "AdminAccountsPage.jsx: 87-103",
        apiCall: "userService.create(payload) -> POST /api/users",
        apiLine: "services.js: 64",
        beRoute: "userRoutes.js: router.post('/', ...)",
        beRouteLine: "userRoutes.js: 16",
        beController: "userController.js -> create(req, res)",
        beControllerLine: "userController.js: 111",
        middleware: "protect, authorize('Manager')",
        collection: "users",
        dbQuery: "generateUsernameBase(fullName) dòng 102 -> User.create(req.body) dòng 158",
        dbQueryLine: "userController.js: 142-169",
        dbFields: "fullName, username (unique), password (bcrypt), role, grade, phone, email, status: 'active'",
        renderUi: "Đóng form, hiển thị thông báo xanh 'Đã tạo tài khoản @username' [dòng 96], tải lại danh sách tài khoản.",
      },
      {
        buttonName: "Dropdown 'Đổi trạng thái' (Active/Lock)",
        uiButtonLine: "AdminAccountsPage.jsx: 369-380",
        examinerPrompt: "Khóa tài khoản ở dòng nào? Nếu Admin tự khóa chính mình thì code chặn ở đâu?",
        feFile: "AdminAccountsPage.jsx",
        feHandler: "handleStatusChange(account, status) -> userService.updateStatus()",
        feHandlerLine: "AdminAccountsPage.jsx: 105-118",
        apiCall: "userService.updateStatus(id, status) -> PUT /api/users/:id/status",
        apiLine: "services.js: 67",
        beRoute: "userRoutes.js: router.put('/:id/status', ...)",
        beRouteLine: "userRoutes.js: 18",
        beController: "userController.js -> updateStatus(req, res)",
        beControllerLine: "userController.js: 261",
        middleware: "protect, authorize('Manager')",
        collection: "users",
        dbQuery: "if (req.params.id === req.user._id && status !== 'active') return 400; User.findByIdAndUpdate(req.params.id, { status })",
        dbQueryLine: "userController.js: 267-276",
        dbFields: "status ('active'|'suspended'|'disabled')",
        renderUi: "Đổi màu badge trạng thái (Xanh = Hoạt động, Vàng = Tạm khoá, Đỏ = Vô hiệu hoá). Tài khoản bị khóa sẽ bị chặn đăng nhập.",
      },
      {
        buttonName: "Chức năng 'Tick bài đã học' (StudentLessonTicks)",
        uiButtonLine: "AdminAccountsPage.jsx: 270",
        examinerPrompt: "Chức năng StudentLessonTicks chạy ở dòng nào trong BE? Dùng phương thức gì của Mongoose?",
        feFile: "StudentLessonTicks.jsx",
        feHandler: "saveTicks() -> userService.setLessonProgress(studentId, { lessonIds, completed: true })",
        feHandlerLine: "StudentLessonTicks.jsx: 45-60",
        apiCall: "userService.setLessonProgress() -> PUT /api/users/:id/lessons",
        apiLine: "services.js: 71",
        beRoute: "userRoutes.js: router.put('/:id/lessons', ...)",
        beRouteLine: "userRoutes.js: 14",
        beController: "userController.js -> setLessonProgress(req, res)",
        beControllerLine: "userController.js: 320",
        middleware: "protect, authorize('Manager')",
        collection: "lessonprogresses",
        dbQuery: "LessonProgress.bulkWrite(valid.map(lesson => ({ updateOne: { filter: { student, lesson }, update: { $set: { adminCompleted: true } }, upsert: true } })))",
        dbQueryLine: "userController.js: 330-338",
        dbFields: "student, lesson, adminCompleted (Boolean)",
        renderUi: "Checkbox bài học tick xanh -> Học sinh được tính là Đã học bài đó, mở khóa ngay các bài tiếp theo.",
      },
    ],
  },

  // 13. LỚP & MÔN HỌC
  {
    title: "13. UI QUẢN LÝ LỚP & MÔN HỌC (CATALOG)",
    url: "/admin/lop-mon",
    feMain: "vitoan-fe/src/pages/admin/AdminCatalogPage.jsx",
    beRoute: "vitoan-be/routes/gradeRoutes.js & subjectRoutes.js & adminStatsRoutes.js",
    beController: "vitoan-be/controllers/gradeController.js & subjectController.js & adminManageController.js",
    models: "Grade, Subject, Chapter, Lesson, User",
    teacherQ: "Nút ẩn lớp và xóa lớp nằm ở đâu trong code? Chặn xóa lớp có chương ở dòng nào?",
    teacherA: "Nút ẩn/hiện lớp (icon con mắt) ở dòng 95 AdminCatalogPage.jsx, gọi togglePublish dòng 55 -> PUT /api/grades/:id -> gradeController.update dòng 24. Nút xóa lớp ở dòng 99 gọi remove dòng 64 -> DELETE /api/grades/:id -> gradeController.remove dòng 34. Dòng 36 kiểm tra Chapter.countDocuments({ grade }) nếu > 0 sẽ chặn xóa và trả về thông báo hướng dẫn ẩn lớp thay vì xóa.",
    steps: [
      {
        buttonName: "Nút 'Ẩn / Hiện Lớp' (Icon con mắt)",
        uiButtonLine: "AdminCatalogPage.jsx: 95",
        examinerPrompt: "Bấm icon con mắt để ẩn lớp thì code FE và BE chạy ở dòng nào?",
        feFile: "AdminCatalogPage.jsx",
        feHandler: "togglePublish(g) -> gradeService.update(g._id, { isPublished: !g.isPublished })",
        feHandlerLine: "AdminCatalogPage.jsx: 55-62",
        apiCall: "gradeService.update(id, payload) -> PUT /api/grades/:id",
        apiLine: "services.js: 19",
        beRoute: "gradeRoutes.js: router.put('/:id', ...)",
        beRouteLine: "gradeRoutes.js: 9",
        beController: "gradeController.js -> update(req, res)",
        beControllerLine: "gradeController.js: 24",
        middleware: "protect, authorize('Manager')",
        collection: "grades",
        dbQuery: "Grade.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' })",
        dbQueryLine: "gradeController.js: 26",
        dbFields: "isPublished (Boolean)",
        renderUi: "Đổi Badge sang 'Đang ẩn' -> Học sinh và khách truy cập trang chọn lớp sẽ không thấy lớp này nữa.",
      },
      {
        buttonName: "Nút 'Xoá lớp' (Kiểm tra ràng buộc)",
        uiButtonLine: "AdminCatalogPage.jsx: 99",
        examinerPrompt: "Nếu cố tình bấm Xoá lớp đang có chương thì Backend phản hồi ở dòng nào?",
        feFile: "AdminCatalogPage.jsx",
        feHandler: "remove('grade', g) -> gradeService.remove(g._id)",
        feHandlerLine: "AdminCatalogPage.jsx: 64-73",
        apiCall: "gradeService.remove(id) -> DELETE /api/grades/:id",
        apiLine: "services.js: 20",
        beRoute: "gradeRoutes.js: router.delete('/:id', ...)",
        beRouteLine: "gradeRoutes.js: 10",
        beController: "gradeController.js -> remove(req, res)",
        beControllerLine: "gradeController.js: 34",
        middleware: "protect, authorize('Manager')",
        collection: "grades & chapters",
        dbQuery: "const used = await Chapter.countDocuments({ grade: req.params.id }); if (used) return 400;",
        dbQueryLine: "gradeController.js: 36-37",
        dbFields: "_id, grade",
        renderUi: "Hiển thị hộp thoại cảnh báo lỗi màu đỏ của DialogContext -> Chặn hoàn toàn việc xoá nhầm dữ liệu.",
      },
    ],
  },

  // 14. TIN TỨC
  {
    title: "14. UI QUẢN LÝ TIN TỨC & BÀI VIẾT GIÁO DỤC",
    url: "/admin/tin-tuc",
    feMain: "vitoan-fe/src/pages/admin/AdminNewsPage.jsx",
    beRoute: "vitoan-be/routes/articleRoutes.js",
    beController: "vitoan-be/controllers/articleController.js",
    models: "Article, User",
    teacherQ: "Hàm thêm bài viết và ghim bài viết nổi bật nằm ở dòng nào trong FE và BE?",
    teacherA: "Hàm submit bài viết ở dòng 30 ArticleForm trong AdminNewsPage.jsx -> articleService.create (dòng 230 services.js) -> Route dòng 8 articleRoutes.js -> Controller create dòng 68 articleController.js -> Article.create dòng 70. Nút ghim bài viết nổi bật ở dòng 280 gọi toggleFeatured -> PUT /api/articles/:id -> Controller update dòng 78 cập nhật isFeatured (Boolean).",
    steps: [
      {
        buttonName: "Nút '+ Thêm bài viết'",
        uiButtonLine: "AdminNewsPage.jsx: 175",
        examinerPrompt: "Thêm bài viết mới thì form nhập những gì và lưu vào bảng nào?",
        feFile: "AdminNewsPage.jsx (component ArticleForm)",
        feHandler: "submit(e) -> articleService.create(form)",
        feHandlerLine: "AdminNewsPage.jsx: 30-43",
        apiCall: "articleService.create(payload) -> POST /api/articles",
        apiLine: "services.js: 230",
        beRoute: "articleRoutes.js: router.post('/', ...)",
        beRouteLine: "articleRoutes.js: 8",
        beController: "articleController.js -> create(req, res)",
        beControllerLine: "articleController.js: 68",
        middleware: "protect, authorize('Manager')",
        collection: "articles",
        dbQuery: "Article.create({ ...req.body, author: req.user._id })",
        dbQueryLine: "articleController.js: 70",
        dbFields: "title, slug, summary, content, imageUrl, category, isPublished, isFeatured, author",
        renderUi: "Đóng modal form -> nạp lại danh sách bài viết -> hiển thị bài viết mới kèm ảnh thumbnail.",
      },
      {
        buttonName: "Nút 'Ghim nổi bật' (Icon ngôi sao)",
        uiButtonLine: "AdminNewsPage.jsx: 280",
        examinerPrompt: "Bấm icon ngôi sao ở đâu trong code? DB cập nhật trường nào?",
        feFile: "AdminNewsPage.jsx",
        feHandler: "toggleFeatured(art) -> articleService.update(art._id, { isFeatured: !art.isFeatured })",
        feHandlerLine: "AdminNewsPage.jsx: 185-195",
        apiCall: "articleService.update(id, payload) -> PUT /api/articles/:id",
        apiLine: "services.js: 231",
        beRoute: "articleRoutes.js: router.put('/:id', ...)",
        beRouteLine: "articleRoutes.js: 9",
        beController: "articleController.js -> update(req, res)",
        beControllerLine: "articleController.js: 78",
        middleware: "protect, authorize('Manager')",
        collection: "articles",
        dbQuery: "Article.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' })",
        dbQueryLine: "articleController.js: 80",
        dbFields: "isFeatured (Boolean)",
        renderUi: "Ngôi sao chuyển sang màu vàng kim -> Bài viết được ghim lên đầu Carousel trang chủ của học sinh.",
      },
    ],
  },

  // 15. BÌNH LUẬN
  {
    title: "15. UI KIỂM DUYỆT BÌNH LUẬN HỌC SINH",
    url: "/admin/binh-luan",
    feMain: "vitoan-fe/src/pages/admin/AdminCommentsPage.jsx",
    beRoute: "vitoan-be/routes/adminStatsRoutes.js",
    beController: "vitoan-be/controllers/adminManageController.js",
    models: "Comment, User, Lesson",
    teacherQ: "Hàm xóa nhiều bình luận vi phạm nằm ở dòng nào trong FE và BE?",
    teacherA: "Hàm del(ids) ở dòng 39 AdminCommentsPage.jsx, nút 'Xóa X đã chọn' ở dòng 52. Gọi adminStatsService.deleteComments (dòng 205 services.js) -> Route dòng 18 adminStatsRoutes.js -> Controller bulkDeleteComments dòng 80 adminManageController.js -> Chạy Comment.deleteMany({ _id: { $in: req.body.ids } }) ở dòng 84.",
    steps: [
      {
        buttonName: "Nút 'Xoá X bình luận đã chọn'",
        uiButtonLine: "AdminCommentsPage.jsx: 52",
        examinerPrompt: "Bấm xóa nhiều bình luận thì gửi request ở đâu và xử lý ở dòng nào?",
        feFile: "AdminCommentsPage.jsx",
        feHandler: "del(ids) -> adminStatsService.deleteComments(ids)",
        feHandlerLine: "AdminCommentsPage.jsx: 39-44",
        apiCall: "adminStatsService.deleteComments(ids) -> POST /api/admin/comments/bulk-delete",
        apiLine: "services.js: 205",
        beRoute: "adminStatsRoutes.js: router.post('/comments/bulk-delete', ...)",
        beRouteLine: "adminStatsRoutes.js: 18",
        beController: "adminManageController.js -> bulkDeleteComments(req, res)",
        beControllerLine: "adminManageController.js: 80",
        middleware: "protect, authorize('Manager')",
        collection: "comments",
        dbQuery: "Comment.deleteMany({ _id: { $in: req.body.ids } })",
        dbQueryLine: "adminManageController.js: 84",
        dbFields: "_id",
        renderUi: "Xoá bình luận khỏi state -> bình luận biến mất khỏi giao diện bài học của học sinh.",
      },
    ],
  },

  // 16. PHÁT SÓNG THÔNG BÁO
  {
    title: "16. UI PHÁT SÓNG THÔNG BÁO CHUNG (BROADCAST)",
    url: "/admin/thong-bao",
    feMain: "vitoan-fe/src/pages/admin/AdminBroadcastPage.jsx",
    beRoute: "vitoan-be/routes/adminStatsRoutes.js",
    beController: "vitoan-be/controllers/adminManageController.js",
    models: "Broadcast, Notification, User",
    teacherQ: "Nút gửi thông báo nằm ở dòng nào? Hàm tạo hàng loạt thông báo cho học sinh chạy ở dòng nào trong BE?",
    teacherA: "Nút 'Gửi ngay' ở dòng 85 AdminBroadcastPage.jsx, submit qua hàm send dòng 35 -> adminStatsService.sendBroadcast (dòng 209 services.js) -> Route dòng 22 adminStatsRoutes.js -> Controller sendBroadcast dòng 157 adminManageController.js. Tại dòng 165 chạy Broadcast.create; dòng 172 chạy Notification.insertMany để tạo đồng loạt thông báo cho toàn bộ học sinh.",
    steps: [
      {
        buttonName: "Nút 'Gửi ngay' (Phát sóng thông báo)",
        uiButtonLine: "AdminBroadcastPage.jsx: 85",
        examinerPrompt: "Bấm Gửi ngay thì code nào chạy và lưu thông báo vào những bảng nào?",
        feFile: "AdminBroadcastPage.jsx",
        feHandler: "send(e) -> adminStatsService.sendBroadcast(form)",
        feHandlerLine: "AdminBroadcastPage.jsx: 35-53",
        apiCall: "adminStatsService.sendBroadcast(payload) -> POST /api/admin/broadcasts",
        apiLine: "services.js: 209",
        beRoute: "adminStatsRoutes.js: router.post('/broadcasts', ...)",
        beRouteLine: "adminStatsRoutes.js: 22",
        beController: "adminManageController.js -> sendBroadcast(req, res)",
        beControllerLine: "adminManageController.js: 157",
        middleware: "protect, authorize('Manager')",
        collection: "broadcasts, users, notifications",
        dbQuery: "Broadcast.create dòng 165 -> Notification.insertMany(docs) dòng 172",
        dbQueryLine: "adminManageController.js: 165-175",
        dbFields: "title, body, icon, link, grade, sender, user (học sinh nhận), isRead: false",
        renderUi: "Hiện thông báo alert 'Đã gửi tới X học sinh' [dòng 45] -> Xóa form -> Cập nhật lịch sử đã gửi ở cột phải.",
      },
    ],
  },

  // 17. ĐẤU TRƯỜNG TRI THỨC
  {
    title: "17. UI ĐẤU TRƯỜNG TRI THỨC (ARENA DASHBOARD)",
    url: "/admin/dau-truong",
    feMain: "vitoan-fe/src/pages/admin/AdminArenaPage.jsx",
    beRoute: "vitoan-be/routes/adminStatsRoutes.js",
    beController: "vitoan-be/controllers/adminManageController.js",
    models: "ArenaRun, ArenaChallenge, User",
    teacherQ: "Trang Đấu trường Admin lấy số liệu ở dòng nào trong FE và BE?",
    teacherA: "Frontend chạy useEffect ở dòng 20 AdminArenaPage.jsx gọi adminStatsService.arena() (dòng 210 services.js) -> Route dòng 23 adminStatsRoutes.js -> Controller arenaOverview dòng 204 adminManageController.js. Controller chạy Promise.all truy vấn ArenaRun (lượt thi 7 ngày) và ArenaChallenge (thách đấu 1vs1) và trả về data cho frontend.",
    steps: [
      {
        buttonName: "Load trang tự động (useEffect)",
        uiButtonLine: "AdminArenaPage.jsx: 20-22",
        examinerPrompt: "Trang này gọi API nào để lấy top điểm tuần và danh sách thách đấu?",
        feFile: "AdminArenaPage.jsx",
        feHandler: "useEffect(() => { adminStatsService.arena().then(...) }, [])",
        feHandlerLine: "AdminArenaPage.jsx: 20",
        apiCall: "adminStatsService.arena() -> GET /api/admin/arena",
        apiLine: "services.js: 210",
        beRoute: "adminStatsRoutes.js: router.get('/arena', ...)",
        beRouteLine: "adminStatsRoutes.js: 23",
        beController: "adminManageController.js -> arenaOverview(req, res)",
        beControllerLine: "adminManageController.js: 204",
        middleware: "protect, authorize('Manager')",
        collection: "arenaruns, arenachallenges, users",
        dbQuery: "Promise.all([ ArenaRun.countDocuments, ArenaRun.distinct, ArenaRun.aggregate(top), ArenaChallenge.find ])",
        dbQueryLine: "adminManageController.js: 206-218",
        dbFields: "student, score, timeSpent, creator, opponent, status, winner",
        renderUi: "Render 4 Card thống kê + Danh sách Top 10 học sinh dẫn đầu tuần + Danh sách các trận thách đấu gần đây.",
      },
    ],
  },
];

// ==================== TẠO FILE WORD ====================
async function generateDocx() {
  console.log("Generating Enhanced Word Document with Exact Line Numbers...");

  const children = [];

  // Trang Bìa / Tiêu đề
  children.push(pTitle("CẨM NANG VẤN ĐÁP BẢO VỆ KHÓA LUẬN (BẢN TRUY VẾT DÒNG CODE)"));
  children.push(pSubtitle("PHÂN HỆ QUẢN TRỊ (ADMIN) - HỆ THỐNG GIÁO DỤC TRỰC TUYẾN VITOAN"));
  children.push(
    pMeta(
      "Tài liệu truy vết chi tiết từng nút bấm kèm SỐ DÒNG CODE CHÍNH XÁC:\nUI Nút bấm [Dòng FE] -> Hàm Handler [Dòng FE] -> Hàm API [Dòng services.js] -> Route [Dòng BE] -> Controller [Dòng BE] -> Lệnh Mongoose DB [Dòng BE]\nĐược xây dựng phục vụ kỳ thi bảo vệ Khóa luận tốt nghiệp Đại học"
    )
  );

  // Khung lưu ý vàng
  children.push(
    createQuestionCallout(
      "Em hãy chỉ cho cô xem nút này bấm ở dòng nào trong code, khi nhập liệu xong bấm Lưu thì code nhận ở dòng nào, chạy qua route nào và lưu vào bảng nào trong MongoDB ở dòng nào?",
      "Thưa cô, tài liệu này đã chỉ ra chính xác số dòng code của từng nút bấm trên giao diện, hàm xử lý sự kiện trong React component, hàm gọi Axios trong services.js, dòng định nghĩa Express Route, dòng hàm Controller xử lý logic và dòng lệnh truy vấn Mongoose Model vào MongoDB. Khi cô chỉ vào bất kỳ nút nào, em có thể mở file và nhảy trực tiếp đến dòng code trong chưa đầy 5 giây!"
    )
  );

  children.push(new Paragraph({ spacing: { before: 180, after: 180 } }));

  // Lặp qua từng module
  modules.forEach((mod, index) => {
    // Ngắt trang giữa mỗi module
    if (index > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    // Tiêu đề Module
    children.push(pHeading1(mod.title));

    // Thông tin file & đường dẫn
    children.push(pBullet("🌐 Đường dẫn URL (Route):", mod.url, COLOR_ACCENT));
    children.push(pBullet("📁 Frontend Component:", mod.feMain, "0F172A"));
    children.push(pBullet("⚙️ Backend Route & Controller:", `${mod.beRoute} -> ${mod.beController}`, "0F172A"));
    children.push(pBullet("📦 Mongoose Models liên quan:", mod.models, COLOR_SUCCESS));

    children.push(new Paragraph({ spacing: { before: 100, after: 100 } }));

    // Box câu hỏi hội đồng
    children.push(createQuestionCallout(mod.teacherQ, mod.teacherA));

    children.push(pHeading2("BẢNG TRUY VẾT CHI TIẾT TỪNG NÚT BẤM KÈM SỐ DÒNG CODE CHÍNH XÁC:"));

    // Bảng chi tiết từng nút bấm
    children.push(createStepTable(mod.steps));

    children.push(new Paragraph({ spacing: { before: 140, after: 140 } }));
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1000,
              bottom: 1000,
              left: 1200,
              right: 1200,
            },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPathV2 = path.join("e:\\KLTN\\vitoan", "CAM_NANG_VAN_DAP_ADMIN_VITOAN_V2.docx");
  fs.writeFileSync(outputPathV2, buffer);

  const outputPath = path.join("e:\\KLTN\\vitoan", "CAM_NANG_VAN_DAP_ADMIN_VITOAN.docx");
  try {
    fs.writeFileSync(outputPath, buffer);
  } catch (e) {
    console.log("File CAM_NANG_VAN_DAP_ADMIN_VITOAN.docx is currently open in Word, saved as CAM_NANG_VAN_DAP_ADMIN_VITOAN_V2.docx");
  }

  // Copy sang artifacts
  const artifactPath = path.join(
    "C:\\Users\\Phat Tai\\.gemini\\antigravity\\brain\\cbb06702-0172-46e8-b03e-23d88e0b4b46",
    "CAM_NANG_VAN_DAP_ADMIN_VITOAN_V2.docx"
  );
  fs.writeFileSync(artifactPath, buffer);

  console.log(`Successfully generated enhanced document at: ${outputPathV2} (${buffer.length} bytes)`);
}

generateDocx().catch((err) => {
  console.error("Error generating docx:", err);
  process.exit(1);
});
