import {
  ArrowDown,
  ArrowRight,
  Braces,
  Code2,
  FileCode2,
  Focus,
  Layers,
  ListTree,
} from "lucide-react";

import type { Project } from "@/content/portfolio";
import { cn } from "@/lib/utils";

type Visual = NonNullable<Project["caseStudy"]>["visual"];

const captions = {
  studio: "実画面 · 書籍の章を編集し、右上からZenn表示と本文PDFを確認",
  dialog: "図解 · Dialogの構成と、閉じた後にフォーカスが戻る位置",
  gearmesh: "図解 · Rustの型からTypeScriptの型と実行時の検証を生成",
  plan: "図解 · YAMLの計画からIssue、Sub-issue、Stacked PRの順序を作成",
} satisfies Record<Visual, string>;

export function ProjectVisual({
  visual,
  thumbnail = false,
}: {
  visual: Visual;
  thumbnail?: boolean;
}) {
  return (
    <figure
      className={
        thumbnail ? "" : "overflow-hidden rounded-xl border border-border"
      }
    >
      <div aria-hidden="true" className="overflow-hidden">
        {visual === "studio" && (
          <div
            className={cn(
              "bg-[radial-gradient(ellipse_at_top_right,#214c77,#0b1f36_75%)] p-[5%]",
              thumbnail && "aspect-[16/10] overflow-hidden",
            )}
          >
            <img
              src="/work-media/zenn-book-studio-editor.png"
              alt=""
              width={1440}
              height={1000}
              loading="lazy"
              className="w-full rounded-md border border-white/20 shadow-2xl"
            />
          </div>
        )}
        {visual === "dialog" && (
          <div className="relative grid aspect-[16/10] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_70%_0%,#22594f,#0b2227_75%)] px-[8%] py-[6%] text-left text-xs text-emerald-50">
            <div className="relative flex w-full max-w-[30rem] items-start justify-between gap-3 rounded-lg border border-emerald-200/20 bg-[#102e33]/80 p-[5%] shadow-2xl">
              <div className="grid shrink-0 justify-items-start gap-2 pt-2">
                <span className="rounded border border-dashed border-emerald-200 px-2 py-1 font-mono text-emerald-100">
                  Trigger
                </span>
                <span className="inline-flex items-center gap-1 leading-tight text-emerald-100">
                  <Focus className="size-3 shrink-0" /> フォーカス復帰
                </span>
              </div>
              <div className="relative flex w-[60%] flex-col gap-2 rounded-md border border-emerald-200/40 bg-[#1c4646] p-[6%] shadow-xl">
                <span className="font-mono text-emerald-200">Dialog</span>
                <span className="font-semibold">タイトル</span>
                <span className="text-emerald-100/90">説明</span>
                <span className="mt-1 self-end rounded bg-emerald-100 px-2 py-1 text-[#102e33]">
                  閉じる
                </span>
              </div>
            </div>
          </div>
        )}
        {visual === "gearmesh" && (
          <div className="grid aspect-[16/10] place-items-center bg-[radial-gradient(ellipse_at_top_right,#41376e,#19172e_70%)] px-[7%] py-[5%] text-xs text-violet-50">
            <div className="grid w-full max-w-[30rem] justify-items-center gap-2">
              <div className="flex items-center gap-2 rounded-md border border-violet-200/30 bg-[#282143] px-3 py-2 font-mono shadow-lg">
                <Code2 className="size-4 text-violet-200" /> #[derive(GearMesh)]
              </div>
              <ArrowDown className="size-4 text-violet-200" />
              <div className="grid w-full grid-cols-2 gap-2">
                <div className="flex items-center justify-center gap-1 rounded-md border border-violet-200/40 bg-[#362d57] px-2 py-2">
                  <Braces className="size-4 shrink-0 text-violet-200" />{" "}
                  TypeScriptの型
                </div>
                <div className="flex items-center justify-center gap-1 rounded-md border border-violet-200/40 bg-[#362d57] px-2 py-2">
                  <ArrowRight className="size-4 shrink-0 text-violet-200" />{" "}
                  Zod・検証関数
                </div>
              </div>
            </div>
          </div>
        )}
        {visual === "plan" && (
          <div className="grid aspect-[16/10] place-items-center bg-[radial-gradient(ellipse_at_top_right,#1f5b6b,#0c2029_72%)] px-[7%] py-[5%] text-xs text-cyan-50">
            <div className="grid w-full max-w-[30rem] justify-items-center gap-2">
              <div className="flex items-center gap-2 rounded-md border border-cyan-200/30 bg-[#12303b] px-3 py-2 font-mono shadow-lg">
                <FileCode2 className="size-4 text-cyan-200" /> gh sync-issues
                push issues.yaml
              </div>
              <ArrowDown className="size-4 text-cyan-200" />
              <div className="grid w-full grid-cols-2 gap-2">
                <div className="flex items-center justify-center gap-1 rounded-md border border-cyan-200/40 bg-[#17404d] px-2 py-2">
                  <ListTree className="size-4 shrink-0 text-cyan-200" />{" "}
                  Sub-issue
                </div>
                <div className="flex items-center justify-center gap-1 rounded-md border border-cyan-200/40 bg-[#17404d] px-2 py-2">
                  <Layers className="size-4 shrink-0 text-cyan-200" /> Stacked
                  PR順
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <figcaption
        className={cn(
          "bg-card text-muted-foreground",
          thumbnail ? "px-5 pt-3 text-xs" : "px-4 py-3 text-sm",
        )}
      >
        {thumbnail
          ? visual === "studio"
            ? "実画面"
            : "図解"
          : captions[visual]}
      </figcaption>
    </figure>
  );
}
