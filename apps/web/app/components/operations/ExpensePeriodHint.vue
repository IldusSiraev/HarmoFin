<script setup lang="ts">
import { ref, watch, computed, onBeforeUnmount } from 'vue';
import {
  useEnvelopePlanV2,
  type ExpensePeriodContext,
} from '../../composables/useEnvelopePlanV2.js';
import UiButton from '../ui/Button.vue';
import { periodRangeText } from '../envelopes/envelope-plan-kind.js';
const props = defineProps<{
  budgetId?: string | null | undefined;
  date: string;
  envelopeId: string;
}>();
const emit = defineEmits<{ recommend: [id: string]; select: [id: string] }>();
const api = useEnvelopePlanV2();
const context = ref<ExpensePeriodContext | null>(null);
const error = ref(false);
const acknowledged = ref(false);
watch(
  () => [props.date, props.envelopeId, props.budgetId],
  () => {
    acknowledged.value = false;
  },
);
let sequence = 0;
onBeforeUnmount(() => {
  sequence++;
});
async function load() {
  const seq = ++sequence;
  context.value = null;
  error.value = false;
  if (!props.budgetId || !/^\d{4}-\d{2}-\d{2}$/.test(props.date)) return;
  try {
    const result = await api.expensePeriodContext(props.budgetId, props.date);
    if (seq !== sequence) return;
    context.value = result;
    if (result.envelopeId) emit('recommend', result.envelopeId);
  } catch {
    if (seq === sequence) error.value = true;
  }
}
watch(() => [props.budgetId, props.date], load, { immediate: true });
const mismatch = computed(
  () =>
    context.value?.envelopeId &&
    context.value.envelopeId !== props.envelopeId &&
    context.value.periodEnvelopeIds.includes(props.envelopeId),
);
</script>
<template>
  <div
    v-if="mismatch && context && !acknowledged"
    role="note"
    class="expense-period-hint"
    data-testid="expense-period-hint"
  >
    <p>
      Дата операции относится к «{{ context.envelopeName }}» ({{
        periodRangeText(context.start, context.end)
      }}). Выбран другой период. Его можно оставить, если это ваш осознанный выбор.
    </p>
    <UiButton variant="secondary" size="sm" @click="emit('select', context.envelopeId!)"
      >Выбрать {{ context.envelopeName }}</UiButton
    >
    <UiButton variant="tertiary" size="sm" @click="acknowledged = true"
      >Оставить выбранный конверт</UiButton
    >
    <p>Изменится только назначение расхода. Сумма, дата и списание со счёта сохранятся.</p>
  </div>
  <p v-else-if="error" role="status">
    Не удалось проверить период даты. Выбор конверта сохранён.
    <UiButton variant="tertiary" size="sm" @click="load">Повторить</UiButton>
  </p>
</template>
<style scoped>
.expense-period-hint {
  padding: var(--hf-space-3);
  border: 1px solid var(--hf-color-border);
  border-radius: var(--hf-radius-md);
  background: var(--hf-color-primary-soft);
}
p {
  margin: 0 0 var(--hf-space-2);
}
</style>
