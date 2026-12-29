---
name: tdd-pipeline
description: >-
  Role-separated Test-Driven Development for v-plan in Cursor and Antigravity. Use fresh subagents to write a spec, write and run a failing Vitest test, implement the behavior without editing the test, and independently verify the full suite and test integrity.
---

# TDD Pipeline (Role-Separated Test-Driven Development)

## Why role separation, not just discipline

Plain TDD asks one agent to write a failing test, watch it fail, then write minimal
code to pass it. That works, but it depends entirely on the same context staying
honest with itself across all steps. The single most common way AI coding
agents break TDD is by quietly weakening the test instead of fixing the
implementation -- deleting an inconvenient assertion, loosening a comparison, or
mocking away the exact behavior that was supposed to be checked. An agent that
wrote both the test and the code has every incentive (and the context) to do this
without even framing it as cheating to itself.

Splitting the work across isolated subagents closes that loophole structurally
instead of relying on willpower:

- The **spec-writer** turns the phase requirements into concrete, unit-testable
  specs (`specs/phase-N/*.md`), splitting multiple behaviors into sub-specs.
- The **test-writer** never sees an implementation, so it can't tailor the test to
  one.
- The **code-writer** never sees the test-writer's reasoning or private notes,
  only the test file itself and the original spec -- so its only path to "done" is
  making the real test pass, not negotiating with itself about what the test
  "really meant."
- The **verifier** is a fresh agent with no investment in either the test or
  the code, so its pass/fail report isn't colored by having just written the thing
  it's checking. This is separate from the product and project management roles.

## Editor and workspace

- **Cursor:** Use its native Subagent tool (called `Task` in older builds) with
  the general-purpose agent type.
- **Antigravity:** Use its native subagent invocation (`invoke_subagent` where
  exposed). Wait for each role's handoff before starting the next role.
- Start every role in a fresh conversation, including retries. Use the same
  project workspace so the next role sees the previous role's saved files.
  If the current editor session cannot launch isolated subagents, report the
  limitation and use a subagent-capable session before claiming a pipeline run.

## Before spawning anything

1. **Produce or load the spec(s).** If the behavior does not have a usable spec,
   spawn a fresh **spec-writer** subagent instructed to follow
   `.agents/skills/spec-writer/SKILL.md`. First read `SORU_CEVAP_HAFIZASI.md`
   and `PROJE_HAFIZASI.md`. Ask only unresolved questions in the editor's
   question tool or chat, then start a fresh spec-writer with the answers.
2. **Resolve the test commands.** Inspect the affected `package.json` and Vitest
   configuration. Use `pnpm test` for the full suite when that is the configured
   command and verify how to pass a single file to it. Do not assume a filename
   extension, test location, or runner environment. Give every role that runs
   tests the prerequisites in `AGENTS.md` → **Automated testing**. If the test harness is missing,
   report it as a prerequisite rather than treating a missing runner as a red test.
   Keep automated end-to-end testing outside this pipeline.
3. **Run one pipeline per sub-spec.** Run Test-writer → Code-writer → Verifier
   for each sub-spec in turn.

## The pipeline

```mermaid
flowchart LR
    specAgent["Role 0: SPEC-WRITER\nwrites a testable spec"] --> tw["Role 1: TEST-WRITER\nproves the test fails"]
    tw --> cw["Role 2: CODE-WRITER\nimplements without editing tests"]
    cw --> pm["Role 3: VERIFIER\nruns full suite and checks test integrity"]
    pm -->|all green| pass[Report PASS]
    pm -->|red, round < 3| cw
    pm -->|red, round == 3| escalate[Stop and escalate to user]
```

### Role 0: Spec-writer

Spawn a fresh subagent.

Prompt it with:

- Instruction to read `.agents/skills/spec-writer/SKILL.md` first.
- The current phase goal, relevant details from the plan, and existing file
  paths/types it should reference.
- Instruction to return consolidated clarifying questions if anything blocking or
  edge-case-critical is unresolved, or otherwise write `specs/phase-N/<slug>.md`
  (splitting into multiple sub-specs when the phase has multiple distinct
  behaviors).

### Role 1: Test-writer

Spawn a fresh subagent. It must **not** write or even
sketch implementation code -- only the test file(s).

