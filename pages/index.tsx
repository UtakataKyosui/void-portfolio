import { ContactSection } from "@/components/portfolio/contact-section";
import { HeroSection } from "@/components/portfolio/hero-section";
import { ProfileSection } from "@/components/portfolio/profile-section";
import { SiteFooter } from "@/components/portfolio/site-footer";
import { SiteHeader } from "@/components/portfolio/site-header";
import { UnderwaterBackground } from "@/components/portfolio/underwater-background";
import { WorksSection } from "@/components/portfolio/works-section";
import { CursorBubbles } from "@/components/cursor-bubbles";
import { SmoothScroll } from "@/components/smooth-scroll";
import "../src/index.css";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <UnderwaterBackground />
      <CursorBubbles />
      <SiteHeader />
      <main
        id="top"
        className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-20 px-4 pt-12 pb-20 sm:gap-28 sm:px-6 lg:pt-16 lg:pb-28"
      >
        <HeroSection />
        <WorksSection />
        <ProfileSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </>
  );
}
