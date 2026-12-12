import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Send } from "lucide-react";

import { SectionHeading } from "@/components/portfolio/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { socials } from "@/content/portfolio";

export function ContactSection() {
  const [sent, setSent] = useState(false);

  // 送信先のバックエンドは未接続。今はフォームの挙動（検証・完了表示）だけを提供する。
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setSent(true);
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="grid scroll-mt-20 grid-cols-1 gap-6 md:grid-cols-12 md:grid-rows-[auto_1fr] md:gap-x-12 md:gap-y-6"
    >
      {/* モバイルは 見出し → フォーム → SNS の縦並び。md 以上は左に見出しと SNS、右にフォーム */}
      <SectionHeading
        id="contact-heading"
        title="Contact"
        description="Have a project in mind or want to discuss systems architecture? Send a note below."
        className="md:col-span-5 md:col-start-1 md:row-start-1"
      />

      <Card className="border-border bg-card backdrop-blur-md md:col-span-7 md:col-start-6 md:row-span-2 md:row-start-1">
        <CardContent className="px-5 sm:px-6 md:px-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                required
                autoComplete="name"
                placeholder="Ada Lovelace"
                className="min-h-11"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="ada@analytical.engine"
                className="min-h-11"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                name="message"
                required
                rows={4}
                placeholder="Tell me about your timeline and goals..."
              />
            </div>
            <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <Button type="submit" className="min-h-11 px-6">
                Send Message
                <Send aria-hidden="true" />
              </Button>
              <p role="status" className="text-sm text-primary">
                {sent ? "Message received. I will respond shortly." : null}
              </p>
            </div>
          </form>
        </CardContent>
      </Card>

      <ul
        className="flex flex-wrap items-center gap-3 md:col-span-5 md:col-start-1 md:row-start-2 md:self-start"
        aria-label="Social links"
      >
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
    </section>
  );
}
