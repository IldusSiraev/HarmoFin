import { mount } from '@vue/test-utils';
import { it, expect } from 'vitest';
import type { EnvelopePlanDto } from '../../composables/useEnvelopePlanV2.js';
import EnvelopePeriodBalances from './EnvelopePeriodBalances.vue';
it('shows dated zero before separate other-half deficit with a precise journal link', () => {
  const envelope = {
    id: 'first',
    periods: [
      {
        periodId: 'own',
        startsOn: '2026-11-10',
        endsOn: '2026-11-24',
        balanceMinor: '0',
        matchesSlot: true,
        current: false,
      },
      {
        periodId: 'other',
        startsOn: '2026-11-25',
        endsOn: '2026-12-09',
        balanceMinor: '-24498',
        matchesSlot: false,
        current: false,
      },
    ],
  } as unknown as EnvelopePlanDto;
  const w = mount(EnvelopePeriodBalances, {
    props: { envelope },
    global: { stubs: { NuxtLink: { props: ['to'], template: '<a :href="to"><slot/></a>' } } },
  });
  expect(w.find('.period-balances__main').text()).toContain('10–24 ноября');
  expect(w.find('.period-balances__main').text()).not.toContain('244');
  expect(w.find('.period-balances__other').text()).toContain('244,98');
  expect(w.find('a').attributes('href')).toContain('from=2026-11-25&to=2026-12-09');
  expect(w.text()).not.toContain('по вашему выбору');
});

it.each([
  ['CONFIRMED', '6000000', '60 000,00'],
  ['CONFIRMED', '0', '0,00'],
  ['DRAFT', '6500000', 'Ещё не подтверждена'],
  ['UNSET', null, 'не задана'],
] as const)(
  'shows %s target without replacing it by a future rule',
  (targetStatus, targetMinor, expected) => {
    const envelope = {
      id: 'second',
      targetPeriod: { start: '2026-11-25', end: '2026-12-09', targetMinor, targetStatus },
    } as unknown as EnvelopePlanDto;
    const w = mount(EnvelopePeriodBalances, { props: { envelope } });
    expect(w.get('[data-testid="period-goal"]').text().replace(/\s/g, ' ')).toContain(expected);
    if (targetStatus === 'DRAFT') expect(w.text()).toContain('Предложенная цель');
  },
);
