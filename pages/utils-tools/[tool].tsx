import { Link } from "@void/react";
import { ArrowLeft } from "lucide-react";

import { ToolBody } from "@/components/utils-tools/tool-body";
import { Button } from "@/components/ui/button";
import type { Props } from "./[tool].server";

export default function UtilsToolPage({ tool }: Props) {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <Button asChild variant="ghost" className="-ml-3 min-h-11 self-start text-muted-foreground">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          ホームへ戻る
        </Link>
      </Button>
      <header className="grid gap-3">
        <h1 className="text-4xl font-semibold sm:text-5xl">{tool.title}</h1>
        <p className="max-w-3xl leading-relaxed text-muted-foreground">{tool.description}</p>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{tool.storage}</p>
      </header>
      <ToolBody slug={tool.slug} />
      <Button asChild variant="outline" className="min-h-11 self-start">
        <Link href="/#contact">お問い合わせ</Link>
      </Button>
    </main>
  );
}
