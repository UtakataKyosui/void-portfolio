import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

import type { ArticleBlock, Span } from "@/lib/notion-article";

/** 太字・斜体・取り消し線・コード・リンクを、React の要素として組み立てる */
export function Spans({ spans }: { spans: ReadonlyArray<Span> }) {
  return spans.map((span, index) => {
    let node: ReactNode = span.text;
    if (span.code) {
      node = <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{node}</code>;
    }
    if (span.bold) {
      node = <strong className="font-semibold text-foreground">{node}</strong>;
    }
    if (span.italic) {
      node = <em>{node}</em>;
    }
    if (span.strike) {
      node = <s>{node}</s>;
    }
    if (span.href) {
      node = (
        <a
          href={span.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-4 hover:text-chart-2"
        >
          {node}
          <span className="sr-only">（外部サイト、新しいタブで開く）</span>
        </a>
      );
    }
    return <span key={index}>{node}</span>;
  });
}

function Blocks({ blocks }: { blocks: ReadonlyArray<ArticleBlock> }) {
  return blocks.map((block, index) => <Block key={index} block={block} />);
}

const headingClass = {
  1: "mt-6 text-3xl font-semibold leading-snug text-balance",
  2: "mt-4 text-2xl font-semibold leading-snug text-balance",
  3: "mt-2 text-xl font-semibold leading-snug text-balance",
} as const;

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case "heading": {
      // ページの h1 は記事タイトルなので、本文の見出しは h2 から始める
      const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
      return (
        <Tag className={headingClass[block.level]}>
          <Spans spans={block.text} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="leading-8 text-muted-foreground">
          <Spans spans={block.text} />
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          className={`grid gap-2 pl-6 text-muted-foreground ${block.ordered ? "list-decimal" : "list-disc"}`}
        >
          {block.items.map((item, index) => (
            <li key={index} className="pl-1 leading-8">
              <Spans spans={item.text} />
              {item.children.length > 0 && (
                <div className="mt-2 grid gap-3">
                  <Blocks blocks={item.children} />
                </div>
              )}
            </li>
          ))}
        </Tag>
      );
    }
    case "todo":
      return (
        <div className="grid gap-2 text-muted-foreground">
          <p className="flex items-start gap-3 leading-8">
            <span aria-hidden="true" className="mt-1.5 text-primary">
              {block.checked ? "☑" : "☐"}
            </span>
            <span className="sr-only">{block.checked ? "完了: " : "未完了: "}</span>
            <span className={block.checked ? "line-through" : undefined}>
              <Spans spans={block.text} />
            </span>
          </p>
          <Children blocks={block.children} />
        </div>
      );
    case "quote":
      return (
        <blockquote className="grid gap-3 border-l-4 border-primary/60 pl-5 text-muted-foreground">
          <p className="leading-8">
            <Spans spans={block.text} />
          </p>
          <Children blocks={block.children} />
        </blockquote>
      );
    case "callout":
      return (
        <aside className="flex gap-3 rounded-lg border border-border bg-muted/40 p-4 text-muted-foreground">
          {block.icon && (
            <span aria-hidden="true" className="text-xl leading-8">
              {block.icon}
            </span>
          )}
          <div className="grid min-w-0 gap-3">
            <p className="leading-8">
              <Spans spans={block.text} />
            </p>
            <Children blocks={block.children} />
          </div>
        </aside>
      );
    case "toggle":
      return (
        <details className="rounded-lg border border-border px-4 py-3 text-muted-foreground">
          <summary className="cursor-pointer leading-8 font-medium text-foreground">
            <Spans spans={block.text} />
          </summary>
          <div className="mt-3 grid gap-3">
            <Blocks blocks={block.children} />
          </div>
        </details>
      );
    case "divider":
      return <hr className="my-2 border-border" />;
    case "code":
      return (
        <figure className="grid gap-1">
          {block.language && (
            <figcaption className="text-xs text-muted-foreground">{block.language}</figcaption>
          )}
          <pre
            // 長いコードは横にスクロールする。キーボードでも読めるよう、フォーカスできるようにする
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-border bg-muted/60 p-4 font-mono text-sm leading-6 text-foreground"
          >
            <code>{block.text}</code>
          </pre>
        </figure>
      );
    case "image":
      return (
        <figure className="grid gap-2">
          <img
            src={block.src}
            alt={block.caption}
            loading="lazy"
            referrerPolicy="no-referrer"
            decoding="async"
            className="h-auto max-w-full rounded-lg border border-border"
          />
          {block.caption && (
            <figcaption className="text-sm text-muted-foreground">{block.caption}</figcaption>
          )}
        </figure>
      );
    case "bookmark":
      return (
        <a
          href={block.href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-primary underline-offset-4 hover:underline"
        >
          <span className="min-w-0 break-all">{block.caption || block.href}</span>
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only">（外部サイト、新しいタブで開く）</span>
        </a>
      );
  }
}

function Children({ blocks }: { blocks: ReadonlyArray<ArticleBlock> }) {
  return blocks.length > 0 ? (
    <div className="grid gap-3 pl-4">
      <Blocks blocks={blocks} />
    </div>
  ) : null;
}

export function ArticleBlocks({ blocks }: { blocks: ReadonlyArray<ArticleBlock> }) {
  return (
    <div className="grid max-w-3xl gap-5">
      <Blocks blocks={blocks} />
    </div>
  );
}
