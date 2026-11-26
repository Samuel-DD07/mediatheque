export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <p role="status" className="text-muted-foreground">
      {label}
    </p>
  );
}
