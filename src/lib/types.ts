export type RoomCategory = 'climat' | 'sante' | 'insolite' | 'espace';

export interface Exhibit {
  id: string;
  title: string;
  year: number; // 2006 à 2046
  room: RoomCategory;
  era: 'reel' | 'futur'; // 2006-2026 vs 2027-2046
  summary: string;
  story: string;
  inventor: string;
  location: string;
  impactPeopleMillions: number; // Indicateur audité par Data Detective
  sourceLabel: string;
  verified: boolean;
  addedBy?: 'museum' | 'mcp';
  createdAt?: string;
}

export interface GuidedTourStop {
  order: number;
  exhibit: Exhibit;
  curatorNote: string;
}

export interface GuidedTour {
  title: string;
  theme: string;
  estimatedMinutes: number;
  stops: GuidedTourStop[];
}

export type AnomalyType = 'duplicate' | 'missing_value' | 'outlier';

export interface AuditDecision {
  id: string;
  anomalyType: AnomalyType;
  anomalyLabel: string;
  action: 'accepted_fix' | 'flagged_for_review';
  reason: string;
  initialValue: number;
  correctedValue: number;
  delta: number;
  createdAt: string;
}

export interface AuditSnapshot {
  verifiedCount: number;
  totalCount: number;
  totalImpactMillions: number;
  formula: string;
  sources: Array<{
    id: string;
    title: string;
    year: number;
    impactPeopleMillions: number;
    sourceLabel: string;
    verified: boolean;
  }>;
  decisions: AuditDecision[];
}

export interface CopilotStats {
  totalCalls: number;
  degradedCalls: number;
  uncertainAnswers: number;
  model: string;
  groqConfigured: boolean;
  storageBackend: 'upstash-redis' | 'memory';
}

export interface CopilotResponse {
  answer: string;
  mode: 'groq' | 'degraded';
  uncertain: boolean;
  reason?: string;
  citedExhibits: Array<{ id: string; title: string; year: number; room: RoomCategory }>;
  stats: {
    callsForThisRequest: number;
    totalCalls: number;
    model: string;
  };
}

export interface FakeFactBrick {
  id: string;
  exhibitId: string;
  fakeFact: string;
  trueFact: string;
  year: number;
  room: RoomCategory;
}
