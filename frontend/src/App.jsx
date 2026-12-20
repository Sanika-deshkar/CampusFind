import { Link, Route, Routes } from "react-router";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AuthPage from "./pages/AuthPages.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import {
  BrowseItemsPage,
  ItemDetailPage,
  MyClaimsPage,
  MyItemsPage,
  ReportItemPage
} from "./pages/StudentPages.jsx";

const WelcomePage = () => (
  <main className="welcome">
    <p className="eyebrow">Your campus, a little more connected</p>
    <h1>Lost something? Let’s help it find its way back.</h1>
    <p className="intro">CampusFind makes it easier to report lost items and return things found around campus.</p>
    <Link className="primary-link" to="/items">Explore campus items</Link>
  </main>
);

const NotFoundPage = () => (
  <main className="welcome">
    <p className="eyebrow">Page not found</p>
    <h1>This page isn’t on the map.</h1>
    <Link className="text-link" to="/">Return home</Link>
  </main>
);

const App = () => (
  <div className="app-shell">
    <Navbar />
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/items" element={<BrowseItemsPage />} />
      <Route path="/items/:id" element={<ItemDetailPage />} />
      <Route element={<ProtectedRoute requireAdmin />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/report" element={<ReportItemPage />} />
        <Route path="/my-items" element={<MyItemsPage />} />
        <Route path="/my-claims" element={<MyClaimsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </div>
);

export default App;
