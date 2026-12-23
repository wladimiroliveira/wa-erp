import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * `fill` lets the table take the height its parent column leaves, scrolling its rows inside
 * itself so the rest of the screen stays put. The parent must be a flex column held to a height.
 * Without `framed` it draws no box, for a parent that draws one around more than the table.
 */
function Table({
  className,
  fill = false,
  framed = true,
  ...props
}: React.ComponentProps<"table"> & { fill?: boolean; framed?: boolean }) {
  return (
    <div
      data-slot="table-container"
      data-fill={fill}
      className={cn(
        "relative w-full overflow-auto",
        framed && "rounded-xl border bg-card text-card-foreground shadow-xs",
        // The rows may stop short of the bottom, so the last one is closed off instead of left open.
        fill && "min-h-40 flex-1 [&_tbody_tr:last-child]:border-b",
      )}
    >
      <table data-slot="table" className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-muted [&_tr]:border-b [&_tr]:hover:bg-transparent", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-9 border-r px-2 text-left align-middle first:pl-4 last:border-r-0 last:pr-4 font-medium whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "border-r px-2 py-1 align-middle whitespace-nowrap first:pl-4 last:border-r-0 last:pr-4 [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption data-slot="table-caption" className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
