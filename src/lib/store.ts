import { Redis } from '@upstash/redis';
import seedExhibits from '@/data/exhibits.json';
import type { AuditDecision, Exhibit } from './types';

const KEYS = {
  extraExhibits: 'archive2046:extra_exhibits',
  auditDecisions: 'archive2046:audit_decisions',
  copilotTotal: 'archive2046:copilot_total_calls',
  copilotDegraded: 'archive2046:copilot_degraded_calls',
  copilotUncertain: 'archive2046:copilot_uncertain_answers',
};

interface MemoryState {
  extraExhibits: Exhibit[];
  auditDecisions: AuditDecision[];
  copilotTotal: number;
  copilotDegraded: number;
  copilotUncertain: number;
}

const globalForStore = globalThis as unknown as {
  __archive2046Memory?: MemoryState;
  __archive2046Redis?: Redis | null;
};

function getMemory(): MemoryState {
  if (!globalForStore.__archive2046Memory) {
    globalForStore.__archive2046Memory = {
      extraExhibits: [],
      auditDecisions: [],
      copilotTotal: 0,
      copilotDegraded: 0,
      copilotUncertain: 0,
    };
  }
  return globalForStore.__archive2046Memory;
}

function getRedis(): Redis | null {
  if (globalForStore.__archive2046Redis !== undefined) {
    return globalForStore.__archive2046Redis;
  }
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    globalForStore.__archive2046Redis = new Redis({ url, token });
  } else {
    globalForStore.__archive2046Redis = null;
  }
  return globalForStore.__archive2046Redis;
}

export function getStorageBackend(): 'upstash-redis' | 'memory' {
  return getRedis() ? 'upstash-redis' : 'memory';
}

export function getSeedExhibits(): Exhibit[] {
  return seedExhibits as Exhibit[];
}

export async function getAllExhibits(): Promise<Exhibit[]> {
  const base = getSeedExhibits();
  const redis = getRedis();
  if (redis) {
    try {
      const extras = (await redis.get<Exhibit[]>(KEYS.extraExhibits)) ?? [];
      return [...base, ...extras].sort((a, b) => a.year - b.year);
    } catch {
      // Fallback silencieux sur mémoire si Redis est momentanément indisponible
    }
  }
  return [...base, ...getMemory().extraExhibits].sort((a, b) => a.year - b.year);
}

export async function addExtraExhibit(exhibit: Exhibit): Promise<Exhibit> {
  const redis = getRedis();
  if (redis) {
    try {
      const current = (await redis.get<Exhibit[]>(KEYS.extraExhibits)) ?? [];
      const next = [...current.slice(-14), exhibit];
      await redis.set(KEYS.extraExhibits, next);
      return exhibit;
    } catch {
      // Fallback mémoire
    }
  }
  const mem = getMemory();
  mem.extraExhibits = [...mem.extraExhibits.slice(-14), exhibit];
  return exhibit;
}

export async function getAuditDecisions(): Promise<AuditDecision[]> {
  const redis = getRedis();
  if (redis) {
    try {
      return (await redis.get<AuditDecision[]>(KEYS.auditDecisions)) ?? [];
    } catch {
      // Fallback mémoire
    }
  }
  return getMemory().auditDecisions;
}

export async function saveAuditDecision(decision: AuditDecision): Promise<AuditDecision[]> {
  const redis = getRedis();
  if (redis) {
    try {
      const current = (await redis.get<AuditDecision[]>(KEYS.auditDecisions)) ?? [];
      const next = [decision, ...current].slice(0, 30);
      await redis.set(KEYS.auditDecisions, next);
      return next;
    } catch {
      // Fallback mémoire
    }
  }
  const mem = getMemory();
  mem.auditDecisions = [decision, ...mem.auditDecisions].slice(0, 30);
  return mem.auditDecisions;
}

export async function incrementCopilotCounters(opts: {
  usedGroq: boolean;
  uncertain: boolean;
}): Promise<{ totalCalls: number; degradedCalls: number; uncertainAnswers: number }> {
  const redis = getRedis();
  if (redis) {
    try {
      const totalCalls = opts.usedGroq
        ? await redis.incr(KEYS.copilotTotal)
        : Number((await redis.get(KEYS.copilotTotal)) ?? 0);
      const degradedCalls = !opts.usedGroq
        ? await redis.incr(KEYS.copilotDegraded)
        : Number((await redis.get(KEYS.copilotDegraded)) ?? 0);
      const uncertainAnswers = opts.uncertain
        ? await redis.incr(KEYS.copilotUncertain)
        : Number((await redis.get(KEYS.copilotUncertain)) ?? 0);
      return { totalCalls, degradedCalls, uncertainAnswers };
    } catch {
      // Fallback mémoire
    }
  }
  const mem = getMemory();
  if (opts.usedGroq) mem.copilotTotal += 1;
  else mem.copilotDegraded += 1;
  if (opts.uncertain) mem.copilotUncertain += 1;
  return {
    totalCalls: mem.copilotTotal,
    degradedCalls: mem.copilotDegraded,
    uncertainAnswers: mem.copilotUncertain,
  };
}

export async function getCopilotCounters(): Promise<{
  totalCalls: number;
  degradedCalls: number;
  uncertainAnswers: number;
}> {
  const redis = getRedis();
  if (redis) {
    try {
      const [total, degraded, uncertain] = await Promise.all([
        redis.get<number>(KEYS.copilotTotal),
        redis.get<number>(KEYS.copilotDegraded),
        redis.get<number>(KEYS.copilotUncertain),
      ]);
      return {
        totalCalls: Number(total ?? 0),
        degradedCalls: Number(degraded ?? 0),
        uncertainAnswers: Number(uncertain ?? 0),
      };
    } catch {
      // Fallback mémoire
    }
  }
  const mem = getMemory();
  return {
    totalCalls: mem.copilotTotal,
    degradedCalls: mem.copilotDegraded,
    uncertainAnswers: mem.copilotUncertain,
  };
}
