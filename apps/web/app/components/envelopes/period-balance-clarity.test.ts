import { it, expect } from 'vitest';
import { primaryPeriod, periodOperationsLink } from './period-balance-clarity.js';
import type { EnvelopePlanDto } from '../../composables/useEnvelopePlanV2.js';
it('keeps closed zero separate from later purchases', () => {
  const e = {
    id: 'first',
    periods: [
      {
        periodId: 'old',
        startsOn: '2026-11-10',
        endsOn: '2026-11-24',
        balanceMinor: '0',
        matchesSlot: true,
        current: false,
      },
      {
        periodId: 'later',
        startsOn: '2026-11-25',
        endsOn: '2026-12-09',
        balanceMinor: '-24498',
        matchesSlot: false,
        current: false,
      },
    ],
  } as unknown as EnvelopePlanDto;
  expect(primaryPeriod(e)?.balanceMinor).toBe('0');
  expect(periodOperationsLink(e.id, e.periods![1]!)).toBe(
    '/app/operations?envelopeId=first&from=2026-11-25&to=2026-12-09&type=EXPENSE&status=CONFIRMED',
  );
});
