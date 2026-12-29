import axiosClient from "./axiosClient";
import { API_BASE } from "../lib/assetUrl.js";

export const authService = {
  register: (payload) => axiosClient.post("/auth/register", payload),
  verifyRegisterCode: (payload) => axiosClient.post("/auth/verify-register", payload),
  resendRegister: (username) => axiosClient.post("/auth/resend-register", { username }),
  forgotPassword: (identifier) => axiosClient.post("/auth/forgot-password", { identifier }),
  verifyResetCode: (payload) => axiosClient.post("/auth/verify-reset-code", payload),
  resetPassword: (payload) => axiosClient.post("/auth/reset-password", payload),
  setGrade: (grade) => axiosClient.post("/auth/grade", { grade }),
  updateProfile: (payload) => axiosClient.put("/auth/profile", payload),
  updatePreferences: (payload) => axiosClient.put("/auth/preferences", payload),
  changePassword: (payload) => axiosClient.put("/auth/change-password", payload),
};

export const gradeService = {
  list: () => axiosClient.get("/grades"),
  create: (payload) => axiosClient.post("/grades", payload),
  update: (id, payload) => axiosClient.put(`/grades/${id}`, payload),
  remove: (id) => axiosClient.delete(`/grades/${id}`),
};

const toanFirst = (a, b) => (a?.slug === "toan" ? -1 : b?.slug === "toan" ? 1 : 0);

export const subjectService = {
  list: () =>
    axiosClient.get("/subjects").then((res) => (Array.isArray(res?.data) ? { ...res, data: [...res.data].sort(toanFirst) } : res)),
  create: (payload) => axiosClient.post("/subjects", payload),
  update: (id, payload) => axiosClient.put(`/subjects/${id}`, payload),
  remove: (id) => axiosClient.delete(`/subjects/${id}`),
};

export const chapterService = {
  list: (params) => axiosClient.get("/chapters", { params }),
  create: (payload) => axiosClient.post("/chapters", payload),
  update: (id, payload) => axiosClient.put(`/chapters/${id}`, payload),
  remove: (id) => axiosClient.delete(`/chapters/${id}`),
};

export const lessonService = {
  list: (params) => axiosClient.get("/lessons", { params }),
  getOne: (id, params) => axiosClient.get(`/lessons/${id}`, { params }),
  create: (payload) => axiosClient.post("/lessons", payload),
  update: (id, payload) => axiosClient.put(`/lessons/${id}`, payload),
  remove: (id) => axiosClient.delete(`/lessons/${id}`),
  toggleLike: (id) => axiosClient.post(`/lessons/${id}/like`),
  exportRows: (params) => axiosClient.get("/lessons/export", { params, timeout: 60000 }),
  importRows: (payload) => axiosClient.post("/lessons/import", payload, { timeout: 120000 }),
};

export const questionService = {
  list: (params) => axiosClient.get("/questions", { params }),
  listByLesson: (lessonId) => axiosClient.get(`/questions/lesson/${lessonId}`),
  checkAnswer: (id, payload) => axiosClient.post(`/questions/${id}/check`, payload),
  getHint: (id) => axiosClient.post(`/questions/${id}/hint`),
  aiGenerate: (payload) => axiosClient.post("/questions/ai-generate", payload),
  importMany: (questions) => axiosClient.post("/questions/import", { questions }, { timeout: 60000 }),
  create: (payload) => axiosClient.post("/questions", payload),
  update: (id, payload) => axiosClient.put(`/questions/${id}`, payload),
  remove: (id) => axiosClient.delete(`/questions/${id}`),
  tree: (params) => axiosClient.get("/questions/tree", { params }),
  bulk: (payload) => axiosClient.post("/questions/bulk", payload),
  exportAll: (params) => axiosClient.get("/questions/export", { params, timeout: 120000 }),
};

