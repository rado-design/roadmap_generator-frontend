import { createBrowserRouter } from "react-router";
import { HomePage } from "../pages/home";
import { RegisterPage } from "../pages/register";
import { LoginPage } from "../pages/login";
import { ForgotPasswordPage } from "../pages/forgot-password";
import { VerifyOtpPage } from "../pages/verify-otp";
import { NotFoundPage } from "../pages/not-found";
import { DashboardPage } from "../pages/dashboard";
import { RoadmapsPage } from "../pages/roadmaps";
import { RoadmapDetailPage } from "../pages/roadmap-detail";
import { GenerateRoadmapPage } from "../pages/generate-roadmap";
import { ResourcesPage } from "../pages/resources";
import { SettingsPage } from "../pages/settings";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";
import { AdminUsersPage } from "../pages/admin/AdminUsersPage";
import { AdminUserDetailPage } from "../pages/admin/AdminUserDetailPage";
import { AdminFeedbackPage } from "../pages/admin/AdminFeedbackPage";
import { AdminSettingsPage } from "../pages/admin/AdminSettingsPage";
import { AdminAccountPage } from "../pages/admin/AdminAccountPage";
import { PublicOnlyRoute, RequireAdminRoute, RequireAuthRoute } from "./RouteGuards";

export const router = createBrowserRouter([
  {
    path: "/admin",
    element: <RequireAdminRoute><AdminDashboardPage /></RequireAdminRoute>,
  },
  {
    path: "/admin/users",
    element: <RequireAdminRoute><AdminUsersPage /></RequireAdminRoute>,
  },
  {
    path: "/admin/users/:userId",
    element: <RequireAdminRoute><AdminUserDetailPage /></RequireAdminRoute>,
  },
  {
    path: "/admin/feedback",
    element: <RequireAdminRoute><AdminFeedbackPage /></RequireAdminRoute>,
  },
  {
    path: "/admin/settings",
    element: <RequireAdminRoute><AdminSettingsPage /></RequireAdminRoute>,
  },
  {
    path: "/admin/account",
    element: <RequireAdminRoute><AdminAccountPage /></RequireAdminRoute>,
  },
  {
    path: "/dashboard",
    element: (
      <RequireAuthRoute>
        <DashboardPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/roadmaps/generate",
    element: (
      <RequireAuthRoute>
        <GenerateRoadmapPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/roadmaps",
    element: (
      <RequireAuthRoute>
        <RoadmapsPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/resources",
    element: (
      <RequireAuthRoute>
        <ResourcesPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <RequireAuthRoute>
        <SettingsPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/roadmaps/:roadmapId",
    element: (
      <RequireAuthRoute>
        <RoadmapDetailPage />
      </RequireAuthRoute>
    ),
  },
  {
    path: "/",
    element: (
      <PublicOnlyRoute>
        <HomePage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/login",
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/forgot-password",
    element: (
      <PublicOnlyRoute>
        <ForgotPasswordPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/register",
    element: (
      <PublicOnlyRoute>
        <RegisterPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/verify-otp",
    element: (
      <PublicOnlyRoute>
        <VerifyOtpPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "/activate-account",
    element: (
      <PublicOnlyRoute>
        <VerifyOtpPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);

