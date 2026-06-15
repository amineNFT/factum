import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';
import { TransactionStatus } from 'genlayer-js/types';

export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
  '') as `0x${string}`;

export { TransactionStatus };

export type Classification =
  | 'TRUE'
  | 'FALSE'
  | 'MISLEADING'
  | 'SATIRE'
  | 'UNVERIFIABLE';

export interface FactRecord {
  id: number;
  url: string;
  claim: string;
  classification: Classification;
  justification: string;
  status: 'settled' | 'appealed';
  appeals: number;
  submitter: string;
}

// Read-only client (no wallet). Safe to use anywhere.
export const readClient = createClient({ chain: testnetBradbury });

// Wallet client (browser only). Call inside a click handler after connecting.
export function getWriteClient(address: `0x${string}`) {
  return createClient({
    chain: testnetBradbury,
    account: address,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    provider: (window as any).ethereum,
  });
}

export function hasWallet(): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return typeof window !== 'undefined' && Boolean((window as any).ethereum);
}

// Bradbury network params for the wallet, derived from the genlayer-js chain.
const BRADBURY_HEX_CHAIN_ID = `0x${testnetBradbury.id.toString(16)}`;

function bradburyAddParams() {
  return {
    chainId: BRADBURY_HEX_CHAIN_ID,
    chainName: testnetBradbury.name,
    nativeCurrency: testnetBradbury.nativeCurrency,
    rpcUrls: testnetBradbury.rpcUrls.default.http,
    blockExplorerUrls: testnetBradbury.blockExplorers?.default?.url
      ? [testnetBradbury.blockExplorers.default.url]
      : [],
  };
}

// Ask the wallet to switch to Bradbury, adding the network first if unknown.
export async function ensureBradburyNetwork(): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const eth = (window as any).ethereum;
  if (!eth?.request) return;

  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BRADBURY_HEX_CHAIN_ID }],
    });
  } catch (err: unknown) {
    // 4902 = chain not added to the wallet yet. Add it, then it's selected.
    const code = (err as { code?: number })?.code;
    if (code === 4902 || code === -32603) {
      await eth.request({
        method: 'wallet_addEthereumChain',
        params: [bradburyAddParams()],
      });
    } else {
      throw err;
    }
  }
}

export async function connectWallet(): Promise<`0x${string}`> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const eth = (window as any).ethereum;
  if (!eth) throw new Error('No Ethereum wallet found. Install MetaMask to file claims.');
  const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' });
  if (!accounts?.length) throw new Error('No account authorized.');
  // Make sure the wallet is pointed at Bradbury before any write.
  await ensureBradburyNetwork();
  return accounts[0] as `0x${string}`;
}

// --- Reads -----------------------------------------------------------------

export async function fetchAllRecords(): Promise<FactRecord[]> {
  if (!CONTRACT_ADDRESS) return [];
  const raw = (await readClient.readContract({
    address: CONTRACT_ADDRESS,
    functionName: 'get_all',
    args: [],
  })) as unknown as string;

  if (!raw || raw === '[]') return [];
  try {
    const parsed = JSON.parse(raw) as FactRecord[];
    // newest first for display
    return parsed.sort((a, b) => b.id - a.id);
  } catch {
    return [];
  }
}

// --- Writes (consensus-triggering) -----------------------------------------

export async function submitClaim(
  address: `0x${string}`,
  url: string,
  claim: string,
): Promise<unknown> {
  await ensureBradburyNetwork();
  const client = getWriteClient(address);
  const txHash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName: 'submit_claim',
    args: [url, claim],
    value: 0n,
  });
  return client.waitForTransactionReceipt({
    hash: txHash,
    status: TransactionStatus.ACCEPTED,
  });
}

export async function appealRecord(
  address: `0x${string}`,
  recordId: number,
): Promise<unknown> {
  await ensureBradburyNetwork();
  const client = getWriteClient(address);
  const txHash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName: 'appeal',
    args: [recordId],
    value: 0n,
  });
  return client.waitForTransactionReceipt({
    hash: txHash,
    status: TransactionStatus.ACCEPTED,
  });
}
