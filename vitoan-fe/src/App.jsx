import { lazy, Suspense } from "react";
import { Route, Routes, useLocation, useParams, Navigate } from "react-router-dom";
import SiteHeader from "./components/layout/SiteHeader.jsx";
import SiteFooter from "./components/layout/SiteFooter.jsx";
import SocialRail from "./components/layout/SocialRail.jsx";
import SeasonalBackdrop from "./components/layout/SeasonalBackdrop.jsx";
import ScrollToTop from "./components/common/ScrollToTop.jsx";
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import NotFoundPage from "./components/common/NotFoundPage.jsx";

import HomePage from "./modules/home/HomePage.jsx";
import LoginPage from "./modules/auth/LoginPage.jsx";
import RegisterPage from "./modules/auth/RegisterPage.jsx";
import ForgotPasswordPage from "./modules/auth/ForgotPasswordPage.jsx";
import SelectGradePage from "./modules/auth/SelectGradePage.jsx";
import ChangePasswordPage from "./modules/auth/ChangePasswordPage.jsx";
import LessonListPage from "./modules/learning/LessonListPage.jsx";
import LessonContentPage from "./modules/learning/LessonContentPage.jsx";
import PlayQuizPage from "./modules/practice/PlayQuizPage.jsx";
import ResultPage from "./modules/practice/ResultPage.jsx";
import OnTapPage from "./modules/practice/OnTapPage.jsx";
import ReviewMistakesPage from "./modules/practice/ReviewMistakesPage.jsx";
import TestListPage from "./modules/tests/TestListPage.jsx";
import TestTakingPage from "./modules/tests/TestTakingPage.jsx";
import TestResultPage from "./modules/tests/TestResultPage.jsx";
import ArenaPage from "./modules/arena/ArenaPage.jsx";
import MissionsPage from "./modules/rewards/MissionsPage.jsx";
import AchievementsPage from "./modules/rewards/AchievementsPage.jsx";
import RewardsPage from "./modules/rewards/RewardsPage.jsx";
import LeaderboardPage from "./modules/rewards/LeaderboardPage.jsx";
import ProfilePage from "./modules/profile/ProfilePage.jsx";
import StatsPage from "./modules/profile/StatsPage.jsx";
import HistoryPage from "./modules/profile/HistoryPage.jsx";
import PublicProfilePage from "./modules/social/PublicProfilePage.jsx";
import FeedPage from "./modules/social/FeedPage.jsx";
import StudentChatPage from "./modules/messaging/StudentChatPage.jsx";
import AIChatPage from "./modules/chat/AIChatPage.jsx";
import FarmGardenPage from "./modules/farm/FarmGardenPage.jsx";
import NewsPage from "./modules/news/NewsPage.jsx";
import NewsDetailPage from "./modules/news/NewsDetailPage.jsx";

import AdminShell from "./modules/admin/components/AdminShell.jsx";
import Spinner from "./components/ui/Spinner.jsx";

const AdminDashboardPage = lazy(() => import("./modules/admin/pages/AdminDashboardPage.jsx"));
const AdminCatalogPage = lazy(() => import("./modules/admin/pages/AdminCatalogPage.jsx"));
const AdminLessonsPage = lazy(() => import("./modules/admin/pages/AdminLessonsPage.jsx"));
const AdminQuestionsPage = lazy(() => import("./modules/admin/pages/AdminQuestionsPage.jsx"));
const AdminQuestionBankPage = lazy(() => import("./modules/admin/pages/AdminQuestionBankPage.jsx"));
const AdminPracticeSetsPage = lazy(() => import("./modules/admin/pages/AdminPracticeSetsPage.jsx"));
const AdminReviewContentPage = lazy(() => import("./modules/admin/pages/AdminReviewContentPage.jsx"));
const AdminLessonImagesPage = lazy(() => import("./modules/admin/pages/AdminLessonImagesPage.jsx"));
const AdminTestsPage = lazy(() => import("./modules/admin/pages/AdminTestsPage.jsx"));
const AdminArenaPage = lazy(() => import("./modules/admin/pages/AdminArenaPage.jsx"));
const AdminMissionsPage = lazy(() => import("./modules/admin/pages/AdminMissionsPage.jsx"));
const AdminBadgesPage = lazy(() => import("./modules/admin/pages/AdminBadgesPage.jsx"));
const AdminRewardsPage = lazy(() => import("./modules/admin/pages/AdminRewardsPage.jsx"));
const AdminRedemptionsPage = lazy(() => import("./modules/admin/pages/AdminRedemptionsPage.jsx"));
const AdminAccountsPage = lazy(() => import("./modules/admin/pages/AdminAccountsPage.jsx"));
const AdminCommentsPage = lazy(() => import("./modules/admin/pages/AdminCommentsPage.jsx"));
const AdminNewsPage = lazy(() => import("./modules/admin/pages/AdminNewsPage.jsx"));
const AdminBroadcastPage = lazy(() => import("./modules/admin/pages/AdminBroadcastPage.jsx"));
const AdminReportPage = lazy(() => import("./modules/admin/pages/AdminReportPage.jsx"));
const AdminSocialModerationPage = lazy(() => import("./modules/admin/pages/AdminSocialModerationPage.jsx"));
const AdminThemePage = lazy(() => import("./modules/admin/pages/AdminThemePage.jsx"));
const AdminFarmPage = lazy(() => import("./modules/admin/pages/AdminFarmPage.jsx"));

