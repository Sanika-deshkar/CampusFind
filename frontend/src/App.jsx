import { Outlet, Route, Routes } from "react-router";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import WelcomePage from "./pages/WelcomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import AuthPage from "./pages/AuthPages.jsx";
import BrowseItemsPage from "./pages/BrowseItemsPage.jsx";
import ItemDetailPage from "./pages/ItemDetailPage.jsx";
import StudentDashboardPage from "./pages/StudentDashboardPage.jsx";
import ReportItemPage from "./pages/ReportItemPage.jsx";
import MyItemsPage from "./pages/MyItemsPage.jsx";
import MyClaimsPage from "./pages/MyClaimsPage.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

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
);

export default App;
