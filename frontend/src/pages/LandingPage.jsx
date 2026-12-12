import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../routes/rolePaths";

import LandingDiscovery from "../components/landing/LandingDiscovery";
import FeaturesSection from "../components/landing/FeaturesSection";
import BookingSteps from "../components/landing/BookingSteps";
import WorkspaceShowcase from "../components/landing/WorkspaceShowcase";
import ProjectOverview from "../components/landing/ProjectOverview";
import TechnologyStack from "../components/landing/TechnologyStack";
import ApiIntegrations from "../components/landing/ApiIntegrations";
import TestingShowcase from "../components/landing/TestingShowcase";
import FAQSection from "../components/landing/FAQSection";
import LandingCTA from "../components/landing/LandingCTA";

import "../styles/landing.css";

export default function LandingPage() {
  const { user } = useAuth();

  const isWorkspaceUser = user?.role === "STAFF" || user?.role === "ADMIN";

  const primaryAction = isWorkspaceUser
    ? {
        to: getRoleHome(user.role),
        label: "Open workspace",
      }
    : {
        to: "/booking",
        label: "Book an appointment",
      };

  return (
    <div className="bl-landing">
      <LandingDiscovery primaryAction={primaryAction} />

      <FeaturesSection />

      <BookingSteps primaryAction={primaryAction} />

      <WorkspaceShowcase />

      <ProjectOverview />

      <TechnologyStack />

      <ApiIntegrations />

      <TestingShowcase />

      <FAQSection />

      <LandingCTA user={user} primaryAction={primaryAction} />
    </div>
  );
}
