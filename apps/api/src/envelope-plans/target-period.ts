import type { Prisma } from '@prisma/client';
import { addIsoDays, type CycleSettings } from '../cycles/cycle-period.domain.js';
import { EnvelopePlanRepository } from './envelope-plan.repository.js';
import { cycleAndPeriodAt } from '../cycles/cycle-settings-at.js';

/** Current half for this slot, or its next half. Never infer ownership from money rows. */
export async function targetPeriodFor(
  tx: Prisma.TransactionClient,
  budgetId: string,
  slot: 'FIRST' | 'SECOND',
  today: string,
  settings: CycleSettings,
): Promise<{ start: string; end: string }> {
  const actual = await cycleAndPeriodAt(tx, budgetId, today, settings);
  let selected = actual;
  while (selected.period.id !== slot) {
    selected = await cycleAndPeriodAt(tx, budgetId, addIsoDays(selected.period.end, 1), settings);
  }
  return { start: selected.period.start, end: selected.period.end };
}

/** Persisted target only: no rule fallback and no period creation on a read. */
export async function targetPeriodStateFor(
  tx: Prisma.TransactionClient,
  budgetId: string,
  envelopeId: string,
  slot: 'FIRST' | 'SECOND',
  today: string,
  settings: CycleSettings,
) {
  const range = await targetPeriodFor(tx, budgetId, slot, today, settings);
  const saved = await new EnvelopePlanRepository().findPeriodTarget(
    tx,
    budgetId,
    envelopeId,
    range.start,
  );
  return {
    ...range,
    targetMinor: saved?.targetMinor?.toString() ?? null,
    targetStatus: saved?.targetStatus ?? ('UNSET' as const),
  };
}
