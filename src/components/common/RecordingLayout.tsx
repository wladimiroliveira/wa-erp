import type { ReactNode } from "react";

/**
 * A screen that records one thing after another: the form, and beside it what was just recorded, which
 * goes below the form where there is no room for both.
 */
export function RecordingLayout({ form, history }: { form: ReactNode; history: ReactNode }) {
  return (
    // Measured by the screen's own room, not the window's: the menu beside it may be open or folded.
    <div className="@container">
      <div className="grid max-w-5xl grid-cols-1 items-start gap-8 @2xl:grid-cols-2">
        <div className="min-w-0">{form}</div>
        <div className="min-w-0">{history}</div>
      </div>
    </div>
  );
}
