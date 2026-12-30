import { AnnualSection } from "@/components/portfolio/annual-section";
import { ContactSection } from "@/components/portfolio/contact-section";
import { DepthGauge } from "@/components/portfolio/depth-gauge";
import { HeroSection } from "@/components/portfolio/hero-section";
import { ProfileSection } from "@/components/portfolio/profile-section";
import { WorksSection } from "@/components/portfolio/works-section";
import type { Props } from "./index.server";

export default function HomePage({ selectedWorks, annual }: Props) {
  return (
    <>
      <main
        id="top"
        data-home-scroll
        className="relative z-10 mx-auto flex max-w-[1120px] flex-col px-4 sm:px-6"
      >
        <HeroSection />
        <WorksSection projects={selectedWorks} />
        <ProfileSection />
        <AnnualSection annual={annual} />
        <ContactSection />
      </main>
      <DepthGauge />
    </>
  );
}