export const userService = {
  listStudents: () => axiosClient.get("/users/students"),
  list: (params) => axiosClient.get("/users", { params }),
  myRoles: () => axiosClient.get("/users/roles/mine"),
  getOne: (id) => axiosClient.get(`/users/${id}`),
  create: (payload) => axiosClient.post("/users", payload),
  update: (id, payload) => axiosClient.put(`/users/${id}`, payload),
  lessonProgress: (id) => axiosClient.get(`/users/${id}/lessons`),
  setLessonProgress: (id, lessonIds, completed) => axiosClient.put(`/users/${id}/lessons`, { lessonIds, completed }),
  updateStatus: (id, status) => axiosClient.put(`/users/${id}/status`, { status }),
  leaderboard: (semester) => axiosClient.get("/users/leaderboard", { params: { semester } }),
  publicLeaderboard: (grade) => axiosClient.get("/users/leaderboard/public", { params: { grade } }),
  publicStats: () => axiosClient.get("/users/stats/public"),
};

export const reviewContentService = {
  list: (params) => axiosClient.get("/review-content", { params }),
  getByLesson: (lessonId) => axiosClient.get(`/review-content/lesson/${lessonId}`),
  aiGenerate: (payload) => axiosClient.post("/review-content/ai-generate", payload),
  create: (payload) => axiosClient.post("/review-content", payload),
  update: (id, payload) => axiosClient.put(`/review-content/${id}`, payload),
  remove: (id) => axiosClient.delete(`/review-content/${id}`),
};

export const badgeService = {
  list: () => axiosClient.get("/badges"),
  myBadges: () => axiosClient.get("/badges/me"),
  progress: () => axiosClient.get("/badges/progress"),
  create: (payload) => axiosClient.post("/badges", payload),
  update: (id, payload) => axiosClient.put(`/badges/${id}`, payload),
  remove: (id) => axiosClient.delete(`/badges/${id}`),
};

export const missionService = {
  list: () => axiosClient.get("/missions"),
  claim: (id) => axiosClient.post(`/missions/${id}/claim`),
  create: (payload) => axiosClient.post("/missions", payload),
  update: (id, payload) => axiosClient.put(`/missions/${id}`, payload),
  remove: (id) => axiosClient.delete(`/missions/${id}`),
};

export const checkinService = {
  status: () => axiosClient.get("/checkin"),
  checkIn: () => axiosClient.post("/checkin"),
};

export const rewardService = {
  list: () => axiosClient.get("/rewards"),
  myRedemptions: () => axiosClient.get("/rewards/me"),
  redeem: (id) => axiosClient.post(`/rewards/${id}/redeem`),
  inventory: () => axiosClient.get("/rewards/inventory"),
  equip: (type, rewardId) => axiosClient.post("/rewards/equip", { type, rewardId: rewardId || null }),
  create: (payload) => axiosClient.post("/rewards", payload),
  update: (id, payload) => axiosClient.put(`/rewards/${id}`, payload),
  remove: (id) => axiosClient.delete(`/rewards/${id}`),
};

export const chatService = {
  list: () => axiosClient.get("/conversations"),
  getOne: (id) => axiosClient.get(`/conversations/${id}`),
  send: (id, message) => axiosClient.post(id ? `/conversations/${id}/messages` : "/conversations", { message }),
  remove: (id) => axiosClient.delete(`/conversations/${id}`),
};

