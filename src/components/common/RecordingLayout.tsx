import { useId, type ReactNode } from "react";

interface RecordingLayoutProps {
  /** Names the form, level with the title of the history. */
  title: string;
  form: ReactNode;
  history: ReactNode;
}

/**
 * A screen that records one thing after another: the form in a box of its own, and beside it what was
 * just recorded, which goes below the form where there is no room for both.
 */
export function RecordingLayout({ title, form, history }: RecordingLayoutProps) {
  const titleId = useId();

  return (
    // Measured by the screen's own room, not the window's: the menu beside it may be open or folded.
    <div className="@container flex shrink-0 grow flex-col">
      {/* The form keeps one width; the history, a table, takes the rest and the whole height. */}
      <div className="grid grow grid-cols-1 content-start gap-6 @4xl:content-stretch @4xl:grid-cols-[30rem_minmax(0,1fr)]">
        <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-2 self-start">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <div className="rounded-xl border bg-card p-4 shadow-xs">{form}</div>
        </section>
        {/* Out of the flow, so that a long history scrolls in itself instead of stretching the screen. */}
        <div className="relative min-w-0">
          <div className="flex flex-col @4xl:absolute @4xl:inset-0">{history}</div>
        </div>
      </div>
    </div>
  );
}
