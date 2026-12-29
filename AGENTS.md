# v-plan agent boot

This boot path applies to every stage and every new session. A stage may take more than one session.

1. Read these files before planning, asking product questions, or coding:
   - `PROJE_HAFIZASI.md` — product decisions, MVP stages, agent workflow, what to record
   - `SORU_CEVAP_HAFIZASI.md` — already answered questions and changed answers
   - `BACKLOG.md` — ready / draft / blocked work
   - `TESLIM_PLANI.md` — recorded stage, evidence, risks
   - Relevant `specs/` file and the role skill for the current job
   - For any UI or UX work: `.agents/skills/ui-ux-pro-max/SKILL.md` and `.agents/skills/frontend-design/SKILL.md`
2. Summarize the recorded status from those files.
3. Ask the user which stage we are in. Do not start implementation, specs, or TDD until the user answers.
4. Continue according to the stage the user names. Do not recreate the MVP plan. If the files and the user disagree, follow the user and record the difference in `TESLIM_PLANI.md`.

Do not re-ask an answered product, delivery, or environment question. Follow the current answer. Keep older answers as history. The stage question is required in every new session. Always ask user questions in interactive questionnaire format (`ask_question`) with concrete possible answers as options (recommended option first).

Record new answers, backlog/spec changes, technical choices, test evidence, and device results in the files named in `PROJE_HAFIZASI.md` → **Yeni oturum**.

## Automated testing

Before running `pnpm test` or any Vitest file, make sure `pnpm db:start` is running from the project root and has printed `PostgreSQL ready`. Reuse it if it is already running. `pnpm test` starts and stops its own test API against the `vplan_test` database, so `pnpm server` is not needed for it. `pnpm test:native` and `pnpm exec tsc --noEmit` need neither process.

If tests cannot reach the local database or API from a sandbox, rerun them with the access they need. When handing tests to a subagent, include these prerequisites in its instructions.

## Manual testing

Before any manual test of the app, including a physical phone in Expo Go, make sure both of these background processes are running from the project root:

1. `pnpm db:start` starts the local PostgreSQL database on port 54329. Wait until it prints `PostgreSQL ready`.
2. `pnpm server` starts the local API on port 3000. Wait until it prints `v-plan server listening on 0.0.0.0:3000`.

Reuse either process if it is already running. Keep both running for the whole manual test. Then Expo can be started with `pnpm start`; starting Expo alone leaves the app without a backend, so login fails. For a phone, `EXPO_PUBLIC_API_URL` in `.env` must also point to the computer's current LAN address on port 3000.
