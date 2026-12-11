# Platform — Kotlin CLI and Library

CLIs and libraries are products other people use from their terminal and from their code. This module governs well-mannered CLI structure and a stable library API.

## Rules

### User choice

The CLI framework and publishing target is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `cli-framework: clikt|manual` and/or `publishing: maven-central|github-packages|private|none`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Clikt** | CLIs that will grow subcommands/options | Mature parsing, help, and completion; another dependency |
| **Manual parsing** | Tiny, throwaway, or dependency-free tools | Zero dependencies; help/errors/validation are hand-rolled |
| **Maven Central** | Public libraries for the whole ecosystem | Maximum reach; release signing and namespace requirements |
| **GitHub Packages** | Libraries shared within GitHub-based teams | Easy with GitHub Actions; consumers need GitHub authentication |
| **Private repository** | Internal/company libraries | Access control; infrastructure to run or pay for |
| **No publishing** (`publishing: none`) | Apps/CLIs distributed as binaries only | Nothing to maintain; no library reuse |

Default if the user delegates the decision: Clikt for a growing CLI; ask about the publishing target rather than assuming, defaulting to Maven Central only for a genuinely public library.

### Ask before adding

- Before adding CLI dependencies, publishing targets, or new public API surface, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### CLI structure

- Keep the `main` function thin: parse arguments, call the logic, determine the exit code. Core logic lives in classes/functions that can be tested without running a process.
- Use a mature argument-parsing library (Clikt or kotlinx-cli) for a growing CLI; manual parsing is only for throwaway tools.
- Provide clear `--help` for every command and subcommand, with usage examples.
- Separate output: primary results to **stdout**, diagnostic messages and errors to **stderr**. This lets the CLI be piped correctly.
- Support quiet/verbose modes (`--quiet`, `--verbose`) and disable color when output is not a terminal or `--no-color` is passed.

### Exit codes and errors

- Exit code `0` is only for success. Failures use consistent non-zero codes: `1` for general errors, `2` for argument usage errors.
- Error messages for users must be humane: what went wrong and how to fix it. Stack traces appear only in `--verbose`/debug mode.
- Validate arguments up front and fail fast before doing partial work.
- Operations that change important data provide `--dry-run` and/or confirmation, unless an explicit `--force` flag is given.
- A CLI must not hang silently on long operations: show progress or periodic status.

### Public library API

- Enable **explicit API mode** (`explicitApi()`) so every public declaration must state its visibility and return type explicitly. The API does not leak by accident.
- Keep the API surface as small as possible: anything that does not need to be public is `internal` or `private`.
- Follow semantic versioning strictly: breaking changes bump major; API additions bump minor; bug fixes bump patch.
- Deprecate before removing: mark with `@Deprecated`, with a message and its replacement, at least one release before removal.
- Avoid exposing types from transitive dependencies in the public API; wrap them in your own types so you are free to change the implementation.
- Public functions validate arguments and throw documented exceptions, not random crashes.

### Documentation and publishing

- Every public declaration has **KDoc**: what it does, parameters, return value, and possible exceptions. Include a short example for the main API.
- The README contains: purpose, installation (Maven/Gradle coordinates), a minimal usage example that actually runs, and the license.
- Publish to Maven Central (or GitHub Packages) with complete metadata: name, description, license, repo URL, and sources/javadoc artifacts.
- Sign release artifacts as Maven Central requires; publishing credentials are stored as CI secrets, not in the repo.
- Releases are made from a Git tag via CI, just like applications: no manual uploads from a laptop.
- Provide a CHANGELOG recording changes per version, especially breaking changes.

### Testing

- Core CLI logic is tested as plain unit tests; argument parsing and exit codes are tested separately.
- The library is tested from the user's point of view: integration tests touch only the public API.
- Check binary compatibility when the library is widely used (e.g. binary-compatibility-validator) so accidental API changes are caught in CI.

## Examples

```kotlin
// WRONG: everything in main, errors and results mixed, exit code always 0
fun main(args: Array<String>) {
    val file = File(args[0]) // crashes when arguments are empty
    println("Processing...")
    println(file.readText().uppercase())
}

// RIGHT: thin main, clear exit codes, errors to stderr
fun main(args: Array<String>) {
    exitProcess(run(args))
}

fun run(args: Array<String>): Int {
    if (args.isEmpty()) {
        System.err.println("Usage: nyawit-upper <file>")
        return 2
    }
    val file = File(args[0])
    if (!file.isFile) {
        System.err.println("File not found: ${file.path}")
        return 1
    }
    println(file.readText().uppercase())
    return 0
}
```

```kotlin
// RIGHT: CLI with Clikt, built-in help and validation
class UpperCommand : CliktCommand(name = "nyawit-upper") {
    private val file by argument(help = "Text file to transform")
        .file(mustExist = true, canBeDir = false)
    private val verbose by option("--verbose").flag()

    override fun run() {
        if (verbose) echo("Processing ${file.path}", err = true)
        echo(file.readText().uppercase())
    }
}

fun main(args: Array<String>) = UpperCommand().main(args)
```

```kotlin
// WRONG: public API leaking without clear types and visibility
fun hitungTotal(items: List<Int>) = items.sum() // implicit return type

// RIGHT: explicit API mode, complete KDoc, argument validation
/**
 * Calculates the total price of all items.
 *
 * @param items the price of each item; must not be negative.
 * @return the sum of all prices.
 * @throws IllegalArgumentException if any price is negative.
 */
public fun hitungTotal(items: List<Int>): Int {
    require(items.all { it >= 0 }) { "Prices must not be negative" }
    return items.sum()
}
```

```kotlin
// RIGHT: explicit API mode enabled in the library build
kotlin {
    explicitApi()
}
```

## Checklist

- [ ] `main` is thin; core logic is separate and testable.
- [ ] Argument parsing uses Clikt/kotlinx-cli; `--help` is clear with examples.
- [ ] Results go to stdout, diagnostics/errors to stderr; color can be disabled.
- [ ] Exit codes are correct: 0 for success, non-zero for failure, 2 for usage errors.
- [ ] Error messages are humane; stack traces appear only in verbose mode.
- [ ] Risky operations have `--dry-run`/confirmation.
- [ ] The library uses explicit API mode; the API surface is minimal.
- [ ] Semantic versioning is strict; deprecation precedes removal.
- [ ] KDoc is complete for the public API; the README has a working example.
- [ ] Maven publishing runs from tagged CI, artifacts are signed, the CHANGELOG is maintained.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
