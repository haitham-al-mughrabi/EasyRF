export default function StatusBar({ items }: { items: { label: string; title?: string; tone?: "ok" | "warn" | "bad" }[] }) {
  return (
    <div className="statusbar">
      {items.map((it, i) => (
        <span key={i} className={`status-item${it.tone ? ` ${it.tone}` : ""}`} title={it.title ?? it.label}>
          {it.label}
        </span>
      ))}
    </div>
  );
}
