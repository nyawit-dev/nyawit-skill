# 08 — Build, CI, and Signing

A tidy build and a reproducible release are requirements of a professional product. This module governs the version catalog, GitHub Actions, versioning, and the Android signing rules that must never be violated.

## Rules

### User choice

The CI provider, release-signing ownership, and upgrade policy is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an approach, follow it. Never migrate without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `ci-provider: github-actions|gitlab-ci|other`, `signing-owner: user|store|none`, and/or `version-policy: ...` (see module 02 for upgrade policy), follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

There is no fixed installer flag for the CI provider; record the user's decision as `ci-provider: ...` in `.nyawit-skill/config.md`.

| Choice | Best for | Trade-off |
|---|---|---|
| **GitHub Actions** | Repositories hosted on GitHub | Native integration and large action ecosystem; tied to GitHub |
| **GitLab CI** | Repositories hosted on GitLab | Native GitLab pipelines and runners; tied to GitLab |
| **Other CI** | Existing company/self-hosted infrastructure | Fits existing operations; setup and maintenance are the user's responsibility |
| **User-owned signing** | Releases the user must be able to reproduce and update | Full control via a stable keystore in CI secrets; the user must back it up safely |
| **Store-managed signing** | Store distribution where available (e.g. Play App Signing) | Store protects the final signing key; upload-key and store rules still apply |
| **No release signing yet** | Internal/debug builds only | Nothing to manage yet; not shippable as an updatable release |

Default if the user delegates the decision: the CI native to the repository host (GitHub Actions on GitHub), a stable user-owned release keystore stored as a CI secret with a safe backup, and the `version-policy` recorded in module 02.

### Ask before adding

- Before adding CI jobs, build plugins, signing or release automation, or new build flavors, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Gradle and the version catalog

- Manage all dependency versions in the **version catalog** (`gradle/libs.versions.toml`). Do not scatter versions across many `build.gradle.kts` files.
- Use the Gradle Kotlin DSL (`build.gradle.kts`), not Groovy, for new projects.
- One version per library across the whole project. Resolve version conflicts in the catalog, not with a silent `force`.
- Update dependencies regularly and separately from feature changes, so the source of trouble is clear if the build breaks.
- Pin the Gradle version through the wrapper (`gradlew`) and commit the wrapper. Everyone and CI use the same version.
- Enable the configuration cache and build cache where the project supports them; slow builds make people reluctant to run tests.

### Build types and flavors

- At minimum, have `debug` and `release`. A `release` build must have: minify/shrink enabled for Android, debug logs off, not debuggable.
- Add flavors only when there really are product variants (e.g. `free`/`paid`, staging/production). Flavors without a need only add complexity.
- Per-environment configuration (base URL, public API key) goes through `buildConfigField`/environment, not manual edits in code before a release.
- Secrets never enter the repo: not in code, not in a committed `gradle.properties`, not in example configuration files.

### GitHub Actions

- Every push and pull request runs: compile, unit tests, and lint/detekt. A PR must not merge while CI is red.
- Separate the workflows: `ci.yml` for build+test, `release.yml` for tagged releases. Do not mix the two.
- Use the Gradle cache in CI for fast builds, and pin the action versions used (e.g. `actions/checkout@v4`).
- Build artifacts (APK/AAB) are uploaded as workflow artifacts so they can be inspected.
- CI secrets are stored in GitHub Actions secrets, never written in workflow files.

### Android signing — rules that must never be violated

- **The release keystore must be STABLE**: the same single keystore is used for every release throughout the app's lifetime. Store it as a secret (base64) in CI: `KEYSTORE_PATH`/`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
- **NEVER create a random/ephemeral keystore on every build.** A new keystore means a different signature, and Android rejects updates to an installed app with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Users are forced to uninstall and lose their data.
- **The workflow must FAIL HARD if signing secrets are missing.** Do not silently fall back to the debug key or create a replacement keystore. A visibly failed release is better than a wrongly signed release shipped to users.
- The keystore file and its password **must not be committed to the repo**, including private repos. Once committed, treat it as leaked and create a new keystore before the first release.
- Keep a backup of the keystore and its password in a safe place outside the repo (a password manager). Losing the keystore means never being able to release updates for the same app again.
- Verify the signature of the APK produced by CI before release (e.g. `apksigner verify --print-certs`) and record its fingerprint.
- For Google Play, use Play App Signing where possible, but the upload key must still be stable and protected.