export const attemptService = {
  submit: (payload) => axiosClient.post("/attempts", payload),
  submitGuest: (payload) => axiosClient.post("/attempts/guest", payload),
  getOne: (id) => axiosClient.get(`/attempts/${id}`),
  aiReview: (id) => axiosClient.post(`/attempts/${id}/ai-review`),
  historyReview: () => axiosClient.get("/attempts/practice-summary/ai-review"),
  myHistory: () => axiosClient.get("/attempts/me"),
  practiceSummary: () => axiosClient.get("/attempts/practice-summary"),
  completedLessons: () => axiosClient.get("/attempts/completed-lessons"),
  lessonStatus: (chapter) => axiosClient.get("/attempts/lesson-status", { params: { chapter } }),
  stats: () => axiosClient.get("/attempts/stats"),
  weakKnowledge: (params) => axiosClient.get("/attempts/weak-knowledge", { params }),
  weakReview: (params) => axiosClient.get("/attempts/weak-knowledge/ai-review", { params, timeout: 60000 }),
  record: (params) => axiosClient.get("/attempts/record", { params }),
  getLearning: (lesson) => axiosClient.get("/attempts/learning", { params: { lesson } }),
  saveLearning: (payload) => axiosClient.put("/attempts/learning", payload),
  // Lưu khi trang sắp đóng (keepalive: request vẫn được gửi dù tab đã huỷ).
  saveLearningKeepalive: (payload) => {
    let token = null;
    try {
      token = JSON.parse(localStorage.getItem("vitoan_auth") || "null")?.accessToken;
    } catch {
      // bỏ qua
    }
    return fetch(`${API_BASE}/attempts/learning`, {
      method: "PUT",
      keepalive: true,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
    }).catch(() => {});
  },
  getProgress: (params) => axiosClient.get("/attempts/progress", { params }),
  saveProgress: (payload) => axiosClient.put("/attempts/progress", payload),
  clearProgress: (params) => axiosClient.delete("/attempts/progress", { params }),
  myProgressList: () => axiosClient.get("/attempts/progress/me"),
};

export const practiceSetService = {
  list: (params) => axiosClient.get("/practice-sets", { params }),
  listByLesson: (lessonId) => axiosClient.get(`/practice-sets/lesson/${lessonId}`),
  getOne: (id) => axiosClient.get(`/practice-sets/${id}`),
  create: (payload) => axiosClient.post("/practice-sets", payload),
  update: (id, payload) => axiosClient.put(`/practice-sets/${id}`, payload),
  remove: (id) => axiosClient.delete(`/practice-sets/${id}`),
  exportRows: (params) => axiosClient.get("/practice-sets/export", { params }),
  importRows: (payload) => axiosClient.post("/practice-sets/import", payload, { timeout: 120000 }),
};

export const testService = {
  list: (params) => axiosClient.get("/tests", { params }),
  getOne: (id) => axiosClient.get(`/tests/${id}`),
  create: (payload) => axiosClient.post("/tests", payload),
  update: (id, payload) => axiosClient.put(`/tests/${id}`, payload),
  remove: (id) => axiosClient.delete(`/tests/${id}`),
  duplicate: (id) => axiosClient.post(`/tests/${id}/duplicate`),
};

export const arenaService = {
  overview: (subject) => axiosClient.get("/arena/overview", { params: { subject } }),
  classmates: () => axiosClient.get("/arena/classmates"),
  startRun: (payload) => axiosClient.post("/arena/runs", payload),
  createChallenge: (payload) => axiosClient.post("/arena/challenges", payload),
  declineChallenge: (id) => axiosClient.post(`/arena/challenges/${id}/decline`),
  cancelChallenge: (id) => axiosClient.delete(`/arena/challenges/${id}`),
  answer: (runId, payload) => axiosClient.post(`/arena/runs/${runId}/answer`, payload),
  fifty: (runId, question) => axiosClient.post(`/arena/runs/${runId}/fifty`, { question }),
  finish: (runId) => axiosClient.post(`/arena/runs/${runId}/finish`),
  liveQueue: (subject) => axiosClient.post("/arena/live", { subject }),
  liveStatus: (id) => axiosClient.get(`/arena/live/${id}`),
  liveCancel: (id) => axiosClient.delete(`/arena/live/${id}`),
};

