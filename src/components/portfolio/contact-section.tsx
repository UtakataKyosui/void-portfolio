import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { fetch, FetchError } from "void/client";

import { SectionHeading } from "@/components/portfolio/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { socials } from "@/content/portfolio";
import { CONTACT_LIMITS } from "@/lib/contact";
import type { ContactField } from "@/lib/contact";

type FieldErrors = Partial<Record<ContactField, string>>;

// validation: 入力の誤り / unavailable: 送信先が未設定 / failed: 通信や転送の失敗
type ErrorReason = "validation" | "unavailable" | "failed";

// 送信の状態。サーバーが送信済みと答えたときだけ success にする
type SubmitState =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "success" }
  | { kind: "error"; reason: ErrorReason };

const githubHref = socials.find((social) => social.label === "GitHub")?.href;

function readMessage(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

// サーバーが返した項目ごとのエラー（{ errors: { name: "..." } }）を取り出す
function readFieldErrors(data: unknown): FieldErrors {
  if (typeof data !== "object" || data === null || !("errors" in data)) {
    return {};
  }
  const { errors } = data;
  if (typeof errors !== "object" || errors === null) {
    return {};
  }
  return {
    name: "name" in errors ? readMessage(errors.name) : undefined,
    email: "email" in errors ? readMessage(errors.email) : undefined,
    message: "message" in errors ? readMessage(errors.message) : undefined,
  };
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

// 送信できなかったときの案内。フォーム以外の連絡先として GitHub を示す
function ErrorMessage({ reason }: { reason: ErrorReason }) {
  if (reason === "validation") {
    return <p>入力内容を確認してください。</p>;
  }

  const githubLink = githubHref ? (
    <a
      href={githubHref}
      target="_blank"
      rel="noopener noreferrer"
      className="mx-1 text-primary underline underline-offset-4"
    >
      GitHub
    </a>
  ) : null;

  if (reason === "unavailable") {
    return (
      <p>
        現在、このフォームからは送信できません。
        {githubLink ? <>お手数ですが{githubLink}からご連絡ください。</> : null}
      </p>
    );
  }
  return (
    <p>
      送信できませんでした。時間をおいてもう一度お試しください。
      {githubLink ? <>お急ぎの場合は{githubLink}からご連絡ください。</> : null}
    </p>
  );
}

export function ContactSection() {
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const pending = state.kind === "pending";

  // 入力を /api/contact に送る。失敗したときは入力を残し、成功したときだけ空にする
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "");

    setState({ kind: "pending" });
    setFieldErrors({});
    try {
      await fetch("/api/contact", {
        method: "POST",
        body: {
          name: text("name"),
          email: text("email"),
          message: text("message"),
          website: text("website"),
        },
      });
      form.reset();
      setState({ kind: "success" });
    } catch (error) {
      if (error instanceof FetchError && error.status === 400) {
        setFieldErrors(readFieldErrors(error.data));
        setState({ kind: "error", reason: "validation" });
      } else if (error instanceof FetchError && error.status === 503) {
        setState({ kind: "error", reason: "unavailable" });
      } else {
        setState({ kind: "error", reason: "failed" });
      }
    }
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
        eyebrow="03 / CONTACT"
        title="お問い合わせ"
        description="Webアプリのフロントエンド開発のご相談や、公開している作品についてのご質問は、こちらのフォームからお送りください。"
        className="md:col-span-5 md:col-start-1 md:row-start-1"
      />

      <Card className="border-border bg-card backdrop-blur-md md:col-span-7 md:col-start-6 md:row-span-2 md:row-start-1">
        <CardContent className="px-5 sm:px-6 md:px-8">
          <form
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
            aria-busy={pending}
            className="relative flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">お名前</Label>
              <Input
                id="name"
                name="name"
                required
                maxLength={CONTACT_LIMITS.name}
                autoComplete="name"
                placeholder="山田 花子"
                aria-invalid={fieldErrors.name ? true : undefined}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                className="min-h-11"
              />
              <FieldError id="name-error" message={fieldErrors.name} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                maxLength={CONTACT_LIMITS.email}
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className="min-h-11"
              />
              <FieldError id="email-error" message={fieldErrors.email} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="message">メッセージ</Label>
              <Textarea
                id="message"
                name="message"
                required
                maxLength={CONTACT_LIMITS.message}
                rows={4}
                placeholder="ご用件や、ご希望の時期などをお書きください。"
                aria-invalid={fieldErrors.message ? true : undefined}
                aria-describedby={fieldErrors.message ? "message-error" : undefined}
              />
              <FieldError id="message-error" message={fieldErrors.message} />
            </div>
            {/* スパム対策の隠し項目。人には見せず、読み上げやキーボード操作の対象からも外す */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">この欄は空のままにしてください</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <Button type="submit" disabled={pending} className="min-h-11 px-6">
                {pending ? "送信中…" : "送信する"}
                <Send aria-hidden="true" />
              </Button>
              <div className="flex flex-col gap-1 text-sm">
                <p role="status" className="text-primary">
                  {state.kind === "success"
                    ? "メッセージを送信しました。内容を確認してご返信します。"
                    : null}
                </p>
                <div role="alert" className="text-destructive">
                  {state.kind === "error" ? <ErrorMessage reason={state.reason} /> : null}
                </div>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <ul
        className="flex flex-wrap items-center gap-3 md:col-span-5 md:col-start-1 md:row-start-2 md:self-start"
        aria-label="SNS のリンク"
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
