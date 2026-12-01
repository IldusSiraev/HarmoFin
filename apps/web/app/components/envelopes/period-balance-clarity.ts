import type { EnvelopePlanDto, EnvelopePeriodDto } from '../../composables/useEnvelopePlanV2.js';
export function primaryPeriod(envelope: EnvelopePlanDto): EnvelopePeriodDto | null {
  const own = (envelope.periods ?? []).filter((p) => p.matchesSlot !== false);
  return (
    own.find((p) => p.current) ??
    [...own].sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0] ??
    null
  );
}
export function periodOperationsLink(envelopeId: string, period: EnvelopePeriodDto): string {
  return (
    '/app/operations?' +
    new URLSearchParams({
      envelopeId,
      from: period.startsOn,
      to: period.endsOn,
      type: 'EXPENSE',
      status: 'CONFIRMED',
    }).toString()
  );
}