### Versioning and releases

- `versionName` follows human-readable semantic versioning (e.g. `1.4.2`); bump patch for bugfixes, minor for features, major for large changes.
- `versionCode` (Android) always increases monotonically and is never reused, including for failed releases.
- Every release is made from a Git tag (e.g. `v1.4.2`) pointing at the same commit CI built. Do not release from a dirty working tree.
- Releases must be reproducible: the same commit + the same command produce an equivalent artifact, with no hidden manual steps.
- Write a changelog per release: what changed for users, not a raw list of commits.
- Do not modify the contents of a release already shipped to users; fix it with a new version release.

## Examples

```toml
# RIGHT: gradle/libs.versions.toml — a single source of versions
[versions]
kotlin = "2.1.0"
compose-bom = "2025.01.00"
koin = "4.0.0"

[libraries]
koin-android = { module = "io.insert-koin:koin-android", version.ref = "koin" }
compose-bom = { module = "androidx.compose:compose-bom", version.ref = "compose-bom" }
```

```yaml
# WRONG: creating a new keystore on every build — user updates will be rejected
- name: Create keystore
  run: |
    keytool -genkeypair -keystore release.jks -alias app \
      -storepass acak123 -keypass acak123 -dname "CN=App" -validity 10000
```

```yaml
# RIGHT: stable keystore from secrets, fail hard if secrets are missing
- name: Set up signing from secrets
  env:
    KEYSTORE_BASE64: ${{ secrets.KEYSTORE_BASE64 }}
    KEYSTORE_PASSWORD: ${{ secrets.KEYSTORE_PASSWORD }}
    KEY_ALIAS: ${{ secrets.KEY_ALIAS }}
    KEY_PASSWORD: ${{ secrets.KEY_PASSWORD }}
  run: |
    if [ -z "$KEYSTORE_BASE64" ] || [ -z "$KEYSTORE_PASSWORD" ] \
       || [ -z "$KEY_ALIAS" ] || [ -z "$KEY_PASSWORD" ]; then
      echo "::error::Signing secrets are incomplete. Release cancelled."
      echo "Do not create an ephemeral keystore: updates will be rejected with INSTALL_FAILED_UPDATE_INCOMPATIBLE."
      exit 1
    fi
    echo "$KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/release.jks"
    echo "KEYSTORE_PATH=$RUNNER_TEMP/release.jks" >> "$GITHUB_ENV"
```

```kotlin
// RIGHT: signing config reads from the environment, not hardcoded
android {
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KEYSTORE_PATH") ?: "missing.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("release")
        }
    }
    defaultConfig {
        versionCode = 42
        versionName = "1.4.2"
    }
}
```

```yaml
# RIGHT: CI build + test on every push/PR (.github/workflows/ci.yml)
name: CI
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - uses: gradle/actions/setup-gradle@v4
      - run: ./gradlew test lint assembleDebug
```

## Checklist

- [ ] All dependency versions in `gradle/libs.versions.toml`; Gradle wrapper committed.
- [ ] Release build: minify on, debug logs off, not debuggable.
- [ ] Flavors only for real product variants; no secrets in the repo.
- [ ] CI runs compile + test + lint on every push/PR and blocks merging while red.
- [ ] Release keystore is stable, stored as a CI secret, not committed, with a safe backup.
- [ ] No ephemeral keystore creation in any workflow.
- [ ] The release workflow fails hard if signing secrets are missing, instead of silently using the debug key.
- [ ] `versionCode` always increases; `versionName` is semver; releases come from a Git tag with a changelog.
- [ ] Release artifact signatures are verified before shipping to users.
- [ ] The choice was the user's: existing project pattern, recorded config in `.nyawit-skill/config.md`, or asked, decided, and recorded — not decided unilaterally.
- [ ] Nothing was added at this stage without asking first and receiving approval.
