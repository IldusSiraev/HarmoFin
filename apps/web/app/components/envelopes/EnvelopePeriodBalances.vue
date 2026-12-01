<script setup lang="ts">
import { computed } from 'vue';
import type { EnvelopePlanDto } from '../../composables/useEnvelopePlanV2.js';
import FinanceMoney from '../finance/FinanceMoney.vue';
import UiMoreLink from '../ui/MoreLink.vue';
import { periodRangeText } from './envelope-plan-kind.js';
import { primaryPeriod, periodOperationsLink } from './period-balance-clarity.js';
const props = withDefaults(defineProps<{ envelope: EnvelopePlanDto; showLinks?: boolean }>(), {
  showLinks: true,
});
const main = computed(() => primaryPeriod(props.envelope));
const others = computed(() =>
  (props.envelope.periods ?? []).filter((p) => p.periodId !== main.value?.periodId),
);
</script>
<template>
  <span class="period-balances" data-testid="period-balances">
    <span v-if="main" class="period-balances__main">
      <span
        >{{ periodRangeText(main.startsOn, main.endsOn) }} ·
        {{ main.current ? 'Текущий период' : 'Период конверта' }}</span
      >
      <FinanceMoney :minor-units="main.balanceMinor" currency="RUB" :scale="2" />
    </span>
    <span v-else
      ><span v-if="envelope.targetPeriod"
        >{{ periodRangeText(envelope.targetPeriod.start, envelope.targetPeriod.end) }} · Период
        конверта. </span
      >Для этого периода пока нет распределений и расходов.</span
    >
    <span v-if="envelope.targetPeriod" class="period-balances__goal" data-testid="period-goal">
      <span
        >{{ envelope.targetPeriod.targetStatus === 'DRAFT' ? 'Предложенная цель на' : 'Цель на' }}
        {{ periodRangeText(envelope.targetPeriod.start, envelope.targetPeriod.end) }}:</span
      >
      <FinanceMoney
        v-if="
          envelope.targetPeriod.targetMinor != null &&
          envelope.targetPeriod.targetStatus !== 'UNSET'
        "
        :minor-units="envelope.targetPeriod.targetMinor"
        currency="RUB"
        :scale="2"
      />
      <span v-else>не задана</span>
      <span v-if="envelope.targetPeriod.targetStatus === 'DRAFT'">Ещё не подтверждена</span>
    </span>
    <span v-for="period in others" :key="period.periodId" class="period-balances__other">
      <span>{{ periodRangeText(period.startsOn, period.endsOn) }}</span>
      <span v-if="period.matchesSlot === false"
        >Покупки в другой половине периода. Эти покупки записаны в этот конверт.</span
      >
      <FinanceMoney :minor-units="period.balanceMinor" currency="RUB" :scale="2" />
      <UiMoreLink
        v-if="showLinks"
        class="period-balances__link"
        :to="periodOperationsLink(envelope.id, period)"
        @click.stop
        @keydown.enter.stop
        @keydown.space.stop
      >
        <span class="period-balances__link-text">Посмотреть покупки</span>
      </UiMoreLink>
    </span>
  </span>
</template>
<style scoped>
.period-balances,
.period-balances__main,
.period-balances__other {
  display: grid;
  gap: var(--hf-space-1);
}
.period-balances__goal {
  display: flex;
  flex-wrap: wrap;
  gap: var(--hf-space-1);
  font-size: var(--hf-font-size-small);
  color: var(--hf-color-text-muted);
}
.period-balances__main :deep(.finance-money) {
  font-size: var(--hf-font-size-h3);
}
.period-balances__main {
  font-weight: var(--hf-font-weight-semibold);
}
.period-balances__other {
  padding-top: var(--hf-space-2);
  font-size: var(--hf-font-size-caption);
  color: var(--hf-color-text-muted);
}
.period-balances__link.ui-more-link {
  min-width: 0;
  max-width: 100%;
  flex-shrink: 1;
  white-space: normal;
}
.period-balances__link-text {
  min-width: 0;
  overflow-wrap: anywhere;
}
.period-balances__link :deep(svg) {
  flex-shrink: 0;
}
</style>
