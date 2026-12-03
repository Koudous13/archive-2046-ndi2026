import { z } from 'zod';
import { getAllExhibits, getAuditDecisions, saveAuditDecision } from './store';
import type { AnomalyType, AuditDecision, AuditSnapshot, Exhibit } from './types';

export interface AnomalyScenario {
  type: AnomalyType;
  label: string;
  shortTitle: string;
  description: string;
  affectedExhibitId: string;
  compute: (verifiedExhibits: Exhibit[], baselineTotal: number) => {
    corruptedTotal: number;
    correctedTotal: number;
    delta: number;
    explanation: string;
    corruptedRowLabel: string;
  };
}

export function roundOne(n: number): number {
  return Math.round(n * 10) / 10;
}

export const ANOMALY_SCENARIOS: Record<AnomalyType, AnomalyScenario> = {
  duplicate: {
    type: 'duplicate',
    label: 'Doublon d’archive détecté (ARNm 2020 compté 2 fois)',
    shortTitle: 'Doublon',
    description:
      "Lors de la reconstruction des souvenirs de 2046, la fiche « Plateforme vaccinale à ARN messager » (1 200 M) a été importée deux fois dans la somme.",
    affectedExhibitId: 'arnm-2020',
    compute: (verifiedExhibits, baselineTotal) => {
      const target = verifiedExhibits.find((e) => e.id === 'arnm-2020') ?? verifiedExhibits[0];
      const extra = target ? target.impactPeopleMillions : 1200;
      const corruptedTotal = roundOne(baselineTotal + extra);
      return {
        corruptedTotal,
        correctedTotal: baselineTotal,
        delta: roundOne(baselineTotal - corruptedTotal),
        explanation: `L'archive "${target?.title ?? 'ARNm'}" (${extra} M) apparaît en double. Supprimer le doublon ramène l'indicateur de ${corruptedTotal.toLocaleString('fr-FR')} M à ${baselineTotal.toLocaleString('fr-FR')} M.`,
        corruptedRowLabel: `${target?.title ?? 'Archive'} — comptée 2x (+${extra} M en trop)`,
      };
    },
  },
  missing_value: {
    type: 'missing_value',
    label: 'Donnée manquante (Dessalinisation solaire 2042 à 0)',
    shortTitle: 'Donnée manquante',
    description:
      "Le champ d'impact de la fiche « Membranes graphène de dessalinisation solaire passive » (680 M) a été effacé par le glitch mémoire et remplacé par 0.",
    affectedExhibitId: 'dessal-passif-2042',
    compute: (verifiedExhibits, baselineTotal) => {
      const target =
        verifiedExhibits.find((e) => e.id === 'dessal-passif-2042') ?? verifiedExhibits[0];
      const missing = target ? target.impactPeopleMillions : 680;
      const corruptedTotal = roundOne(baselineTotal - missing);
      return {
        corruptedTotal,
        correctedTotal: baselineTotal,
        delta: roundOne(baselineTotal - corruptedTotal),
        explanation: `Sans la valeur source (${missing} M) de "${target?.title ?? 'Dessalinisation'}", le bilan mondial est sous-estimé de ${missing} M.`,
        corruptedRowLabel: `${target?.title ?? 'Archive'} — valeur effacée (0 au lieu de ${missing} M)`,
      };
    },
  },
  outlier: {
    type: 'outlier',
    label: 'Valeur aberrante ×10 (Condenseur de rosée Lépine 2025)',
    shortTitle: 'Valeur aberrante',
    description:
      "Une erreur d'unité (milliers confondus avec millions) gonfle la fiche « Condenseur solaire de rosée » de 14 M à 140 M.",
    affectedExhibitId: 'lepine-eau-2025',
    compute: (verifiedExhibits, baselineTotal) => {
      const target =
        verifiedExhibits.find((e) => e.id === 'lepine-eau-2025') ?? verifiedExhibits[0];
      const realVal = target ? target.impactPeopleMillions : 14;
      const inflatedVal = roundOne(realVal * 10);
      const diff = roundOne(inflatedVal - realVal);
      const corruptedTotal = roundOne(baselineTotal + diff);
      return {
        corruptedTotal,
        correctedTotal: baselineTotal,
        delta: roundOne(baselineTotal - corruptedTotal),
        explanation: `La source officielle indique ${realVal} M, et non ${inflatedVal} M. La correction d'unité retire +${diff} M surestimés.`,
        corruptedRowLabel: `${target?.title ?? 'Archive'} — saisie à ${inflatedVal} M au lieu de ${realVal} M`,
      };
    },
  },
};

export const CreateDecisionSchema = z.object({
  anomalyType: z.enum(['duplicate', 'missing_value', 'outlier']),
  action: z.enum(['accepted_fix', 'flagged_for_review']),
  reason: z.string().trim().min(3, 'Merci d’indiquer un court motif (3 caractères min).').max(240),
});

export async function getAuditSnapshot(): Promise<AuditSnapshot> {
  const exhibits = await getAllExhibits();
  const verified = exhibits.filter((e) => e.verified);
  const totalImpactMillions = roundOne(
    verified.reduce((acc, e) => acc + e.impactPeopleMillions, 0)
  );
  const decisions = await getAuditDecisions();

  return {
    verifiedCount: verified.length,
    totalCount: exhibits.length,
    totalImpactMillions,
    formula:
      'Impact total (M) = Σ impactPeopleMillions pour chaque archive où verified === true (les ajouts éphémères non vérifiés sont exclus par sécurité).',
    sources: exhibits.map((e) => ({
      id: e.id,
      title: e.title,
      year: e.year,
      impactPeopleMillions: e.impactPeopleMillions,
      sourceLabel: e.sourceLabel,
      verified: e.verified,
    })),
    decisions,
  };
}

export async function recordAuditDecision(raw: unknown): Promise<{
  decision: AuditDecision;
  decisions: AuditDecision[];
}> {
  const parsed = CreateDecisionSchema.parse(raw);
  const exhibits = await getAllExhibits();
  const verified = exhibits.filter((e) => e.verified);
  const baselineTotal = roundOne(verified.reduce((acc, e) => acc + e.impactPeopleMillions, 0));
  const scenario = ANOMALY_SCENARIOS[parsed.anomalyType];
  const sim = scenario.compute(verified, baselineTotal);

  const decision: AuditDecision = {
    id: `dec-${Date.now().toString(36)}`,
    anomalyType: parsed.anomalyType,
    anomalyLabel: scenario.label,
    action: parsed.action,
    reason: parsed.reason,
    initialValue: sim.corruptedTotal,
    correctedValue: sim.correctedTotal,
    delta: sim.delta,
    createdAt: new Date().toISOString(),
  };

  const decisions = await saveAuditDecision(decision);
  return { decision, decisions };
}
