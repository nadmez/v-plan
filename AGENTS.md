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

Do not re-ask an answered product, delivery, or environment question. Follow the current answer. Keep older answers as history. The stage question is required in every new session.

Record new answers, backlog/spec changes, technical choices, test evidence, and device results in the files named in `PROJE_HAFIZASI.md` → **Yeni oturum**.
