import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Dashboard from "../../../pages/dashboard";
import { HelpDialog } from "@/components/money-check/help-dialog";
import { ContactSection } from "./contact-section";
import { HeroSection } from "./hero-section";
import { ProfileSection } from "./profile-section";
import { SiteHeader } from "./site-header";
import { UnderwaterBackground } from "./underwater-background";

describe("Utakata-UI portfolio integration", () => {
  it("renders real links for navigation rather than nested action buttons", () => {
    const html = renderToStaticMarkup(<HeroSection />);
    expect(html).toContain("ui-link-button");
    expect(html).toContain('href="#year"');
    const contact = renderToStaticMarkup(<ContactSection />);
    expect(contact).toContain('target="_blank"');
    expect(contact).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain("<button");
  });

  it("keeps the observatory illustration decorative without a redundant caption", () => {
    const html = renderToStaticMarkup(<HeroSection />);
    expect(html).toContain('src="/observatory-station.svg"');
    expect(html).not.toContain("<figcaption");
    expect(html).not.toContain("日常の課題を観測し、開発で得た知見を記録する場所。");
  });

  it("uses the published card and badge components", () => {
    const html = renderToStaticMarkup(<ProfileSection />);
    expect(html).toContain("ui-card");
    expect(html).toContain("ui-card__content");
    expect(html).toContain("ui-badge--subtle");
    expect(html).toContain("React");
  });

  it("keeps a named native button for opening the mobile menu and help", () => {
    const header = renderToStaticMarkup(<SiteHeader />);
    expect(header).toContain("ui-icon-button");
    expect(header).toContain('aria-label="メニューを開く"');
    expect(header).toContain('aria-expanded="false"');
    const help = renderToStaticMarkup(<HelpDialog />);
    expect(help).toContain("<button");
    expect(help).toContain('aria-expanded="false"');
    expect(help).toContain("ヘルプ");
  });

  it("has a named background motion toggle and a static paused fallback", () => {
    const header = renderToStaticMarkup(
      <SiteHeader backgroundPaused onToggleBackground={() => {}} />,
    );
    expect(header).toContain('aria-label="背景のアニメーションを停止"');
    expect(header).toContain('aria-pressed="true"');
    expect(header).toContain("motion-reduce:hidden");
    const background = renderToStaticMarkup(<UnderwaterBackground paused />);
    expect(background).toContain('data-background-paused=""');
    expect(background).not.toContain("ocean-bubble");
    expect(background).toContain("observatory-reading-scrim");
  });

  it("keeps the owner login as a native POST form and submit action", () => {
    const html = renderToStaticMarkup(
      <Dashboard account={null} runs={[]} notice="" loginEnabled />,
    );
    expect(html).toContain('action="/api/dashboard/login"');
    expect(html).toContain('method="post"');
    expect(html).toContain('type="submit"');
    expect(html).toContain("ui-button--solid");
    expect(html).toContain("GitHub でログイン");
  });
});
