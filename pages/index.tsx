import { ContactSection } from "@/components/portfolio/contact-section";
import { DepthGauge } from "@/components/portfolio/depth-gauge";
import { HeroSection } from "@/components/portfolio/hero-section";
import { ProfileSection } from "@/components/portfolio/profile-section";
import { WorksSection } from "@/components/portfolio/works-section";
import type { Props } from "./index.server";

export default function HomePage({ achievements, selectedWorks }: Props) {
  return (
    <>
      <main
        id="top"
        data-home-scroll
        className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-20 px-4 pt-12 pb-20 sm:gap-28 sm:px-6 lg:pt-16 lg:pb-28"
      >
        <HeroSection />
        <WorksSection projects={selectedWorks} />
        <ProfileSection achievements={achievements} />
        <ContactSection />
      </main>
      <DepthGauge />
    </>
  );
}
