import type { ReactNode } from "react";

type PanelProps = {
  title: string;
  children: ReactNode;
};

export function Panel({ title, children }: PanelProps) {
  return (
    <section className="grid gap-4 p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </section>
  );
}
