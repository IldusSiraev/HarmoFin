import type { PrismaService } from '../database/prisma.service.js';
import type { IdempotencyService } from '../common/idempotency/idempotency.service.js';
import type { PlanModelPolicy } from '../common/plan-model/plan-model.policy.js';
import { afterEach, it, expect, vi } from 'vitest';
import { EnvelopePlanApplicationService } from './envelope-plan.application.service.js';
import { EnvelopePlanRepository } from './envelope-plan.repository.js';
afterEach(() => vi.restoreAllMocks());
it('resolves selected date from budget settings without opening or writing any period', async () => {
  const settings = { timezone: 'Asia/Yekaterinburg', cycleStartDay: 10, periodBoundaryOffset: 15 };
  const query = vi.fn().mockResolvedValue([
    { id: 'first', name: 'Первый', periodSlot: 'FIRST' },
    { id: 'second', name: 'Второй', periodSlot: 'SECOND' },
  ]);
  const tx = {
    budget: { findFirst: vi.fn().mockResolvedValue(settings) },
    budgetCycleRevision: { findFirst: vi.fn().mockResolvedValue(null) },
    envelope: { findMany: query },
  };
  vi.spyOn(EnvelopePlanRepository.prototype, 'requireBudgetSettings').mockResolvedValue(settings);
  const policy = { requireModel: vi.fn().mockResolvedValue({ workspaceId: 'workspace' }) };
  const service = new EnvelopePlanApplicationService(
    { $transaction: (action: (v: unknown) => unknown) => action(tx) } as unknown as PrismaService,
    {} as IdempotencyService,
    policy as unknown as PlanModelPolicy,
  );
  expect(await service.periodContext('owner', 'budget', '2026-11-25')).toMatchObject({
    start: '2026-11-25',
    end: '2026-12-09',
    envelopeId: 'second',
  });
  expect(query.mock.calls[0]?.[0].where).toEqual({
    budgetId: 'budget',
    archivedAt: null,
    periodSlot: { not: null },
  });
  expect(policy.requireModel).toHaveBeenCalledWith('owner', 'budget', 2);
});
