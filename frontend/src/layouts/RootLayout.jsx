import { Outlet, useLocation } from "react-router-dom";
import TopNav from "../components/layout/TopNav";
import Footer from "../components/layout/Footer";
import AuthFrame from "../components/brand/AuthFrame";
import "../styles/blissora-ui.css";

export default function RootLayout() {
  const { pathname } = useLocation();
  const route = pathname.replace(/\/$/, "") || "/";
  const isAuth = route === "/login" || route === "/register";

  return (
    <div
      className="
        bl-shell bl-public-shell
        flex min-h-screen flex-col
        bg-canvas font-sans text-ink antialiased
        supports-[height:100dvh]:min-h-dvh
      "
    >
      {/* Accessibility: Skip navigation */}
      <a href="#bl-main" className="bl-skip">
        Skip to main content
      </a>

      {/* Global navigation */}
      <TopNav />

      {/* Page content */}
      <main
        id="bl-main"
        tabIndex={-1}
        className={isAuth ? "bl-auth-main min-w-0" : "bl-public-main min-w-0 flex-1"}
      >
        {isAuth ? (
          <AuthFrame register={route === "/register"}>
            <Outlet />
          </AuthFrame>
        ) : (
          <Outlet />
        )}
      </main>

      {/* Footer (full footer on public pages, compact copyright on auth pages) */}
      {!isAuth && <Footer />}
      {isAuth && (
        <div className="bl-auth-copyright">
          © {new Date().getFullYear()} Blissora
        </div>
      )}
    </div>
  );
}
