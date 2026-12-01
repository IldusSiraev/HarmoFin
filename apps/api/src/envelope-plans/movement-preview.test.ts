import type { PrismaService } from '../database/prisma.service.js';
import type { IdempotencyService } from '../common/idempotency/idempotency.service.js';
import type { PlanModelPolicy } from '../common/plan-model/plan-model.policy.js';
import { afterEach, it, expect, vi } from 'vitest';
import { MovementApplicationService } from './movement.application.service.js';
import { MovementRepository } from './movement.repository.js';
import { AssignmentBalanceRepository } from './assignment-balance.repository.js';
afterEach(() => vi.restoreAllMocks());
it('previews partial carry with source ownership checks and no financial or idempotency writes', async () => {
  const tx = {
    workspaceMembership: {
      findFirst: vi.fn().mockResolvedValue({ role: 'OWNER', workspace: { ownerId: 'owner' } }),
    },
    envelopePeriod: {
      findFirst: vi
        .fn()
        .mockResolvedValue({ startsOn: new Date('2026-11-10'), endsOn: new Date('2026-11-24') }),
    },
  };
  const idempotency = { execute: vi.fn() };
  vi.spyOn(MovementRepository.prototype, 'lockBudget').mockResolvedValue();
  vi.spyOn(MovementRepository.prototype, 'lockEnvelopes').mockResolvedValue();
  vi.spyOn(MovementRepository.prototype, 'requireEnvelope').mockResolvedValue({
    id: 'first',
    ownerUserId: 'owner',
  });
  vi.spyOn(MovementRepository.prototype, 'requireEnvelopePeriod').mockResolvedValue({ id: 'old' });
  vi.spyOn(MovementRepository.prototype, 'requireBudgetTimezone').mockResolvedValue(
    'Asia/Yekaterinburg',
  );
  vi.spyOn(AssignmentBalanceRepository.prototype, 'balance').mockResolvedValue({
    funded: 913000n,
    spent: 0n,
    balance: 913000n,
  });
  const create = vi.spyOn(MovementRepository.prototype, 'createMovement');
  const service = new MovementApplicationService(
    { $transaction: (action: (v: unknown) => unknown) => action(tx) } as unknown as PrismaService,
    idempotency as unknown as IdempotencyService,
    {
      requireModel: vi.fn().mockResolvedValue({ workspaceId: 'workspace' }),
    } as unknown as PlanModelPolicy,
  );
  const result = await service.preview('owner', 'budget', {
    sourceEnvelopeId: 'first',
    sourcePeriodId: 'old',
    destinationEnvelopeId: null,
    amount: '130',
  });
  expect(result.sourceRemainingMinor).toBe('900000');
  expect(result.sourcePeriod).toEqual({ start: '2026-11-10', end: '2026-11-24' });
  vi.mocked(MovementRepository.prototype.requireEnvelope).mockImplementation(
    async (_tx, _budgetId, id) => ({ id, ownerUserId: 'owner' }),
  );
  vi.mocked(MovementRepository.prototype.requireEnvelopePeriod).mockImplementation(
    async (_tx, _budgetId, _envelopeId, id) => ({ id }),
  );
  tx.envelopePeriod.findFirst
    .mockResolvedValueOnce({ startsOn: new Date('2026-11-10'), endsOn: new Date('2026-11-24') })
    .mockResolvedValueOnce({ startsOn: new Date('2026-11-25'), endsOn: new Date('2026-12-09') });
  const carry = await service.preview('owner', 'budget', {
    sourceEnvelopeId: 'first',
    sourcePeriodId: 'old',
    destinationEnvelopeId: 'second',
    destinationPeriodId: 'new',
    amount: '9130',
  });
  expect(carry).toMatchObject({
    amountMinor: '913000',
    sourceRemainingMinor: '0',
    sourcePeriod: { start: '2026-11-10', end: '2026-11-24' },
    destinationPeriod: { start: '2026-11-25', end: '2026-12-09' },
  });
  const missing = Object.assign(new Error('not found'), { status: 404 });
  vi.mocked(MovementRepository.prototype.requireEnvelopePeriod).mockImplementation(
    async (_tx, _budgetId, _envelopeId, id) => {
      if (id === 'foreign') throw missing;
      return { id };
    },
  );
  for (const foreignSide of ['source', 'destination']) {
    await expect(
      service.preview('owner', 'budget', {
        sourceEnvelopeId: 'first',
        sourcePeriodId: foreignSide === 'source' ? 'foreign' : 'old',
        destinationEnvelopeId: 'second',
        destinationPeriodId: foreignSide === 'destination' ? 'foreign' : 'new',
        amount: '1',
      }),
    ).rejects.toMatchObject({ status: 404 });
  }
  expect(MovementRepository.prototype.requireEnvelopePeriod).toHaveBeenCalledWith(
    tx,
    'budget',
    'second',
    'foreign',
  );
  expect(create).not.toHaveBeenCalled();
  expect(idempotency.execute).not.toHaveBeenCalled();
  await expect(
    service.preview('another', 'budget', {
      sourceEnvelopeId: 'first',
      sourcePeriodId: 'old',
      destinationEnvelopeId: null,
      amount: '130',
    }),
  ).rejects.toMatchObject({ status: 403 });
});
