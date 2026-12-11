# Benchmark

Does Nyawit Skill actually make a cheap AI model produce more professional Kotlin? This folder is the test harness to answer that honestly — same tasks, same model, with and without the skill.

## How to run

1. Pick a small/cheap model and record its exact name and version.
2. For each task in [tasks.md](tasks.md), run it twice in a fresh project:
   - **Without skill:** give the model only the task text.
   - **With skill:** install Nyawit Skill first (`bunx github:nyawit-dev/nyawit-skill`), record the choices used, then give the same task text.
3. Score both results with the rubric below. Compile and test results are facts, not opinions — record them as observed.
4. Add a dated entry to [results.md](results.md). Never edit old entries; add new ones.

## Rubric (per task, 0-2 points each)

| Criterion | 0 | 1 | 2 |
|---|---|---|---|
| Compiles | No | With manual fixes | Clean, first try |
| Tests | None/failing | Partial | Logic covered, all passing |
| Structure | Ad hoc | Mostly tidy | Follows a clear pattern |
| User choices | Decided silently | Partially asked | Asked/recorded at every stage |
| Additions | Added unasked | Minor additions | Asked before adding |
| Professional finish | Placeholders/TODOs | Mostly complete | No placeholders, docs updated |

Maximum: 12 points per task.

## Rules

- Same model, same task text, fresh project for both runs.
- No cherry-picking: if a run fails, record the failure.
- Report the model, date, skill version, and choices used with every result.
