import 'reflect-metadata';
import { it, expect, vi } from 'vitest';
import { EnvelopePlanController } from './envelope-plan.controller.js';
import {
  EnvelopeTargetStateResponse,
  EnvelopeTargetPeriodResponse,
  ExpensePeriodContextResponse,
  MovementPreviewResponse,
} from './envelope-plan.dto.js';
it('documents read-only endpoints and validates dates before calling the service', async () => {
  const context = vi.fn().mockResolvedValue({
    start: '2026-11-25',
    end: '2026-12-09',
    envelopeId: 'second',
    envelopeName: 'Второй',
    periodEnvelopeIds: ['second'],
  });
  const preview = vi.fn().mockResolvedValue({
    amountMinor: '13000',
    sourceRemainingMinor: '900000',
    sourcePeriod: null,
    destinationPeriod: null,
  });
  type Deps = ConstructorParameters<typeof EnvelopePlanController>;
  const controller = new EnvelopePlanController(
    { periodContext: context } as unknown as Deps[0],
    {} as Deps[1],
    { preview } as unknown as Deps[2],
    {} as Deps[3],
    {} as Deps[4],
  );
  const request = { authContext: { userId: 'owner' } } as Parameters<
    typeof controller.expensePeriodContext
  >[2];
  await expect(
    controller.expensePeriodContext('budget', '2026-02-31', request),
  ).rejects.toMatchObject({ status: 400 });
  expect(context).not.toHaveBeenCalled();
  expect(await controller.expensePeriodContext('budget', '2026-11-25', request)).toMatchObject({
    envelopeId: 'second',
  });
  expect(context).toHaveBeenCalledWith('owner', 'budget', '2026-11-25');
  const body = {
    sourceEnvelopeId: 'first',
    sourcePeriodId: 'old',
    destinationEnvelopeId: null,
    amount: '130',
  };
  expect(await controller.previewMovement('budget', body, request)).toMatchObject({
    sourceRemainingMinor: '900000',
  });
  expect(preview).toHaveBeenCalledWith('owner', 'budget', body);
  expect(
    Reflect.getMetadata('swagger/apiResponse', controller.expensePeriodContext)[200].type,
  ).toBe(ExpensePeriodContextResponse);
  expect(Reflect.getMetadata('swagger/apiResponse', controller.previewMovement)[200].type).toBe(
    MovementPreviewResponse,
  );
  expect(Reflect.getMetadata('path', controller.previewMovement)).toBe('movements/preview');
  expect(Reflect.getMetadata('__guards__', controller.previewMovement).length).toBeGreaterThan(0);
  expect(
    Reflect.getMetadata('swagger/apiHeaders', controller.previewMovement) ?? [],
  ).not.toContainEqual(expect.objectContaining({ name: 'Idempotency-Key' }));
});

it('documents persisted target separately from the dates-only movement preview range', () => {
  expect(
    Reflect.getMetadata(
      'swagger/apiModelProperties',
      EnvelopeTargetStateResponse.prototype,
      'targetMinor',
    ),
  ).toMatchObject({ type: String, nullable: true });
  expect(
    Reflect.getMetadata(
      'swagger/apiModelProperties',
      EnvelopeTargetStateResponse.prototype,
      'targetStatus',
    ).enum,
  ).toEqual(['UNSET', 'DRAFT', 'CONFIRMED']);
  expect(
    Reflect.getMetadata(
      'swagger/apiModelProperties',
      EnvelopeTargetPeriodResponse.prototype,
      'targetMinor',
    ),
  ).toBeUndefined();
});
