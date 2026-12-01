import type { Prisma } from '@prisma/client';
import { it, expect, vi } from 'vitest';
import { targetPeriodStateFor } from './target-period.js';
const settings = { timezone: 'Asia/Yekaterinburg', cycleStartDay: 10, periodBoundaryOffset: 15 };
it.each([
  [6000000n, 'CONFIRMED'],
  [0n, 'CONFIRMED'],
  [6500000n, 'DRAFT'],
  [null, 'UNSET'],
] as const)(
  'reads persisted %s/%s without a rule fallback or writes',
  async (targetMinor, targetStatus) => {
    const find = vi
      .fn()
      .mockResolvedValue(targetStatus === 'UNSET' ? null : { targetMinor, targetStatus });
    const tx = {
      budget: { findFirst: vi.fn().mockResolvedValue(settings) },
      budgetCycleRevision: { findFirst: vi.fn().mockResolvedValue(null) },
      envelopePeriod: { findFirst: find },
    } as unknown as Prisma.TransactionClient;
    expect(
      await targetPeriodStateFor(tx, 'budget-a', 'second', 'SECOND', '2026-11-30', settings),
    ).toEqual({
      start: '2026-11-25',
      end: '2026-12-09',
      targetMinor: targetMinor?.toString() ?? null,
      targetStatus,
    });
    expect(find).toHaveBeenCalledWith({
      where: {
        budgetId: 'budget-a',
        envelopeId: 'second',
        startsOn: new Date('2026-11-25T00:00:00Z'),
      },
      select: { targetMinor: true, targetStatus: true },
    });
  },
);

it('keeps an unopened upcoming FIRST target unset instead of borrowing the prior target or rule', async () => {
  const find = vi.fn().mockResolvedValue(null);
  const tx = {
    budget: { findFirst: vi.fn().mockResolvedValue(settings) },
    budgetCycleRevision: { findFirst: vi.fn().mockResolvedValue(null) },
    envelopePeriod: { findFirst: find },
  } as unknown as Prisma.TransactionClient;
  expect(
    await targetPeriodStateFor(tx, 'budget-a', 'first', 'FIRST', '2026-11-30', settings),
  ).toEqual({ start: '2026-12-10', end: '2026-12-24', targetMinor: null, targetStatus: 'UNSET' });
  expect(find.mock.calls[0]?.[0].where.startsOn).toEqual(new Date('2026-12-10T00:00:00Z'));
});
