import React from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Cpu, PlayCircle, Scale } from 'lucide-react';
import type { DecisionRuleItem } from '../../data/decisionMatrix.ts';
import type { DecisionRuleTestConfig } from '../../types/transit.ts';

interface DecisionMatrixCardProps {
  rule: DecisionRuleItem;
  expanded: boolean;
  onToggleExpand: () => void;
  onTestRule: (ruleId: string, config: DecisionRuleTestConfig) => void;
}

export const DecisionMatrixCard: React.FC<DecisionMatrixCardProps> = ({
  rule,
  expanded,
  onToggleExpand,
  onTestRule,
}) => {
  return (
    <article className="prismatic-card flex flex-col justify-between rounded-3xl p-5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
            <Cpu className="h-3 w-3" />
            {rule.category}
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            className="tactile-btn rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={expanded ? 'Collapse rule details' : 'Expand rule details'}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        <h3 className="font-display mt-2 text-base font-extrabold">{rule.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <strong className="text-slate-800 dark:text-slate-100">Problem:</strong> {rule.problem}
        </p>

        <div className="prismatic-subcard mt-3 rounded-2xl p-3 text-xs">
          <p className="font-bold text-indigo-700 dark:text-cyan-300">Telemetry Signal</p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{rule.signal}</p>
        </div>

        {expanded && (
          <div className="animate-panel-in mt-3 space-y-2.5 text-xs">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800/70 dark:bg-emerald-950/35">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">If-Then Decision Rule</p>
              <p className="mt-0.5 font-mono-timer text-[11px] leading-relaxed text-emerald-950 dark:text-emerald-100">
                {rule.ifThenRule}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800/70 dark:bg-amber-950/35">
              <p className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                <Scale className="h-3.5 w-3.5" />
                Trade-off Reasoned
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-950 dark:text-amber-100">
                {rule.tradeOff}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-[#2E3646]">
        <button
          type="button"
          onClick={onToggleExpand}
          className="tactile-btn text-xs font-bold text-indigo-600 hover:underline dark:text-cyan-400"
        >
          {expanded ? 'Hide Reasoning' : 'Inspect Rule & Trade-off'}
        </button>

        <button
          type="button"
          onClick={() => onTestRule(rule.id, rule.testConfig)}
          className="electric-cta tactile-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white"
        >
          <PlayCircle className="h-3.5 w-3.5" />
          Test This in Simulator
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </article>
  );
};
