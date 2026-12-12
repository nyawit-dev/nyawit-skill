# Cheap-Model Benchmark Runbook

The first benchmark (2026-12-12) used Muse Spark subagents — a strong model. The skill exists for **cheap** models, so the honest next run uses one. This runbook makes that run reproducible.

## Candidate cheap models

- DeepSeek via Semut Code on the maintainer's Armbian (`deepseek-v4.1-flash`) — currently blocked: Semut auth is invalid and must be re-logged-in interactively by the owner. Do not paste credentials into chat or scripts.
- Any small open model served locally (Ollama/llama.cpp) with a recorded model name, quantization, and context size.
- A low-cost hosted API model, recorded with exact version and date.

## Procedure

1. Record: model name/version, context size, temperature, date, Nyawit Skill version.
2. For each task in [tasks.md](tasks.md), fresh directory, exact task text:
   - **Without skill:** task text only.
   - **With skill:** install the skill first (`bunx github:nyawit-dev/nyawit-skill --preset ...`), record choices, then the same task text. If the model cannot read files itself, paste `SKILL.md` plus the routed modules into its context and say so in the report — context budget is part of the test.
3. Compile and run tests where a toolchain exists; if not, say so per run.
4. Score with the rubric in [README.md](README.md). Add a dated entry to [results.md](results.md); never edit old entries.
5. Report failures, refusals, and context overflows as results, not as missing data.

## What would change our minds

If a cheap model scores the same with and without the skill across all 5 tasks, the skill is not doing its job and the modules need rework — publish that too.
