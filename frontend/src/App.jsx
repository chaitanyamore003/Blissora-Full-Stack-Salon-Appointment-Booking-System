import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";

import ScrollToTop from "./components/shared/ScrollToTop";
import Preloader from "./components/shared/Preloader";

import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Preloader />
        <ScrollToTop />
        <AppRoutes />
      </AuthProvider>
    </ToastProvider>
  );
}
