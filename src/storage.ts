import type { StorageAdapter } from "grammy";

// Domain data storage — wraps the toolkit's StorageAdapter (Redis in prod,
// in-memory in dev/test) to persist durable bot data across restarts.

export interface Wallet {
  address: string;
  chain: string;
  balance: string;
  tokenInventory: string[];
}

export interface Finding {
  id: string;
  timestamp: number;
  walletAddress: string;
  chain: string;
  probeType: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
}

export interface Report {
  id: string;
  chatId: number;
  createdAt: number;
  findingsSummary: string;
  findings: Finding[];
  recommendedActions: string[];
}

export interface ScanJob {
  chatId: number;
  schedule: "daily" | "weekly" | "paused";
  targetChains: string[];
  targetAddresses: string[];
  status: "active" | "paused" | "error";
  lastScanAt?: number;
  nextScanAt?: number;
}

export interface Operator {
  telegramId: number;
  scanSchedule: "daily" | "weekly" | "paused";
  targetChains: string[];
}

export class DomainStorage {
  constructor(private readonly adapter: StorageAdapter<unknown>) {}

  private async get<T>(key: string): Promise<T | undefined> {
    return this.adapter.read(key) as Promise<T | undefined>;
  }

  private async set(key: string, value: unknown): Promise<void> {
    await this.adapter.write(key, value as never);
  }

  private async remove(key: string): Promise<void> {
    await this.adapter.delete(key);
  }

  // --- Operator ---

  async getOperator(chatId: number): Promise<Operator | undefined> {
    return this.get<Operator>(`op:${chatId}`);
  }

  async setOperator(operator: Operator): Promise<void> {
    await this.set(`op:${operator.telegramId}`, operator);
  }

  // --- ScanJob ---

  async getScanJob(chatId: number): Promise<ScanJob | undefined> {
    return this.get<ScanJob>(`job:${chatId}`);
  }

  async setScanJob(job: ScanJob): Promise<void> {
    await this.set(`job:${job.chatId}`, job);
  }

  // --- Wallet ---

  async getWallet(chatId: number, address: string): Promise<Wallet | undefined> {
    return this.get<Wallet>(`wallet:${chatId}:${address.toLowerCase()}`);
  }

  async setWallet(chatId: number, wallet: Wallet): Promise<void> {
    await this.set(`wallet:${chatId}:${wallet.address.toLowerCase()}`, wallet);
  }

  async listWallets(chatId: number): Promise<Wallet[]> {
    const job = await this.getScanJob(chatId);
    if (!job) return [];
    const wallets: Wallet[] = [];
    for (const addr of job.targetAddresses) {
      const w = await this.getWallet(chatId, addr);
      if (w) wallets.push(w);
    }
    return wallets;
  }

  // --- Report ---

  async getReport(chatId: number, reportId: string): Promise<Report | undefined> {
    return this.get<Report>(`report:${chatId}:${reportId}`);
  }

  async setReport(report: Report): Promise<void> {
    await this.set(`report:${report.chatId}:${report.id}`, report);
  }

  async listReports(chatId: number, limit = 10): Promise<Report[]> {
    const reports: Report[] = [];
    for (const addr of (await this.getScanJob(chatId))?.targetAddresses ?? []) {
      const w = await this.getWallet(chatId, addr);
      if (w) {
        const findingId = `f:${chatId}:${addr}`;
        const finding = await this.get<Finding>(`finding:${findingId}`);
        if (finding) {
          const reportId = `r:${chatId}:${addr}`;
          const report = await this.getReport(chatId, reportId);
          if (report) reports.push(report);
        }
      }
    }
    return reports.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  }

  // --- Finding ---

  async getFinding(chatId: number, findingId: string): Promise<Finding | undefined> {
    return this.get<Finding>(`finding:${findingId}`);
  }

  async setFinding(finding: Finding): Promise<void> {
    // Extract chatId from findingId format "f:{chatId}:{address}"
    const parts = finding.id.split(":");
    const chatId = parseInt(parts[1], 10);
    await this.set(`finding:${finding.id}`, finding);
  }

  async listFindings(chatId: number): Promise<Finding[]> {
    const findings: Finding[] = [];
    const job = await this.getScanJob(chatId);
    if (!job) return [];
    for (const addr of job.targetAddresses) {
      const findingId = `f:${chatId}:${addr}`;
      const f = await this.getFinding(chatId, findingId);
      if (f) findings.push(f);
    }
    return findings.sort((a, b) => b.timestamp - a.timestamp);
  }
}
