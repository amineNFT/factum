'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CONTRACT_ADDRESS,
  appealRecord,
  connectWallet,
  fetchAllRecords,
  hasWallet,
  submitClaim,
  type FactRecord,
} from '@/lib/genlayer';
import Dossier from '@/components/Dossier';

const NETWORK = process.env.NEXT_PUBLIC_GENLAYER_NETWORK || 'testnetBradbury';

export default function Home() {
  const [records, setRecords] = useState<FactRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<`0x${string}` | null>(null);
  const [url, setUrl] = useState('');
  const [claim, setClaim] = useState('');
  const [pending, setPending] = useState(false);
  const [appealingId, setAppealingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [lastRevealed, setLastRevealed] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchAllRecords();
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onConnect = async () => {
    setError('');
    try {
      const addr = await connectWallet();
      setAccount(addr);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not connect wallet.');
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!CONTRACT_ADDRESS) {
      setError('No contract address configured. Set NEXT_PUBLIC_CONTRACT_ADDRESS.');
      return;
    }
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setError('Enter a full URL beginning with http:// or https://');
      return;
    }

    let addr = account;
    if (!addr) {
      try {
        addr = await connectWallet();
        setAccount(addr);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Wallet connection required.');
        return;
      }
    }

    const knownIds = new Set(records.map((r) => r.id));
    setPending(true);
    try {
      await submitClaim(addr, trimmed, claim.trim());
      const fresh = await fetchAllRecords();
      setRecords(fresh);
      const added = fresh.find((r) => !knownIds.has(r.id));
      if (added) setLastRevealed(added.id);
      setUrl('');
      setClaim('');
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : 'Submission failed. The validators may have disagreed — try again.',
      );
    } finally {
      setPending(false);
    }
  };

  const onAppeal = async (id: number) => {
    setError('');
    let addr = account;
    if (!addr) {
      try {
        addr = await connectWallet();
        setAccount(addr);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Wallet connection required.');
        return;
      }
    }
    setAppealingId(id);
    try {
      await appealRecord(addr, id);
      const fresh = await fetchAllRecords();
      setRecords(fresh);
      setLastRevealed(id);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Appeal failed. Try again.');
    } finally {
      setAppealingId(null);
    }
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <main className="shell">
      <header className="masthead">
        <div className="masthead__topline">
          <span>Vol. I · On-Chain Edition</span>
          <span>No. {records.length}</span>
          <span>Network · {NETWORK}</span>
        </div>
        <h1 className="masthead__title">FACTUM</h1>
        <div className="masthead__sub">
          <span>
            <strong>The On-Chain Media Fact-Check Registry</strong> — verdicts
            decided by independent AI validators.
          </span>
          <span>{today}</span>
        </div>
      </header>

      <section className="protocol" aria-label="How it works">
        <div className="protocol__step">
          <div className="protocol__num">01 / FILE</div>
          <div className="protocol__txt">
            Submit a <b>URL</b> and an optional claim to put on the record.
          </div>
        </div>
        <div className="protocol__step">
          <div className="protocol__num">02 / FETCH</div>
          <div className="protocol__txt">
            A <b>leader validator</b> fetches the live page directly on-chain.
          </div>
        </div>
        <div className="protocol__step">
          <div className="protocol__num">03 / JUDGE</div>
          <div className="protocol__txt">
            Validators independently classify it and must <b>agree</b> on the verdict.
          </div>
        </div>
        <div className="protocol__step">
          <div className="protocol__num">04 / APPEAL</div>
          <div className="protocol__txt">
            Contest a verdict to escalate it to a <b>larger panel</b>.
          </div>
        </div>
      </section>

      <div className="grid">
        {/* ---- submission console ---- */}
        <aside>
          <div className="console">
            <div className="console__head">
              <span className="console__title">File a claim</span>
              <span className="tag">Consensus write</span>
            </div>
            <div className="console__body">
              {error && <div className="alert alert--err">{error}</div>}
              {!CONTRACT_ADDRESS && (
                <div className="alert alert--info">
                  No contract configured yet. Deploy the registry and set{' '}
                  <code>NEXT_PUBLIC_CONTRACT_ADDRESS</code>.
                </div>
              )}

              <form onSubmit={onSubmit}>
                <div className="field">
                  <label className="label" htmlFor="url">
                    Source URL
                  </label>
                  <input
                    id="url"
                    className="input"
                    type="url"
                    inputMode="url"
                    placeholder="https://example.com/article"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={pending}
                    required
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="claim">
                    Claim <span className="opt">(optional)</span>
                  </label>
                  <textarea
                    id="claim"
                    className="textarea"
                    placeholder="The specific statement to fact-check. Leave blank to judge the page's central assertion."
                    value={claim}
                    onChange={(e) => setClaim(e.target.value)}
                    disabled={pending}
                  />
                </div>
                <button className="btn" type="submit" disabled={pending}>
                  {pending ? 'Submitting to consensus…' : 'Submit for adjudication'}
                </button>
              </form>

              {account ? (
                <div className="wallet-line">
                  Wallet · {account.slice(0, 6)}…{account.slice(-4)}
                </div>
              ) : (
                <button
                  className="btn btn--ghost"
                  style={{ marginTop: 14 }}
                  onClick={onConnect}
                  type="button"
                >
                  {hasWallet() ? 'Connect wallet' : 'Install a wallet to file'}
                </button>
              )}

              <p className="note">
                Verdicts are subjective determinations produced by AI validators,
                not legal or professional advice. Each verdict is reproduced
                independently and recorded on the Bradbury testnet.
              </p>
            </div>
          </div>
        </aside>

        {/* ---- registry feed ---- */}
        <section>
          <div className="feed__bar">
            <h2>The Record</h2>
            <span className="feed__count">
              {records.length} {records.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {pending && (
            <div className="pending" role="status" aria-live="polite">
              <div className="pending__seal">SEAL</div>
              <div className="pending__title">Validators deliberating</div>
              <div className="pending__txt">
                Fetching the page and reaching consensus
                <span className="dots" />
              </div>
            </div>
          )}

          {loading ? (
            <>
              <div className="skeleton" />
              <div className="skeleton" />
            </>
          ) : records.length === 0 && !pending ? (
            <div className="empty">
              <div className="empty__mark">¶</div>
              <p>The record is empty. File the first claim to open a case.</p>
            </div>
          ) : (
            records.map((r) => (
              <Dossier
                key={r.id}
                record={r}
                onAppeal={onAppeal}
                appealing={appealingId === r.id}
                canAppeal={Boolean(CONTRACT_ADDRESS)}
                justRevealed={lastRevealed === r.id}
              />
            ))
          )}
        </section>
      </div>

      <footer className="colophon">
        <span>FACTUM · Intelligent-contract fact-check registry</span>
        <span>Powered by GenLayer Optimistic Democracy</span>
      </footer>
    </main>
  );
}