const STUDENT = ["Student"];
const ANY_USER = ["Student", "Manager", "Operator", "Admin"];
const STAFF = ["Manager", "Operator", "Admin"];
const LEARNING_STAFF = ["Manager", "Admin"];
const OPS_STAFF = ["Operator", "Admin"];
const SUPER_ADMIN = ["Admin"];

const guard = (roles, Page) => (
  <ProtectedRoute allowedRoles={roles}>
    <Page />
  </ProtectedRoute>
);
const adminPage = (Page, roles = STAFF) => (
  <ProtectedRoute allowedRoles={roles}>
    <AdminShell>
      <Suspense fallback={<div className="flex justify-center py-16"><Spinner /></div>}>
        <Page />
      </Suspense>
    </AdminShell>
  </ProtectedRoute>
);
const redirect = (to) => <Navigate to={to} replace />;

function GradeDefaultRedirect() {
  const { gradeSlug } = useParams();
  return redirect(`/lop/${gradeSlug}/toan`);
}

// Mỗi dòng: [đường dẫn, trang]. Nhóm theo module, cùng tên thư mục trong src/modules.
const publicRoutes = [
  ["/", <HomePage />],
  ["/dang-nhap", <LoginPage />],
  ["/dang-ky", <RegisterPage />],
  ["/quen-mat-khau", <ForgotPasswordPage />],
  ["/lop/:gradeSlug", <GradeDefaultRedirect />],
  ["/lop/:gradeSlug/:subjectSlug", <LessonListPage />],
  ["/bai/:lessonId", <LessonContentPage />],
  ["/bai/:lessonId/luyen-tap", <PlayQuizPage />],
  ["/luyen-tap/:practiceSetId", <PlayQuizPage />],
  ["/tin-tuc", <NewsPage />],
  ["/tin-tuc/:id", <NewsDetailPage />],
  ["/mua-khoa-hoc", redirect("/")],
  ["/lien-he", redirect("/")],
];

const FriendsTabPage = () => <FeedPage defaultMobileView="friends" />;

const studentRoutes = [
  ["/chon-lop", guard(STUDENT, SelectGradePage)],
  ["/on-tap", guard(STUDENT, OnTapPage)],
  ["/on-lai-cau-sai", guard(STUDENT, ReviewMistakesPage)],
  ["/kiem-tra", guard(STUDENT, TestListPage)],
  ["/kiem-tra/:testId", guard(STUDENT, TestTakingPage)],
  ["/dau-truong", guard(STUDENT, ArenaPage)],
  ["/nong-trai", guard(STUDENT, FarmGardenPage)],
  ["/nhiem-vu", guard(STUDENT, MissionsPage)],
  ["/thanh-tich", guard(STUDENT, AchievementsPage)],
  ["/xep-hang", guard(STUDENT, LeaderboardPage)],
  ["/doi-qua", guard(STUDENT, RewardsPage)],
  ["/thong-ke", guard(STUDENT, StatsPage)],
  ["/lich-su", guard(STUDENT, HistoryPage)],
  ["/ban-be", guard(STUDENT, FriendsTabPage)],
  ["/cong-dong", guard(STUDENT, FeedPage)],
  ["/trang-ca-nhan", guard(STUDENT, PublicProfilePage)],
  ["/trang-ca-nhan/:userId", guard(STUDENT, PublicProfilePage)],
  ["/tin-nhan", guard(STUDENT, StudentChatPage)],
  ["/tin-nhan/:conversationId", guard(STUDENT, StudentChatPage)],
  ["/ban-dong-hanh", guard(STUDENT, AIChatPage)],
];

// Học sinh, quản lý và admin đều vào được (xem kết quả, hồ sơ, đổi mật khẩu).
const sharedRoutes = [
  ["/ket-qua/:attemptId", guard(ANY_USER, ResultPage)],
  ["/kiem-tra/ket-qua/:attemptId", guard(ANY_USER, TestResultPage)],
  ["/ho-so", guard(ANY_USER, ProfilePage)],
  ["/doi-mat-khau", guard(ANY_USER, ChangePasswordPage)],
];

