import { memo } from "react";
import { ChevronRight } from "lucide-react";
import { computeBreadcrumb } from "./robotEditorPower";

type Props = {
  content: string;
  line: number;
  onJump: (line: number) => void;
};

function BreadcrumbComp({ content, line, onJump }: Props) {
  let crumb = { section: "", testOrKeyword: "", control: "", line };
  try {
    crumb = computeBreadcrumb(content ?? "", line ?? 1);
  } catch { /* ignore */ }
  const parts: { label: string; target?: number }[] = [];
  if (crumb.section) parts.push({ label: crumb.section });
  if (crumb.testOrKeyword) {
    // Find definition line for click-to-jump.
    let target: number | undefined;
    try {
      const lines = (content ?? "").split("\n");
      for (let i = 0; i < lines.length; i++) {
        const raw = lines[i] ?? "";
        if (/^[^\s#*|]/.test(raw) && raw.trim() === crumb.testOrKeyword) { target = i + 1; break; }
      }
    } catch { /* ignore */ }
    parts.push({ label: crumb.testOrKeyword, target });
  }
  if (crumb.control) parts.push({ label: crumb.control });
  if (!parts.length) return null;
  return (
    <div className="ed-breadcrumb" aria-label="Editor breadcrumb">
      {parts.map((p, i) => (
        <span key={i} className="ed-crumb-part">
          {i > 0 && <ChevronRight size={12} aria-hidden />}
          {p.target ? (
            <button className="ed-crumb-btn" title={`Go to line ${p.target}`} onClick={() => onJump(p.target as number)}>
              {p.label}
            </button>
          ) : (
            <span className="ed-crumb-tx">{p.label}</span>
          )}
        </span>
      ))}
      <span className="ed-crumb-line muted">:{line}</span>
    </div>
  );
}

const EditorBreadcrumb = memo(BreadcrumbComp);
export default EditorBreadcrumb;