export const adminStatsService = {
  overview: () => axiosClient.get("/admin/stats"),
  report: (params) => axiosClient.get("/admin/report", { params }),
  studentReport: (id) => axiosClient.get(`/admin/report/student/${id}`),
  backup: () => axiosClient.get("/admin/backup"),
  restore: (payload) => axiosClient.post("/admin/restore", payload),
  lookup: (id) => axiosClient.get(`/admin/lookup/${encodeURIComponent(id)}`),
  catalog: () => axiosClient.get("/admin/catalog"),
  comments: (params) => axiosClient.get("/admin/comments", { params }),
  deleteComments: (ids) => axiosClient.post("/admin/comments/bulk-delete", { ids }),
  redemptions: (params) => axiosClient.get("/admin/redemptions", { params }),
  updateRedemption: (id, payload) => axiosClient.patch(`/admin/redemptions/${id}`, payload),
  broadcasts: () => axiosClient.get("/admin/broadcasts"),
  sendBroadcast: (payload) => axiosClient.post("/admin/broadcasts", payload),
  arena: () => axiosClient.get("/admin/arena"),
  arenaConfig: (payload) => axiosClient.put("/admin/arena/config", payload),
  arenaPool: (params) => axiosClient.get("/admin/arena/pool", { params }),
  arenaPoolQuestions: (lesson) => axiosClient.get("/admin/arena/pool/questions", { params: { lesson } }),
  arenaSample: (params) => axiosClient.get("/admin/arena/pool/sample", { params }),
  setArenaLessons: (ids, enabled) => axiosClient.put("/admin/arena/pool/lessons", { ids, enabled }),
  setArenaQuestion: (id, excluded) => axiosClient.put(`/admin/arena/pool/questions/${id}`, { excluded }),
};

export const commentService = {
  listByLesson: (lessonId, params) => axiosClient.get(`/comments/lesson/${lessonId}`, { params }),
  create: (payload) => axiosClient.post("/comments", payload),
  toggleLike: (id) => axiosClient.post(`/comments/${id}/like`),
  remove: (id) => axiosClient.delete(`/comments/${id}`),
};

export const testAttemptService = {
  submit: (payload) => axiosClient.post("/test-attempts", payload),
  getOne: (id) => axiosClient.get(`/test-attempts/${id}`),
  myHistory: (params) => axiosClient.get("/test-attempts/me", { params }),
  aiReview: (id) => axiosClient.post(`/test-attempts/${id}/ai-review`),
};

export const articleService = {
  list: (params) => axiosClient.get("/articles", { params }),
  getOne: (id) => axiosClient.get(`/articles/${id}`),
  create: (payload) => axiosClient.post("/articles", payload),
  update: (id, payload) => axiosClient.put(`/articles/${id}`, payload),
  remove: (id) => axiosClient.delete(`/articles/${id}`),
  feeds: () => axiosClient.get("/articles/feeds"),
  previewFeed: (key) => axiosClient.get(`/articles/feeds/${key}`),
  importItems: (payload) => axiosClient.post("/articles/import", payload),
};

export const uploadService = {
  aiImage: (prompt) => axiosClient.post("/uploads/ai-image", { prompt }, { timeout: 90000 }),
  image: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return axiosClient.post("/uploads/image", formData, { headers: { "Content-Type": "multipart/form-data" } });
  },
};

export const reviewSessionService = {
  summary: (subject) => axiosClient.get("/practice-review/summary", { params: subject ? { subject } : undefined }),
  lessonMistakes: (lessonId) => axiosClient.get(`/practice-review/lesson/${lessonId}/mistakes`),
  session: (opts) => {
    const payload = typeof opts === "string" ? { lesson: opts } : (opts || {});
    return axiosClient.post("/practice-review/session", payload, { timeout: 60000 });
  },
  hint: (variantId) => axiosClient.post("/practice-review/hint", { variantId }, { timeout: 25000 }),
  answer: (payload) => axiosClient.post("/practice-review/answer", payload),
};

export const notificationService = {
  list: () => axiosClient.get("/notifications"),
  markRead: (id) => axiosClient.post(`/notifications/${id}/read`),
  readAll: () => axiosClient.post("/notifications/read-all"),
};

export const friendService = {
  summary: () => axiosClient.get("/friends/summary"),
  list: () => axiosClient.get("/friends"),
  requests: () => axiosClient.get("/friends/requests"),
  blocked: () => axiosClient.get("/friends/blocked"),
  search: (params) => axiosClient.get("/friends/search", { params }),
  suggestions: (params) => axiosClient.get("/friends/suggestions", { params }),
  sendRequest: (recipientId) => axiosClient.post("/friends/request", { recipientId }),
  accept: (id) => axiosClient.post(`/friends/${id}/accept`),
  decline: (id) => axiosClient.post(`/friends/${id}/decline`),
  remove: (id) => axiosClient.delete(`/friends/${id}`),
  block: (userId) => axiosClient.post(`/friends/block/${userId}`),
  unblock: (userId) => axiosClient.delete(`/friends/block/${userId}`),
};

