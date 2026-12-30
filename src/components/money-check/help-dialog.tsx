import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Sheet } from "@utakata-ui/react";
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
 * Esc・背景クリック・フォーカスの循環と、閉じたあとの元の要素へのフォーカス復帰は Utakata-UI の Sheet（Base UI） が行う。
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
    if (next === undefined) {
      return;
    }
    e.preventDefault();
    const target = HELP_TABS[next];
    setTab(target.id);
    tabRefs.current.get(target.id)?.focus();
  };

  return (
    <Sheet.Root>
      <Sheet.Trigger
        render={
          <button type="button" className="money-check-help-trigger">
            {label}
          </button>
        }
      />
      <Sheet.Portal>
        <Sheet.Backdrop className="z-[55] bg-black/50" />
        <Sheet.Popup
          side="right"
          className="money-check help-modal z-[60] w-full max-w-full sm:max-w-2xl"
        >
          <div className="help-head">
            <Sheet.Title className="help-title">ヘルプ</Sheet.Title>
            <Sheet.Close className="btn btn-small btn-ghost">閉じる</Sheet.Close>
          </div>
          <Sheet.Description className="sr-only">
            CSVの形式と、保存とプライバシーについての説明です。
          </Sheet.Description>

          <div
            className="help-tabs"
            role="tablist"
            aria-label="ヘルプの項目"
            onKeyDown={handleTabKeyDown}
          >
            {HELP_TABS.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  if (el) {
                    tabRefs.current.set(t.id, el);
                  } else {
                    tabRefs.current.delete(t.id);
                  }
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
            data-scroll-region
            role="tabpanel"
            id={panelId(tab)}
            aria-labelledby={tabId(tab)}
            tabIndex={0}
          >
            {tab === "csv" ? <CsvHelp /> : <PrivacyHelp />}
          </div>
        </Sheet.Popup>
      </Sheet.Portal>
    </Sheet.Root>
  );
}
