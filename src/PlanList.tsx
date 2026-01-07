interface PlanMeta {
  name: string;
  modified: string;
  size: number;
}

interface Props {
  plans: PlanMeta[];
  onSelect: (name: string) => void;
}

function PlanList({ plans, onSelect }: Props) {
  return (
    <div className="app">
      <header className="header">
        <div className="title">Plans</div>
        <div className="count">{plans.length} files</div>
      </header>

      <div className="list">
        {plans.map((plan) => (
          <button
            key={plan.name}
            className="plan-item"
            onClick={() => onSelect(plan.name)}
          >
            <div className="plan-name">{plan.name}</div>
            <div className="plan-date">{plan.modified}</div>
          </button>
        ))}

        {plans.length === 0 && (
          <div className="empty">No plans found in ~/.claude/plans/</div>
        )}
      </div>
    </div>
  );
}

export default PlanList;
