import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** What a field hands to its control, whichever control it is. */
export interface FieldControl {
  id: string;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  "aria-required"?: true;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

interface FormFieldProps {
  id: string;
  label: string;
  /** Marked with a discreet asterisk; an optional field carries no mark. */
  required?: boolean;
  /** What is wrong with the field, shown right under it. */
  error?: string;
  /**
   * What the field waits for. It stays on screen, disabled, with this inside it: a text field shows it
   * as its placeholder, a select has to offer it as its option.
   */
  disabledReason?: string;
  children: (control: FieldControl) => ReactNode;
}

/** One field of a form: its label, its control and what is wrong with it. */
export function FormField({ id, label, required = false, error, disabledReason, children }: FormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} className={cn(required && "gap-0.5 after:text-muted-foreground after:content-['*']")}>
        {label}
      </Label>
      {children({
        id,
        ...(required ? { "aria-required": true } : {}),
        ...(error === undefined ? {} : { "aria-invalid": true, "aria-describedby": errorId }),
        ...(disabledReason === undefined
          ? {}
          : {
              disabled: true,
              placeholder: disabledReason,
              // The reason is there to be read: only the field's ground fades, not its text.
              className: "disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100",
            }),
      })}
      {error === undefined ? null : <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

/** What is wrong with a field. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="animate-in text-sm text-destructive duration-150 fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
    >
      {children}
    </p>
  );
}

/** A titled block of fields that belong together. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="mb-3 text-base font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

/** Two fields read together, side by side where there is room. */
export function FieldPair({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-4 sm:grid-cols-2">{children}</div>;
}