export const socialProfileService = {
  get: (id) => axiosClient.get(`/profiles/${encodeURIComponent(id || "me")}`),
  updateMySocial: (payload) => axiosClient.put("/profiles/me/social", payload),
};

export const postService = {
  feed: (params) => axiosClient.get("/posts/feed", { params }),
  userPosts: (userId, params) => axiosClient.get(`/posts/user/${encodeURIComponent(userId || "me")}`, { params }),
  getOne: (id) => axiosClient.get(`/posts/${id}`),
  shareable: () => axiosClient.get("/posts/shareable"),
  create: (payload) => axiosClient.post("/posts", payload),
  remove: (id) => axiosClient.delete(`/posts/${id}`),
  react: (id, type) => axiosClient.post(`/posts/${id}/react`, { type }),
  comments: (id, params) => axiosClient.get(`/posts/${id}/comments`, { params }),
  createComment: (id, payload) => axiosClient.post(`/posts/${id}/comments`, payload),
  toggleCommentLike: (commentId) => axiosClient.post(`/posts/comments/${commentId}/like`),
  deleteComment: (commentId) => axiosClient.delete(`/posts/comments/${commentId}`),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return axiosClient.post("/posts/upload-image", formData, { headers: { "Content-Type": "multipart/form-data" } });
  },
};

export const farmService = {
  state: () => axiosClient.get("/farm/state"),
  buy: (payload) => axiosClient.post("/farm/shop/buy", payload),
  unlockSlot: () => axiosClient.post("/farm/plots/unlock"),
  equipPot: (payload) => axiosClient.post("/farm/plots/equip-pot", payload),
  plant: (payload) => axiosClient.post("/farm/plots/plant", payload),
  water: (payload) => axiosClient.post("/farm/plots/water", payload),
  fertilize: (payload) => axiosClient.post("/farm/plots/fertilize", payload),
  pesticide: (payload) => axiosClient.post("/farm/plots/pesticide", payload),
  harvest: (payload) => axiosClient.post("/farm/plots/harvest", payload),
  clear: (payload) => axiosClient.post("/farm/plots/clear", payload),
  batch: (payload) => axiosClient.post("/farm/plots/batch", payload),
  orders: () => axiosClient.get("/farm/orders"),
  createFriendOrder: (payload) => axiosClient.post("/farm/orders/friend", payload),
  fulfillOrder: (id) => axiosClient.post(`/farm/orders/${id}/fulfill`),
  skipNpcOrder: (id) => axiosClient.post(`/farm/orders/${id}/skip`),
  cancelFriendOrder: (id) => axiosClient.delete(`/farm/orders/${id}`),
  exchange: (payload) => axiosClient.post("/farm/exchange", payload),
  quests: () => axiosClient.get("/farm/quests"),
  claimDailyQuest: (questCode) => axiosClient.post(`/farm/quests/daily/${encodeURIComponent(questCode)}/claim`),
  claimJourneyDay: (day) => axiosClient.post(`/farm/quests/journey/${day}/claim`),
  startNextJourneyCycle: () => axiosClient.post("/farm/quests/journey/next-cycle"),
  studyBoost: (mode) => axiosClient.post("/farm/quests/study-boost", { mode }),
  pets: () => axiosClient.get("/farm/pets"),
  hatchEgg: (payload) => axiosClient.post("/farm/pets/hatch", payload),
  warmEgg: (id) => axiosClient.post(`/farm/pets/${id}/warm`),
  feedPet: (id, payload) => axiosClient.post(`/farm/pets/${id}/feed`, payload || {}),
  playWithPet: (id, payload) => axiosClient.post(`/farm/pets/${id}/play`, payload || {}),
  equipPetBed: (id, payload) => axiosClient.post(`/farm/pets/${id}/equip-bed`, payload || {}),
  restPet: (id) => axiosClient.post(`/farm/pets/${id}/rest`),
  claimPetDailyGift: (id) => axiosClient.post(`/farm/pets/${id}/gift`),
  renamePet: (id, nickname) => axiosClient.patch(`/farm/pets/${id}/rename`, { nickname }),
  friends: () => axiosClient.get("/farm/friends"),
  visitFriend: (friendId) => axiosClient.get(`/farm/friends/${friendId}`),
  helpFriend: (friendId, payload) => axiosClient.post(`/farm/friends/${friendId}/help`, payload),
  share: (payload) => axiosClient.post("/farm/share", payload || {}),
};

