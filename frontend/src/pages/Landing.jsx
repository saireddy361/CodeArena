import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/landing.css";
import "../styles/theme.css";
import LandingBackground from "../components/landing/LandingBackground";
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroSection from "../components/landing/HeroSection";
import TrustedNumbers from "../components/landing/TrustedNumbers";
import FeaturesSection from "../components/landing/FeaturesSection";
import HowItWorks from "../components/landing/HowItWorks";
import PlatformShowcase from "../components/landing/PlatformShowcase";
import AISection from "../components/landing/AISection";
import AssessmentsSection from "../components/landing/AssessmentsSection";
import CertificatesSection from "../components/landing/CertificatesSection";
import SkillPathsSection from "../components/landing/SkillPathsSection";
import TestimonialsSection from "../components/landing/TestimonialsSection";
import FAQSection from "../components/landing/FAQSection";
import CTASection from "../components/landing/CTASection";
import LandingFooter from "../components/landing/LandingFooter";

export default function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const role = localStorage.getItem("role");
    navigate(role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
  }, [navigate]);

  return (
    <div className="landing-shell">
      <LandingBackground />
      <LandingNavbar />
      <main className="landing-main">
        <HeroSection />
        <TrustedNumbers />
        <FeaturesSection />
        <HowItWorks />
        <PlatformShowcase />
        <AISection />
        <AssessmentsSection />
        <CertificatesSection />
        <SkillPathsSection />
        <TestimonialsSection />
        <FAQSection />
        <CTASection />
      </main>
      <LandingFooter />
    </div>
  );
}
