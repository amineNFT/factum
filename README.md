# FACTUM — On-Chain Media Fact-Check Registry

A public registry where the verdict on an online claim is decided by **independent
AI validators**, not a single authority. Submit a URL (and an optional claim); a
GenLayer Intelligent Contract fetches the live page on-chain, asks a leader
validator to classify it, and other validators independently re-fetch and
re-classify. The record is only written when they **agree on the verdict**.

Built on [GenLayer](https://genlayer.com) Optimistic Democracy, running on the
**Bradbury testnet**.

## The verdict

Every claim is reduced to one comparable, reproducible label:

| Label | Meaning |
|---|---|
| `TRUE` | central claim is accurate and well-supported |
| `FALSE` | central claim is factually wrong or fabricated |
| `MISLEADING` | contains truth but distorts or omits key context |
| `SATIRE` | clearly comedic/parody, not meant as literal fact |
| `UNVERIFIABLE` | insufficient or inaccessible evidence |

A one-sentence justification rides along with each verdict, but validators only
need to **agree on the label** — wording may differ. Errors are sorted into a
fixed taxonomy (`EXPECTED / EXTERNAL / TRANSIENT / LLM_ERROR`) so a transient
fetch failure on one validator never masquerades as a real disagreement.

## How consensus works

1. **File** — a user submits a `url` and optional `claim`.
2. **Fetch** — the leader renders the live page on-chain (`gl.nondet.web.render`).
3. **Judge** — the leader classifies it with an LLM; validators independently
   re-run the same step and must reproduce the same `classification`
   (`gl.vm.run_nondet_unsafe` with a custom field-level comparator).
4. **Appeal** — anyone can contest a settled verdict, re-running adjudication and
   incrementing the case's appeal count.

## Project layout

```
contracts/fact_check_registry.py   # the Intelligent Contract
scripts/deploy.mjs                 # deploy to Bradbury via genlayer-js
tests/direct/                      # direct-mode contract tests (pytest)
web/                               # Next.js frontend (Vercel root dir)
```

## Develop

### Contract

```bash
pip install genvm-linter genlayer-test
genvm-lint check contracts/fact_check_registry.py   # lint
pytest -q                                           # direct-mode tests
```

### Deploy to Bradbury

1. Copy `.env.example` to `.env` and set `DEPLOYER_PRIVATE_KEY` (fund the address
   via the GenLayer faucet/Studio for Bradbury first).
2. Install and deploy:

   ```bash
   npm install
   npm run deploy        # prints the deployed contract address
   ```

### Frontend

```bash
cd web
npm install
# set NEXT_PUBLIC_CONTRACT_ADDRESS in web/.env.local to the deployed address
npm run dev
```

## Deploy the frontend to Vercel

1. Push to GitHub and import the repo in Vercel.
2. **Root Directory = `web/`**.
3. Set env vars:
   - `NEXT_PUBLIC_CONTRACT_ADDRESS` = deployed contract address
   - `NEXT_PUBLIC_GENLAYER_NETWORK` = `testnetBradbury`
4. Deploy (Next.js preset, default build command).

## Note

Verdicts are subjective determinations produced by AI validators and are not
legal, medical, or professional advice.
