import { EditRequestsPage } from "./pages/EditRequestsPage";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { DetailPopupProvider } from "./components/details/DetailPopupProvider";
import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { ChurchesPage } from "./pages/ChurchesPage";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import { PastorPage } from "./pages/PastorPage";
import { MinistryPage } from "./pages/MinistryPage";
import { LoginPage } from "./pages/LoginPage";
import { CalendarPage } from "./pages/CalendarPage";
import { ForgotPasswordPage, ResetPasswordPage } from "./pages/PasswordResetPage";

const rootRoute = createRootRoute({
  component: () => (
    <DetailPopupProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </DetailPopupProvider>
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: DashboardPage,
});

const churchesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hoi-thanh",
  component: ChurchesPage,
});

const churchDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hoi-thanh/$churchId",
  component: ChurchesPage,
});

const departmentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/departments",
  component: DepartmentsPage,
});

const pastorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/giao-pham",
  component: PastorPage,
});

const ministryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/muc-vu",
  component: MinistryPage,
});

const lessonsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lessons",
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});

export const lessonDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/lessons/$lessonId",
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  component: ForgotPasswordPage,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : undefined,
  }),
  component: ResetPasswordPage,
});

const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calendar",
  component: CalendarPage,
});

const bibleOverviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/bible-overview",
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});

const editRequestsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/admin/edit-requests", component: EditRequestsPage });

const routeTree = rootRoute.addChildren([
  editRequestsRoute,
  calendarRoute,
  dashboardRoute,
  churchesRoute,
  churchDetailRoute,
  departmentsRoute,
  pastorRoute,
  ministryRoute,
  lessonsRoute,
  lessonDetailRoute,
  bibleOverviewRoute,
  loginRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
