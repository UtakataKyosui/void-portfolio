import { ArrowUpRight, Mail } from "lucide-react";

import { SectionHeading } from "@/components/portfolio/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { contact, socials } from "@/content/portfolio";

export function ContactSection() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="grid scroll-mt-20 grid-cols-1 gap-6 md:grid-cols-12 md:gap-x-12"
    >
      <SectionHeading
        id="contact-heading"
        eyebrow="03 / CONTACT"
        title="お問い合わせ"
        description="Webアプリのフロントエンド開発のご相談や、公開している作品についてのご質問は、メールでお送りください。"
        className="md:col-span-5"
      />

      <Card className="border-border bg-card backdrop-blur-md md:col-span-7 md:col-start-6">
        <CardContent className="grid gap-5 px-5 sm:px-6 md:px-8">
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground">メールアドレス</p>
            <a
              href={`mailto:${contact.email}`}
              className="flex min-h-11 w-fit items-center gap-2 text-lg break-all text-primary underline underline-offset-4"
            >
              <Mail aria-hidden="true" className="size-5 shrink-0" />
              {contact.email}
            </a>
          </div>
          <ul className="flex flex-wrap items-center gap-3" aria-label="SNS のリンク">
            {socials.map((social) => (
              <li key={social.label}>
                <Button
                  asChild
                  variant="outline"
                  className="min-h-11 bg-card px-4 text-muted-foreground hover:border-primary/50 hover:text-primary"
                >
                  <a href={social.href} target="_blank" rel="noopener noreferrer">
                    {social.label}
                    <ArrowUpRight aria-hidden="true" className="text-primary" />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
