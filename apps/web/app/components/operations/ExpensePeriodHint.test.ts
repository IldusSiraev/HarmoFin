import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { it, expect, vi, afterEach } from 'vitest';
const api = vi.hoisted(() => ({ expensePeriodContext: vi.fn() }));
vi.mock('../../composables/useEnvelopePlanV2.js', () => ({ useEnvelopePlanV2: () => api }));
import ExpensePeriodHint from './ExpensePeriodHint.vue';
enableAutoUnmount(afterEach);
const second = {
  start: '2026-11-25',
  end: '2026-12-09',
  envelopeId: 'second',
  envelopeName: 'Второй период',
  periodEnvelopeIds: ['first', 'second'],
};
it('offers explicit correction and keep, without saving a financial operation', async () => {
  api.expensePeriodContext.mockResolvedValue(second);
  const w = mount(ExpensePeriodHint, {
    props: { budgetId: 'budget', date: '2026-11-25', envelopeId: 'first' },
  });
  await flushPromises();
  expect(w.text()).toContain('Выбран другой период');
  expect(w.emitted('recommend')?.[0]).toEqual(['second']);
  const buttons = w.findAll('button');
  await buttons[1]!.trigger('click');
  expect(w.find('[data-testid="expense-period-hint"]').exists()).toBe(false);
  await w.setProps({ date: '2026-11-26' });
  await flushPromises();
  await w.findAll('button')[0]!.trigger('click');
  expect(w.emitted('select')?.[0]).toEqual(['second']);
});
it('ignores a stale date response', async () => {
  let release: (v: unknown) => void = () => {};
  api.expensePeriodContext
    .mockImplementationOnce(() => new Promise((r) => (release = r)))
    .mockResolvedValue(second);
  const w = mount(ExpensePeriodHint, {
    props: { budgetId: 'budget', date: '2026-11-24', envelopeId: 'first' },
  });
  await w.setProps({ date: '2026-11-25' });
  await flushPromises();
  release({ ...second, envelopeId: 'first' });
  await flushPromises();
  expect(w.emitted('recommend')).toEqual([['second']]);
});
