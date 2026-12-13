import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CsvHelp, PrivacyHelp } from "./help-panels";

type HelpTabId = "csv" | "privacy";

const HELP_TABS: ReadonlyArray<{ id: HelpTabId; label: string }> = [
  { id: "csv", label: "CSVの形式" },
  { id: "privacy", label: "保存とプライバシー" },
];

function nextTabIndex(key: string, index: number): number | undefined {
  const last = HELP_TABS.length - 1;
  switch (key) {
    case "ArrowRight":
      return index === last ? 0 : index + 1;
    case "ArrowLeft":
      return index === 0 ? last : index - 1;
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return undefined;
  }
}

/**
 * アプリ内ヘルプ。開くボタンとモーダルをまとめる。
 * Esc・背景クリック・フォーカスの循環と、閉じたあとの元の要素へのフォーカス復帰は Radix の Dialog が行う。
 * モーダルは body 直下に描画されるため、スタイル用に `.money-check` を自身に付ける。
 */
export function HelpDialog({ label = "ヘルプ" }: { label?: string }) {
  const [tab, setTab] = useState<HelpTabId>("csv");
  const titleId = useId();
  const tabRefs = useRef(new Map<HelpTabId, HTMLButtonElement>());
  const tabId = (id: HelpTabId) => `${titleId}-tab-${id}`;
  const panelId = (id: HelpTabId) => `${titleId}-panel-${id}`;

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = HELP_TABS.findIndex((t) => t.id === tab);
    const next = nextTabIndex(e.key, index);
    if (next === undefined) {return;}
    e.preventDefault();
    const target = HELP_TABS[next];
    setTab(target.id);
    tabRefs.current.get(target.id)?.focus();
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" className="money-check-help-trigger">
          {label}
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="money-check help-modal w-full sm:max-w-2xl"
      >
        <div className="help-head">
          <SheetTitle className="help-title">ヘルプ</SheetTitle>
          <SheetClose className="btn btn-small btn-ghost">閉じる</SheetClose>
        </div>
        <SheetDescription className="sr-only">CSVの形式と、保存とプライバシーについての説明です。</SheetDescription>

        <div className="help-tabs" role="tablist" aria-label="ヘルプの項目" onKeyDown={handleTabKeyDown}>
          {HELP_TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                if (el) {tabRefs.current.set(t.id, el);}
                else {tabRefs.current.delete(t.id);}
              }}
              id={tabId(t.id)}
              type="button"
              role="tab"
              className="help-tab"
              aria-selected={t.id === tab}
              aria-controls={panelId(t.id)}
              tabIndex={t.id === tab ? 0 : -1}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div
          className="help-panel"
          data-lenis-prevent
          role="tabpanel"
          id={panelId(tab)}
          aria-labelledby={tabId(tab)}
          tabIndex={0}
        >
          {tab === "csv" ? <CsvHelp /> : <PrivacyHelp />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