Prompt it with, at minimum:

- The exact spec file path and its full contents.
- The affected package's Vitest setup, file location convention, and exact
  command for running one test file.
- Instruction to write one or more minimal, real-behavior tests (no testing
  mocks unless a dependency makes that unavoidable) that will fail until the
  feature exists.
- Instruction to **run the test itself** and confirm it fails for the right
  reason -- missing module/behavior, not a syntax typo in the test or broken
  test setup -- and to fix the test and re-run if the test itself has a syntax
  error.
- Instruction to report back: the test file path(s), the exact failing output,
  and a one-line explanation of why it fails. Record the test files' contents
  or hashes before the code-writer begins so the verifier can detect changes.

Do not proceed until you have that failing-output evidence in hand. A test-writer
that reports success without ever running the test hasn't done the job --
send it back to actually run it.

### Role 2: Code-writer

Spawn a fresh subagent. Do not reuse the test-writer's agent. Pass the spec,
test files, and observed failure.

For every attempt, including retries, prompt it with:

- The original spec file path and full contents.
- The exact path and full contents of the failing test file(s), plus the
  failure output the test-writer captured.
- An explicit instruction **not to edit the test file(s)**. If it believes a test
  is wrong, it must say so in its report instead of changing it.
- Before writing code, read and follow the project copy of
  `.agents/skills/karpathy-guidelines/SKILL.md`.
- For React Native client work in v-plan, also read
  `.agents/skills/vercel-react-native-skills/SKILL.md` and apply the relevant
  rules. For Expo screens, native controls, layout, or navigation, also read
  `.agents/skills/expo-native-ui/SKILL.md`. For any UI or UX change, also read
  `.agents/skills/ui-ux-pro-max/SKILL.md` and
  `.agents/skills/frontend-design/SKILL.md`. Neither mobile guide nor the
  design skills are required for server-only work or pure domain logic.
- Apply the mobile and design guides within the approved choices in
  `PROJE_HAFIZASI.md` (including React Native Paper as the main UI kit). Use
  the guides to choose an implementation, not to change acceptance criteria,
  add speculative dependencies, or replace approved components without a
  concrete reason.
- Instruction to write the minimal code that makes the test(s) pass -- no
  speculative options, config flags, or unrelated refactors.
- Instruction to report back a summary of the files it created or changed.

On retry rounds (see below), also give it the verifier's failure report from the
previous round instead of having it guess what's still wrong.

### Role 3: Verifier

Spawn another fresh subagent. Its only job is to run
things and report facts -- it doesn't need to judge design quality.

Prompt it with:

- The exact command to run the **full** Vitest suite, not just the new file.
- The path(s) to the test file(s) the test-writer created and the expected
  assertions and baseline contents or hashes from Role 1.
- Instruction to run the full suite, then report: which test files and
  tests passed, which failed, and the exact failure output for any that failed.
- Instruction to compare the tests to the baseline and flag if any test was
  edited, weakened, or deleted by the code-writer.

The verifier's report is authoritative. Don't substitute the code-writer's
report for an independent test run.

## The fix loop

If the verifier reports failures, start a new round: spawn a **new** code-writer
subagent (fresh instance, not a continuation) with the spec, the test file, and
the exact failure report from this round. Then spawn a new verifier.

Cap this at **3 rounds total**. If the third verification still fails, report
the spec, test file, three verifier reports, and the likely cause.

## After a PASS

Summarize the run for the user: what was built, the spec and test file path(s),
how many rounds it took, the final verifier verdict, and any checks to perform
manually on a physical device. End with a proposed one-line commit message in
plain English; do not commit or push.

## Common failure modes to watch for as orchestrator

| Symptom                                                                                  | What's actually happening                                                                                                                           |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Test-writer reports a failing test but never shows you run output                        | It didn't actually run it. Send it back.                                                                                                            |
| Code-writer's changes touch the test file                                                | It was told not to. Reject the round, restore the test file from Role 1, respawn code-writer and remind it of the constraint.                       |
| Verifier report lacks test names or output | Ask it for the actual suite result and failure output. |
| Same failure repeats across rounds | Check whether the prior failure report was handed off or the test is incorrect. |
| Code-writer reports its own suite result | Run independent verification before calling the pipeline green. |
