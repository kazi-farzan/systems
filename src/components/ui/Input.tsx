import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared look for text inputs, selects and textareas: radius 0, 3px border. */
export const fieldClasses = cn(
  "w-full rounded-none border-3 border-ink bg-surface px-3 py-2 text-body text-ink",
  "placeholder:text-muted",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-pink aria-invalid:shadow-[4px_4px_0_var(--color-pink)]",
);

type FieldWrapperProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
  className?: string;
};

/** Label + control + hint/error, wired together for screen readers. */
function FieldWrapper({ id, label, hint, error, children, className }: FieldWrapperProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {children(describedBy)}
      {hint && (
        <p id={hintId} className="text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="font-bold">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}

type InputProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldWrapper id={inputId} label={label} hint={hint} error={error} className={className}>
      {(describedBy) => (
        <input
          id={inputId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={fieldClasses}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}

type SelectProps = Omit<ComponentProps<"select">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

export function Select({ label, hint, error, id, className, children, ...props }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <FieldWrapper id={selectId} label={label} hint={hint} error={error} className={className}>
      {(describedBy) => (
        <select
          id={selectId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={cn(fieldClasses, "cursor-pointer")}
          {...props}
        >
          {children}
        </select>
      )}
    </FieldWrapper>
  );
}
