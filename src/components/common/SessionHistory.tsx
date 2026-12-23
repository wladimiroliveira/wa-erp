import { useId } from "react";
import { ArrangeableTable, type Column } from "@/features/table-layouts/ArrangeableTable";

interface SessionHistoryProps<Item> {
  title: string;
  /** What it says before anything is recorded. */
  empty: string;
  /** Names the table in the saved layouts, as in any other table. */
  tableKey: string;
  rowNoun: { one: string; other: string };
  columns: Column<Item>[];
  /** Newest first. */
  items: Item[];
}

/** What was recorded since the screen opened, to check against what is in hand: a row each. */
export function SessionHistory<Item extends { id: string }>({
  title,
  empty,
  tableKey,
  rowNoun,
  columns,
  items,
}: SessionHistoryProps<Item>) {
  const titleId = useId();

  return (
    // A row animates as it is added, so only what was just recorded is highlighted.
    <section
      aria-labelledby={titleId}
      className="flex min-h-0 flex-1 flex-col gap-2 [&_tbody_tr]:animate-highlight motion-reduce:[&_tbody_tr]:animate-none"
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>

      <ArrangeableTable
        tableKey={tableKey}
        rowNoun={rowNoun}
        columns={columns}
        rows={items}
        rowKey={({ id }) => id}
        empty={empty}
        fill
      />
    </section>
  );
}
