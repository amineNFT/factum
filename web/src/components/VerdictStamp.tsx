import type { Classification } from '@/lib/genlayer';

const COLORS: Record<Classification, string> = {
  TRUE: 'var(--v-true)',
  FALSE: 'var(--v-false)',
  MISLEADING: 'var(--v-misleading)',
  SATIRE: 'var(--v-satire)',
  UNVERIFIABLE: 'var(--v-unverifiable)',
};

const SUBLABEL: Record<Classification, string> = {
  TRUE: 'VERIFIED ACCURATE',
  FALSE: 'DEBUNKED',
  MISLEADING: 'LACKS CONTEXT',
  SATIRE: 'NOT LITERAL',
  UNVERIFIABLE: 'NO DETERMINATION',
};

export function verdictColor(c: Classification): string {
  return COLORS[c] ?? 'var(--ink-faint)';
}

export default function VerdictStamp({
  classification,
  reveal = false,
}: {
  classification: Classification;
  reveal?: boolean;
}) {
  return (
    <div
      className={`stamp${reveal ? ' stamp--reveal' : ''}`}
      style={{ ['--verdict' as string]: verdictColor(classification) }}
      role="img"
      aria-label={`Verdict: ${classification}. ${SUBLABEL[classification]}.`}
    >
      <div className="stamp__label">{classification}</div>
      <div className="stamp__sub">{SUBLABEL[classification]}</div>
    </div>
  );
}
