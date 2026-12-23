"use client";

import { useRef, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { ChevronDown } from "lucide-react";
import type { FieldControl } from "@/components/common/FormField";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchOption {
  value: string;
  /** What the field shows once it is chosen. */
  label: string;
  /** The code that chooses it outright once read whole; empty when it has none. */
  code: string;
}

export interface SearchColumn<Option> {
  header: string;
  cell: (option: Option) => string;
  /** Applies to the header and to every cell of the column. */
  className?: string;
}

interface SearchComboboxProps<Option extends SearchOption> {
  control: FieldControl;
  inputRef?: React.Ref<HTMLInputElement>;
  options: Option[];
  /** The value of the chosen option; empty while none is. */
  value: string;
  /** `onward` says the operator is done with the field, by Enter, Tab or a click on the option. */
  onChoose: (option: Option | null, how: { onward: boolean }) => void;
  matches: (option: Option, typed: string) => boolean;
  /** What to say when nothing matches what was typed. */
  emptyMessage: (typed: string) => string;
  /** Each option is one line of the list, a column for each thing told of it. */
  columns: readonly SearchColumn<Option>[];
  /** The grid template of the columns, by width of screen. */
  gridClassName: string;
  placeholder?: string;
  autoFocus?: boolean;
}

const ROW = "grid items-baseline gap-3 px-3";

// Kept by the headers too, so that a scrollbar in the list does not move its columns from under them.
const GUTTER = "[scrollbar-gutter:stable]";

/**
 * A choice field that is typed into, or read into by a scanner: the list under it keeps the options that
 * match, the first one highlighted. Enter and Tab take the highlighted one, and so does leaving the field
 * after typing; what matches nothing gives way to the previous choice. Enter never sends the form.
 */
export function SearchCombobox<Option extends SearchOption>({
  control,
  inputRef,
  options,
  value,
  onChoose,
  matches,
  emptyMessage,
  columns,
  gridClassName,
  placeholder,
  autoFocus,
}: SearchComboboxProps<Option>) {
  // Null while nothing was typed since the last choice.
  const [typed, setTyped] = useState<string | null>(null);
  const highlighted = useRef<Option | undefined>(undefined);
  const chosen = options.find((option) => option.value === value) ?? null;

  function choose(option: Option | null, onward: boolean): void {
    setTyped(null);
    onChoose(option, { onward });
  }

  /**
   * What the text typed stands for: the option of that very code, or else the one highlighted among its
   * matches, the first unless the operator moved on. Worked out from the text and not from the list,
   * which a scanner, typing and sending Enter at once, outruns.
   */
  function takenFor(text: string): Option | undefined {
    if (text.trim() === "") return undefined;

    const found = options.filter((option) => matches(option, text));

    return (
      found.find((option) => option.code === text.trim()) ??
      found.find((option) => option.value === highlighted.current?.value) ??
      found[0]
    );
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler?: () => void }): void {
    if (event.key !== "Enter" && event.key !== "Tab") return;

    if (event.key === "Enter") event.preventDefault();

    // Nothing typed: the list handles its own keys.
    if (typed === null || typed.trim() === "") return;

    const taken = takenFor(typed);

    if (taken !== undefined) {
      event.preventDefault();
      event.preventBaseUIHandler?.();
      choose(taken, true);
    } else if (event.key === "Enter") {
      event.preventBaseUIHandler?.();
      // Selected, so that the next reading takes the place of the one that found nothing.
      event.currentTarget.select();
    }
  }

  return (
    <Combobox.Root<Option>
      items={options}
      value={chosen}
      onValueChange={(option, { reason }) => choose(option, reason === "item-press")}
      isItemEqualToValue={(option, other) => option.value === other.value}
      itemToStringLabel={(option) => option.label}
      filter={matches}
      autoHighlight
      disabled={control.disabled}
      onInputValueChange={(text, { reason }) => {
        if (reason !== "input-change") return;

        // Another text starts over from its first match.
        highlighted.current = undefined;
        setTyped(text);
      }}
      onItemHighlighted={(option) => {
        // Closing the list lets go of the highlight before the field knows it was left.
        if (option !== undefined) highlighted.current = option;
      }}
      onOpenChange={(open, { reason }) => {
        if (open) return;

        const left = reason === "outside-press" || reason === "focus-out";
        const taken = left && typed !== null ? takenFor(typed) : undefined;

        if (taken !== undefined) choose(taken, false);
        else setTyped(null);
      }}
    >
      <Combobox.InputGroup className="relative">
        <Combobox.Input
          {...control}
          ref={inputRef}
          render={<Input />}
          placeholder={control.placeholder ?? placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          className={cn("pr-9", control.className)}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={handleKeyDown}
        />
        <Combobox.Trigger
          aria-label="Abrir lista"
          tabIndex={-1}
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground outline-none disabled:opacity-50"
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </Combobox.Trigger>
      </Combobox.InputGroup>

      <Combobox.Portal>
        <Combobox.Positioner align="start" sideOffset={4} className="isolate z-50">
          <Combobox.Popup className="w-(--anchor-width) max-w-(--available-width) sm:min-w-[min(44rem,var(--available-width))] overflow-hidden rounded-lg bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none">
            <Combobox.Empty className="p-3 text-muted-foreground empty:p-0">{emptyMessage(typed ?? "")}</Combobox.Empty>
            <div
              aria-hidden="true"
              className={cn(
                ROW,
                gridClassName,
                GUTTER,
                "overflow-hidden border-b py-2 text-xs text-muted-foreground has-[+[data-empty]]:hidden",
              )}
            >
              {columns.map(({ header, className }) => (
                <span key={header} className={className}>
                  {header}
                </span>
              ))}
            </div>
            <Combobox.List
              className={cn(
                GUTTER,
                "max-h-[min(18rem,var(--available-height))] overflow-y-auto overscroll-contain data-empty:hidden",
              )}
            >
              {(option: Option) => (
                <Combobox.Item
                  key={option.value}
                  value={option}
                  aria-label={option.label}
                  className={cn(
                    ROW,
                    gridClassName,
                    "cursor-default border-b py-2 outline-none select-none last:border-b-0 data-highlighted:bg-accent data-selected:font-medium",
                  )}
                >
                  {columns.map(({ header, cell, className }) => (
                    // Cut where the line ends, so that each option keeps to one; a phone has no room for that.
                    <span
                      key={header}
                      title={cell(option)}
                      className={cn("min-w-0 wrap-anywhere sm:truncate", className)}
                    >
                      {cell(option)}
                    </span>
                  ))}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