const adminRoutes = [
  ["/admin", adminPage(AdminDashboardPage, STAFF)],
  // Quản trị viên học tập (Manager + Admin tổng): tài liệu, báo cáo, học tập
  ["/admin/lop-mon", adminPage(AdminCatalogPage, LEARNING_STAFF)],
  ["/admin/bai-hoc", adminPage(AdminLessonsPage, LEARNING_STAFF)],
  ["/admin/bai-hoc/:lessonId/cau-hoi", adminPage(AdminQuestionsPage, LEARNING_STAFF)],
  ["/admin/bai-hoc/:lessonId/luyen-tap", adminPage(AdminPracticeSetsPage, LEARNING_STAFF)],
  ["/admin/bai-hoc/:lessonId/anh", adminPage(AdminLessonImagesPage, LEARNING_STAFF)],
  ["/admin/bai-hoc/:lessonId/on-tap", adminPage(AdminReviewContentPage, LEARNING_STAFF)],
  ["/admin/ngan-hang-cau-hoi", adminPage(AdminQuestionBankPage, LEARNING_STAFF)],
  ["/admin/kiem-tra", adminPage(AdminTestsPage, LEARNING_STAFF)],
  ["/admin/tin-tuc", adminPage(AdminNewsPage, LEARNING_STAFF)],
  ["/admin/bao-cao", adminPage(AdminReportPage, LEARNING_STAFF)],
  ["/admin/binh-luan", adminPage(AdminCommentsPage, LEARNING_STAFF)],
  // Vận hành viên (Operator + Admin tổng): vận hành cơ chế hệ thống
  ["/admin/dau-truong", adminPage(AdminArenaPage, OPS_STAFF)],
  ["/admin/nong-trai", adminPage(AdminFarmPage, OPS_STAFF)],
  ["/admin/nhiem-vu", adminPage(AdminMissionsPage, OPS_STAFF)],
  ["/admin/huy-hieu", adminPage(AdminBadgesPage, OPS_STAFF)],
  ["/admin/doi-diem", adminPage(AdminRewardsPage, OPS_STAFF)],
  ["/admin/don-doi-qua", adminPage(AdminRedemptionsPage, OPS_STAFF)],
  ["/admin/kiem-duyet", adminPage(AdminSocialModerationPage, OPS_STAFF)],
  ["/admin/giao-dien", adminPage(AdminThemePage, OPS_STAFF)],
  ["/admin/thong-bao", adminPage(AdminBroadcastPage, OPS_STAFF)],
  // Admin tổng: quản lý & tạo tài khoản
  ["/admin/tai-khoan", adminPage(AdminAccountsPage, SUPER_ADMIN)],
  ["/admin/noi-dung-on-tap", redirect("/admin/bai-hoc")],
  ["/admin/danh-sach-luyen-tap", redirect("/admin/bai-hoc")],
];

const AUTH_PATHS = ["/dang-nhap", "/dang-ky", "/quen-mat-khau", "/chon-lop", "/doi-mat-khau"];

export default function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");
  const isFarmRoute = pathname.startsWith("/nong-trai");
  const isFocusRoute =
    /^\/luyen-tap\//.test(pathname) || /^\/bai\/[^/]+\/luyen-tap/.test(pathname) || /^\/kiem-tra\/(?!ket-qua)[^/]+$/.test(pathname);
  const hideChrome = isAdminRoute || isFocusRoute || isFarmRoute;
  const isAuthRoute = AUTH_PATHS.includes(pathname.replace(/\/$/, ""));
  // Trang Trợ lý AI, Tin nhắn và Nông trại vừa khít màn hình: không footer, không cuộn trang ngoài.
  const isChatRoute = pathname === "/ban-dong-hanh" || pathname.startsWith("/tin-nhan") || isFarmRoute;

  return (
    <div className={isChatRoute ? "relative flex h-dvh flex-col overflow-hidden" : "relative flex min-h-screen flex-col"}>
      {!isAdminRoute && !isFarmRoute && <SeasonalBackdrop hideBanner={isFocusRoute || isChatRoute || isAuthRoute} />}
      <ScrollToTop />
      {!hideChrome && <SiteHeader />}
      <main className={isChatRoute ? "relative z-10 min-h-0 flex-1" : "relative z-10 min-h-screen flex-1"}>
        <Routes>
          {[...publicRoutes, ...studentRoutes, ...sharedRoutes, ...adminRoutes].map(([path, element]) => (
            <Route key={path} path={path} element={element} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!hideChrome && !isAuthRoute && !isChatRoute && <SocialRail />}
      {!hideChrome && !isChatRoute && !isAuthRoute && <SiteFooter />}
    </div>
  );
}
