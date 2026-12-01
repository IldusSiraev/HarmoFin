# План ясности периодов

**Цель:** датированные остатки, понятный перенос и осознанный выбор конверта расхода.
**Архитектура:** UI использует серверные денежные строки; два минимальных read-only контракта для контекста даты и предпросмотра переноса. Существующее подтверждение повторно проверяет права и остаток.
**Стек:** Nuxt/Vue, NestJS/Fastify, Prisma, Vitest/Vue Test Utils.
**Спецификация:** [согласованный дизайн](../specs/2026-11-30-period-balance-clarity-design.md).

- [x] Red: period-balance-clarity.test.ts до появления helper.
- [x] API: envelope-plan.application.service/controller/dto — GET expense-period-context?date; matchesSlot в денежной строке периода. movement.application.service — POST movements/preview с общей проверкой move без createMovement/idempotency. Client useEnvelopePlanV2 согласован.
- [x] UI: EnvelopePeriodBalances + period-balance-clarity helper используются EnvelopePlanRow/Dialog; ссылки на journal envelopeId/from/to/type/status. PeriodDecisionCard показывает маршрут и sourceRemainingMinor. ExpensePeriodHint используется AppOperationEntryDialog и OperationForm; подсказка по серверной дате, override сохраняется.
- [x] Проверки: apps/api: node node_modules/vitest/vitest.mjs run --config vitest.config.ts src/envelope-plans; node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json. apps/web: Vitest для envelopes, PeriodDecisionCard, OperationForm, ExpensePeriodHint, AppOperationDialogs; vue-tsc --noEmit; scoped ESLint/Prettier.
- [x] Read-only QA/financial/security/API/UI/final review — все шесть APPROVE. Без commit/deploy и без локального Playwright.

Результат: API 19 tests, UI 189 tests; после responsive CSS дополнительно 57 tests passed. API/web types прошли. Scoped API ESLint — без ошибок; web — 0 ошибок, 50 style warnings (10 были в HEAD, 40 добавлены Vue-шаблонами при согласованном Prettier-форматировании); предупреждения не подавлялись.
