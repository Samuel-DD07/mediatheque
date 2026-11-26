import { useId, type ComponentProps } from "react";
import { cn } from "../lib/utils";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string | undefined;
};

// Le label est relié au champ (clic sur le label = focus), et le message d'erreur est lu
// par les lecteurs d'écran grâce à aria-describedby.
export function Field({ label, error, className, ...inputProps }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={cn("rounded border bg-transparent px-2 py-1", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
