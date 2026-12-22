import { useId } from "react";
import { ChevronDown } from "lucide-react";

export interface HistoryItem {
  id: string;
  title: string;
  /** When it was recorded, as the operator reads it. */
  time: string;
  summary: string;
  /** A second, quieter line. */
  note?: string;
  /** What the item opens to: each label with its value. */
  details: readonly (readonly [label: string, value: string])[];
}

interface SessionHistoryProps {
  title: string;
  /** What the list says before anything is recorded. */
  empty: string;
  /** Newest first. */
  items: readonly HistoryItem[];
}

/** What was recorded since the screen opened, to check against what is in hand. */
export function SessionHistory({ title, empty, items }: SessionHistoryProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-lg border p-4">
      <h2 id={titleId} className="text-base font-semibold">
        {title}
      </h2>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {items.map(({ id, title: name, time, summary, note, details }) => (
            <li key={id} className="animate-in duration-200 fade-in-0 slide-in-from-top-2 motion-reduce:animate-none">
              <details className="group animate-highlight rounded-md motion-reduce:animate-none">
                <summary className="flex cursor-pointer list-none items-start gap-2 rounded-md px-2 py-3 text-sm outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium wrap-anywhere">{name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{time}</span>
                    </div>
                    <span>{summary}</span>
                    {note === undefined ? null : <span className="text-xs text-muted-foreground">{note}</span>}
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 px-2 pb-3 text-sm">
                  {details.map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
