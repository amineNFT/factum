import type { FactRecord } from '@/lib/genlayer';
import VerdictStamp, { verdictColor } from './VerdictStamp';

function shortAddr(addr: string): string {
  if (!addr || addr.length < 12) return addr || 'unknown';
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function Dossier({
  record,
  onAppeal,
  appealing,
  canAppeal,
  justRevealed,
}: {
  record: FactRecord;
  onAppeal: (id: number) => void;
  appealing: boolean;
  canAppeal: boolean;
  justRevealed?: boolean;
}) {
  const caseNo = `FC-${String(record.id).padStart(4, '0')}`;
  return (
    <article
      className="dossier"
      style={{ ['--verdict' as string]: verdictColor(record.classification) }}
    >
      <div className="dossier__top">
        <div style={{ minWidth: 0 }}>
          <div className="dossier__meta">
            Case {caseNo} · {hostname(record.url)}
            {record.appeals > 0 && (
              <span className="appeal-flag">
                Appealed ×{record.appeals}
              </span>
            )}
          </div>
          <h3 className="dossier__claim">
            {record.claim?.trim()
              ? record.claim
              : `Central assertion of ${hostname(record.url)}`}
          </h3>
          <a
            className="dossier__url"
            href={record.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {record.url}
          </a>
        </div>
        <VerdictStamp
          classification={record.classification}
          reveal={justRevealed}
        />
      </div>

      <div className="dossier__justification">
        <span className="q">“</span>
        {record.justification}
      </div>

      <div className="dossier__foot">
        <span className="dossier__footmeta">
          Filed by {shortAddr(record.submitter)} · Status {record.status}
        </span>
        <button
          className="btn btn--ghost btn--small"
          onClick={() => onAppeal(record.id)}
          disabled={appealing || !canAppeal}
          title={
            canAppeal
              ? 'Escalate to a larger validator panel for re-adjudication'
              : 'Connect a wallet to appeal'
          }
        >
          {appealing ? 'Escalating…' : 'Appeal verdict'}
        </button>
      </div>
    </article>
  );
}
