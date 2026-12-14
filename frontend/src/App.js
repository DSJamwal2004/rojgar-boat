import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { BoatLoader } from "./components/Brand";
import { ToastProvider } from "./components/Toast";
import { AuthProvider, useAuth } from "./lib/auth";
import { LangProvider } from "./lib/i18n";
import Home from "./pages/Home";

// Route-level code splitting keeps the first load small on slow networks.
const FindWorkers = lazy(() => import("./pages/FindWorkers"));
const WorkerPublic = lazy(() => import("./pages/WorkerPublic"));
const PostRequest = lazy(() => import("./pages/PostRequest"));
const FindWork = lazy(() => import("./pages/FindWork"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const RequestDetail = lazy(() => import("./pages/RequestDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const Login = lazy(() => import("./pages/Login"));
const Join = lazy(() => import("./pages/Join"));
const JoinWorker = lazy(() => import("./pages/JoinWorker"));
const JoinCustomer = lazy(() => import("./pages/JoinCustomer"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Admin = lazy(() => import("./pages/Admin"));
const Terms = lazy(() => import("./pages/Terms"));
const Safety = lazy(() => import("./pages/Safety"));
const NotFound = lazy(() => import("./pages/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function Protected({ role, children }) {
  const { user, role: myRole, loading, loggedOut } = useAuth();
  const location = useLocation();
  if (loading) return <BoatLoader />;
  if (!user && loggedOut) return <Navigate to="/" replace />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}${role ? `&as=${role}` : ""}`} replace />;
  if (role && myRole !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <BoatLoader />;
  return user?.isAdmin ? children : <Navigate to="/" replace />;
}

export function AppRoutes() {
  const location = useLocation();
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main id="main" key={location.pathname} className="min-h-[70vh] animate-fade">
        <Suspense fallback={<BoatLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/find" element={<FindWorkers />} />
            <Route path="/workers/:id" element={<WorkerPublic />} />
            <Route path="/post" element={<Protected role="customer"><PostRequest /></Protected>} />
            <Route path="/work" element={<Protected role="worker"><FindWork /></Protected>} />
            <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
            <Route path="/requests/:id" element={<Protected><RequestDetail /></Protected>} />
            <Route path="/profile" element={<Protected><Profile /></Protected>} />
            <Route path="/login" element={<Login />} />
            <Route path="/join" element={<Join />} />
            <Route path="/join/worker" element={<JoinWorker />} />
            <Route path="/join/customer" element={<JoinCustomer />} />
            <Route path="/forgot" element={<ForgotPassword />} />
            <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/safety" element={<Safety />} />
            {/* Old URLs from the first version */}
            <Route path="/worker-login" element={<Navigate to="/login?as=worker" replace />} />
            <Route path="/employer-login" element={<Navigate to="/login?as=customer" replace />} />
            <Route path="/worker-register" element={<Navigate to="/join/worker" replace />} />
            <Route path="/employer-register" element={<Navigate to="/join/customer" replace />} />
            <Route path="/worker" element={<Navigate to="/dashboard" replace />} />
            <Route path="/employer" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </LangProvider>
  );
}