export const adminFarmService = {
  overview: () => axiosClient.get("/admin/farm/overview"),
  catalog: () => axiosClient.get("/admin/farm/catalog"),
  updateCatalogItem: (code, payload) => axiosClient.patch(`/admin/farm/catalog/${encodeURIComponent(code)}`, payload),
  config: () => axiosClient.get("/admin/farm/config"),
  updateConfig: (payload) => axiosClient.put("/admin/farm/config", payload),
};

export const directChatService = {
  summary: () => axiosClient.get("/messages/summary"),
  listConversations: () => axiosClient.get("/messages/conversations"),
  openConversation: (userId) => axiosClient.post("/messages/conversations", { userId }),
  listMessages: (conversationId, params) => axiosClient.get(`/messages/conversations/${conversationId}/messages`, { params }),
  markRead: (conversationId) => axiosClient.post(`/messages/conversations/${conversationId}/read`),
  sendMessage: (conversationId, payload) => axiosClient.post(`/messages/conversations/${conversationId}/messages`, payload),
  sendChallenge: (conversationId, payload) => axiosClient.post(`/messages/conversations/${conversationId}/challenge`, payload),
  uploadVoice: (blob, filename = "voice.webm") => {
    const formData = new FormData();
    formData.append("voice", blob, filename);
    return axiosClient.post("/messages/upload-voice", formData, { headers: { "Content-Type": "multipart/form-data" } });
  },
  acceptLiveChallenge: (challengeId) => axiosClient.post(`/messages/challenges/${challengeId}/accept`),
  declineChallenge: (challengeId) => axiosClient.post(`/messages/challenges/${challengeId}/decline`),
  cancelChallenge: (challengeId) => axiosClient.post(`/messages/challenges/${challengeId}/cancel`),
  reactMessage: (messageId, emoji) => axiosClient.post(`/messages/${messageId}/react`, { emoji }),
  deleteMessage: (messageId) => axiosClient.delete(`/messages/${messageId}`),
};

export const siteThemeService = {
  get: () => axiosClient.get("/site-theme"),
  adminGet: () => axiosClient.get("/admin/site-theme"),
  adminUpdate: (payload) => axiosClient.put("/admin/site-theme", payload),
};

export const reportService = {
  create: (payload) => axiosClient.post("/reports", payload),
};

export const adminModerationService = {
  summary: () => axiosClient.get("/admin/moderation/summary"),
  scanExisting: () => axiosClient.post("/admin/moderation/scan-existing"),
  posts: (params) => axiosClient.get("/admin/moderation/posts", { params }),
  approvePost: (id) => axiosClient.post(`/admin/moderation/posts/${id}/approve`),
  rejectPost: (id, note) => axiosClient.post(`/admin/moderation/posts/${id}/reject`, { note }),
  deletePost: (id) => axiosClient.delete(`/admin/moderation/posts/${id}`),
  comments: (params) => axiosClient.get("/admin/moderation/comments", { params }),
  approveComment: (id) => axiosClient.post(`/admin/moderation/comments/${id}/approve`),
  rejectComment: (id, note) => axiosClient.post(`/admin/moderation/comments/${id}/reject`, { note }),
  reports: (params) => axiosClient.get("/admin/moderation/reports", { params }),
  resolveReport: (id, payload) => axiosClient.post(`/admin/moderation/reports/${id}/resolve`, payload),
  users: (params) => axiosClient.get("/admin/moderation/users", { params }),
  muteUser: (id, payload) => axiosClient.post(`/admin/moderation/users/${id}/mute`, payload),
  unmuteUser: (id, payload) => axiosClient.post(`/admin/moderation/users/${id}/unmute`, payload),
};
