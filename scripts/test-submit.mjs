import 'dotenv/config';
import { createClient, createAccount } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';
import { TransactionStatus } from 'genlayer-js/types';

// --- config ----------------------------------------------------------------
const CONTRACT = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
  '0x195741790Aa95c26A97308bF1574707E9668655C';

// A stable page with an obvious factual determination.
const URL = process.argv[2] || 'https://example.com';
const CLAIM =
  process.argv[3] ||
  'This domain is reserved for use in illustrative examples in documents.';

// ---------------------------------------------------------------------------
const pk = process.env.DEPLOYER_PRIVATE_KEY;
if (!pk || !/^0x[0-9a-fA-F]{64}$/.test(pk)) {
  console.error('DEPLOYER_PRIVATE_KEY missing or malformed in .env');
  process.exit(1);
}

const account = createAccount(pk);
const client = createClient({ chain: testnetBradbury, account });

console.log(`Contract : ${CONTRACT}`);
console.log(`URL      : ${URL}`);
console.log(`Claim    : ${CLAIM}`);
console.log(`Sender   : ${account.address}\n`);

console.log('Submitting claim to consensus (leader fetches + validators re-run)...');
const txHash = await client.writeContract({
  address: CONTRACT,
  functionName: 'submit_claim',
  args: [URL, CLAIM],
  value: 0n,
});
console.log('tx:', txHash);

const receipt = await client.waitForTransactionReceipt({
  hash: txHash,
  status: TransactionStatus.ACCEPTED,
});

const votes = receipt?.lastRound?.validatorVotesName ?? receipt?.consensus_data;
console.log('\nConsensus:', receipt?.status_name ?? receipt?.status, '| votes:', votes);

// Read back the recorded verdict.
const latest = await client.readContract({
  address: CONTRACT,
  functionName: 'get_latest',
  args: [],
});

console.log('\n--- RECORDED VERDICT -------------------------------------------');
try {
  const r = JSON.parse(latest);
  console.log('  classification :', r.classification);
  console.log('  justification  :', r.justification);
  console.log('  status         :', r.status, '| appeals:', r.appeals, '| id:', r.id);
} catch {
  console.log(latest);
}
console.log('----------------------------------------------------------------');
