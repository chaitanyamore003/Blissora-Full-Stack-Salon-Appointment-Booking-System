import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";

import ScrollToTop from "./components/shared/ScrollToTop";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ScrollToTop />
        <AppRoutes />
      </AuthProvider>
    </ToastProvider>
  );
}
