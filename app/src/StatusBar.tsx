export type StatusItem = {
  label: string;
  title?: string;
  tone?: "ok" | "warn" | "bad";
  onClick?: () => void;
};

export default function StatusBar({ items }: { items: StatusItem[] }) {
  return (
    <div className="statusbar">
      {items.map((it, i) => (
        <span
          key={i}
          className={`status-item${it.tone ? ` ${it.tone}` : ""}${it.onClick ? " clickable" : ""}`}
          title={it.onClick ? `${it.title ?? it.label} — click` : it.title ?? it.label}
          onClick={it.onClick}
        >
          {it.label}
        </span>
      ))}
    </div>
  );
}
