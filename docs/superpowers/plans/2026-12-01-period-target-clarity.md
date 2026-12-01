# Сохранённая цель периода и правило будущих предложений

Цель: показывать сохранённые 60 000 ₽ отдельно от правила 65 000 ₽; открывать редактирование с сохранённой суммой. Подтверждённые балансы и проводки не меняются.

1. Red: prefill и reopen, CONFIRMED/DRAFT/UNSET/zero, repository budget+envelope+starts filter.
2. API: targetPeriodStateFor читает сохранённую цель через EnvelopePlanRepository, не открывая период. Целевой DTO расширяется отдельным state-классом; preview dates остаются dates-only.
3. UI: свежий envelope при открытии; integer/string prefill через имеющийся toDecimalText; датированная цель в row/details и явное название правила будущих периодов.
4. Green: focused API/Vue tests, API/web typecheck, scoped lint/format, read-only API/financial/security/UI/QA/final reviews. Без DB writes, миграций, commit/deploy.

Проверки: API envelope-plans — 25 tests; web envelopes — 125 tests; API/web typecheck прошли. Scoped API ESLint — без ошибок и предупреждений; web — 0 ошибок, 19 template-format warnings без подавления. Read-only API/financial/security/UI/QA/final reviews: все шесть APPROVE.
