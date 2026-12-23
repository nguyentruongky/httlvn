import { EditRequestPage } from "./pages/EditRequestPage";
import { useLayoutEffect, useRef } from "react";
import { EditRequestsPage } from "./pages/EditRequestsPage";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useRouterState,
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

function RootLayout() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const ministryContact = pathname === "/muc-vu/bo-sung-thong-tin";
  const ministryStack = ministryContact || pathname === "/muc-vu";
  const directoryRef = useRef<HTMLDivElement>(null);
  const directoryBounds = useRef<{ width: number; left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (pathname !== "/muc-vu") return;
    const directory = directoryRef.current;
    if (!directory) return;
    const rememberBounds = () => {
      const { width, left, top } = directory.getBoundingClientRect();
      directoryBounds.current = { width, left, top };
    };
    rememberBounds();
    const observer = new ResizeObserver(rememberBounds);
    observer.observe(directory);
    window.addEventListener("scroll", rememberBounds, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", rememberBounds);
    };
  }, [pathname]);
  return (
    <DetailPopupProvider key={ministryStack ? "ministry-stack" : pathname}>
      <AppShell>
      {ministryStack && <div
        ref={directoryRef}
        inert={ministryContact}
        aria-hidden={ministryContact || undefined}
        style={ministryContact && directoryBounds.current ? { position: "fixed", ...directoryBounds.current } : undefined}
        className={ministryContact ? directoryBounds.current ? "bg-slate-50" : "fixed inset-0 overflow-hidden bg-slate-50 md:left-64" : undefined}
      >{ministryContact && !directoryBounds.current ? <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8"><MinistryPage directoryOnly /></div> : <MinistryPage directoryOnly />}</div>}
      <div key={pathname} className={pathname.startsWith("/de-nghi-chinh-sua/") ? "edit-route-transition" : sessionStorage.getItem("edit-route-direction") === "back" ? "edit-route-pop-transition" : undefined} onAnimationEnd={(event) => { if (event.target === event.currentTarget && event.currentTarget.classList.contains("edit-route-pop-transition")) sessionStorage.removeItem("edit-route-direction"); }}>
        {pathname !== "/muc-vu" && <Outlet />}
      </div>
      </AppShell>
    </DetailPopupProvider>
  );
}

const rootRoute = createRootRoute({ component: RootLayout });

const editRequestRoute = createRoute({ getParentRoute: () => rootRoute, path: "/de-nghi-chinh-sua/$target", component: EditRequestPage });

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

const newDepartmentRoute = createRoute({ getParentRoute: () => rootRoute, path: "/departments/new", component: DepartmentsPage });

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

const ministryContactRoute = createRoute({ getParentRoute: () => rootRoute, path: "/muc-vu/bo-sung-thong-tin", component: MinistryPage });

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
  editRequestRoute,
  editRequestsRoute,
  calendarRoute,
  dashboardRoute,
  churchesRoute,
  churchDetailRoute,
  departmentsRoute,
  newDepartmentRoute,
  pastorRoute,
  ministryRoute,
  ministryContactRoute,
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
