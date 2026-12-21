import { Suspense, lazy } from "react";
import { Outlet, Route, Routes } from "react-router";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { LoadingState } from "./components/UI.jsx";

const WelcomePage = lazy(() => import("./pages/WelcomePage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPages.jsx"));
const BrowseItemsPage = lazy(() => import("./pages/BrowseItemsPage.jsx"));
const ItemDetailPage = lazy(() => import("./pages/ItemDetailPage.jsx"));
const StudentDashboardPage = lazy(() => import("./pages/StudentDashboardPage.jsx"));
const ReportItemPage = lazy(() => import("./pages/ReportItemPage.jsx"));
const MyItemsPage = lazy(() => import("./pages/MyItemsPage.jsx"));
const MyClaimsPage = lazy(() => import("./pages/MyClaimsPage.jsx"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

const RouteFallback = () => (
  <div className="route-fallback">
    <LoadingState label="Loading page…" />
  </div>
);

const PublicLayout = () => (
  <div className="public-shell">
    <Navbar />
    <main className="public-main">
      <Outlet />
    </main>
    <Footer />
  </div>
);

const App = () => (
  <ErrorBoundary>
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public routes with clean top navigation and footer */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/items" element={<BrowseItemsPage />} />
          <Route path="/items/:id" element={<ItemDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Authenticated Student & Admin workspace routes with sidebar navigation */}
        <Route element={<ProtectedRoute />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/dashboard" element={<StudentDashboardPage />} />
            <Route path="/report" element={<ReportItemPage />} />
            <Route path="/my-items" element={<MyItemsPage />} />
            <Route path="/my-claims" element={<MyClaimsPage />} />
          </Route>
        </Route>

        {/* Admin-only workspace routes */}
        <Route element={<ProtectedRoute requireAdmin />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  </ErrorBoundary>
);

export default App;
