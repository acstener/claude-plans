import { useState, useEffect, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface PlanMeta {
  name: string;
  modified: string;
  timestamp: number;
  size: number;
}

interface GroupedPlans {
  label: string;
  plans: PlanMeta[];
}

function getDateGroup(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const now = new Date();

  // Reset times to midnight for comparison
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const planDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffDays = Math.floor((today.getTime() - planDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "This Week";
  if (diffDays < 30) return "This Month";
  if (diffDays < 365) return "Earlier This Year";
  return "Older";
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const planDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((today.getTime() - planDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  if (diffDays < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function App() {
  const [plans, setPlans] = useState<PlanMeta[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    try {
      const result = await invoke<PlanMeta[]>("list_plans");
      setPlans(result);
      if (result.length > 0) {
        selectPlan(result[0].name);
      }
    } catch (error) {
      console.error("Failed to load plans:", error);
    } finally {
      setLoading(false);
    }
  }

  async function selectPlan(name: string) {
    setSelectedPlan(name);
    try {
      const result = await invoke<string>("read_plan", { name });
      setContent(result);
    } catch (error) {
      console.error("Failed to read plan:", error);
      setContent("Failed to load plan content.");
    }
  }

  // Group plans by date
  const groupedPlans = useMemo((): GroupedPlans[] => {
    const groups: Map<string, PlanMeta[]> = new Map();
    const order = ["Today", "Yesterday", "This Week", "This Month", "Earlier This Year", "Older"];

    for (const plan of plans) {
      const group = getDateGroup(plan.timestamp);
      if (!groups.has(group)) {
        groups.set(group, []);
      }
      groups.get(group)!.push(plan);
    }

    return order
      .filter(label => groups.has(label))
      .map(label => ({ label, plans: groups.get(label)! }));
  }, [plans]);

  // Extract title from first h1 or use filename
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : selectedPlan || "";

  if (loading) {
    return (
      <div className="app loading">
        <span className="loader">Loading plans...</span>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Plans</div>
          <div className="sidebar-count">{plans.length} files</div>
        </div>

        <div className="list">
          {groupedPlans.map((group) => (
            <div key={group.label} className="plan-group">
              <div className="group-label">{group.label}</div>
              {group.plans.map((plan) => (
                <button
                  key={plan.name}
                  className={`plan-item ${selectedPlan === plan.name ? "active" : ""}`}
                  onClick={() => selectPlan(plan.name)}
                >
                  <div className="plan-name">{plan.name}</div>
                  <div className="plan-date">{formatTime(plan.timestamp)}</div>
                </button>
              ))}
            </div>
          ))}

          {plans.length === 0 && (
            <div className="empty">No plans found in ~/.claude/plans/</div>
          )}
        </div>
      </aside>

      {/* Content */}
      <main className="content-area">
        {selectedPlan ? (
          <>
            <header className="content-header">
              <h1 className="content-title">{title}</h1>
              <div className="content-meta">{selectedPlan}.md</div>
            </header>

            <div className="content">
              <article className="markdown">
                <ReactMarkdown
                  components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || "");
                      const isInline = !match;

                      return isInline ? (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      ) : (
                        <SyntaxHighlighter
                          style={oneDark}
                          language={match[1]}
                          PreTag="div"
                          customStyle={{
                            margin: "20px 0",
                            borderRadius: "8px",
                            fontSize: "13px",
                            background: "#1c1c1c",
                          }}
                        >
                          {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                      );
                    },
                  }}
                >
                  {content}
                </ReactMarkdown>
              </article>
            </div>
          </>
        ) : (
          <div className="empty-content">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
            <p>Select a plan to view</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
