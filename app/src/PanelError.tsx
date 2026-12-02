import { Component, type ReactNode } from "react";

// Catches render crashes inside ONE dock panel (bad cached data, a half-saved
// edit, an unexpected API shape) and contains them: the rest of the app keeps
// running, and the user gets Retry / Hide instead of a blank white window.
export default class PanelErrorBoundary extends Component<
  { panel: string; title: string; onHide: () => void; children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };

  static getDerivedStateFromError(e: unknown): { error: string } {
    return { error: e instanceof Error ? e.message : String(e) };
  }

  componentDidCatch(): void {
    // Swallowed here on purpose: the fallback UI below is the report.
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="panel">
          <div className="panel-card" style={{ borderColor: "var(--red)" }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>⚠ {this.props.title} crashed</div>
            <div className="muted" dir="auto" style={{ fontSize: 12, marginBottom: 8, overflowWrap: "anywhere" }}>
              {this.state.error}
            </div>
            <div className="row">
              <button className="primary" onClick={() => this.setState({ error: null })}>
                ↻ Retry
              </button>
              <button onClick={this.props.onHide}>Hide panel</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
