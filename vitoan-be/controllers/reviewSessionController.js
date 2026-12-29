// Controller ôn lại câu sai: nhận request → gọi reviewService → trả JSON.
const reviewService = require("../services/reviewService");
const handle = require("../utils/asyncHandler");

// GET /practice-review/summary?subject=...
const summary = handle(async (req, res) =>
  res.json({ success: true, data: await reviewService.summary(req.user._id, req.query?.subject) })
);
// GET /practice-review/lesson/:lessonId/mistakes – danh sách câu sai cũ của 1 bài học
const lessonMistakes = handle(async (req, res) =>
  res.json({ success: true, data: await reviewService.lessonMistakes(req.user._id, req.params.lessonId) })
);
// POST /practice-review/session – sinh 3 / 5 / 10 câu hỏi tương tự tạm thời (đa dạng dạng câu hỏi)
const session = handle(async (req, res) =>
  res.json({
    success: true,
    data: await reviewService.startSession(req.user._id, {
      lesson: req.body?.lesson,
      subject: req.body?.subject,
      sourceQuestion: req.body?.sourceQuestion,
      count: req.body?.count,
      diverseTypes: req.body?.diverseTypes,
    }),
  })
);
// POST /practice-review/hint – gợi ý AI cho câu hỏi tương tự hiện tại
const hint = handle(async (req, res) =>
  res.json({ success: true, data: await reviewService.getVariantHint(req.user._id, req.body?.variantId) })
);
// POST /practice-review/answer
const answer = handle(async (req, res) => res.json({ success: true, data: await reviewService.answer(req.user._id, req.body) }));

module.exports = { summary, lessonMistakes, session, hint, answer };
