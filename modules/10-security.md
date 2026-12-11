# 10 — Security

Security failures destroy user trust faster than any bug. This module governs secrets, secure storage, network security, input validation, and token handling across every Kotlin platform. When in doubt, choose the safer default and ask the user.

## Rules

### User choice

The security level is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has security conventions (storage, pinning, auth flow), follow them. Never weaken or migrate them without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `security-level: standard|strict`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Standard** | Most apps: HTTPS, secure token storage, no hardcoded secrets, input validation | Balanced protection with low friction |
| **Strict** | Finance, health, identity, or sensitive personal data | Adds certificate pinning, stricter session rules, and review gates; more maintenance and more ways to lock users out if misconfigured |

Default if the user delegates the decision: standard, and raise strict explicitly if the app handles money, health, or identity data.

### Ask before adding

- Before adding an auth provider, cryptography library, certificate pinning, analytics or crash-reporting SDK, or any third-party service that receives user data, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Secrets management

- **Never hardcode secrets** — API keys, passwords, tokens, private keys — in source code. Anything committed to a repository must be treated as public, even in a private repo.
- Secrets come from the environment or a secret store: environment variables / CI secrets on servers, `local.properties` (git-ignored) or build-time injection for local development, and a secrets manager in production.
- If a secret was ever committed, rotating it is the only fix. Deleting the line does not un-leak it; it lives in git history.
- Client apps cannot hide secrets. An API key shipped inside an APK/IPA can be extracted; use it only for identification and rate limiting, never as the sole authorization. Real authorization happens on the server.
- Release signing keys follow module 08: one stable keystore, stored as a CI secret, never in the repo.

### Secure storage

- Tokens and credentials on Android go in encrypted storage backed by the Android Keystore (`EncryptedSharedPreferences` / `EncryptedFile` from Jetpack Security, or a Keystore-backed solution). Plain `SharedPreferences` is not secure storage.
- In Kotlin Multiplatform, use a secure-storage library per target (Keychain on iOS, Keystore on Android) behind a common interface; never fall back silently to plain storage.
- On servers, secrets stay in the secret store or environment, never in config files committed to the repo and never in the database in plain text. Passwords are hashed with a dedicated password hash (bcrypt/Argon2), never encrypted reversibly and never hashed with plain SHA.
- Store the minimum: if a value does not need to persist, keep it in memory only.

### Network security

- **HTTPS everywhere.** Cleartext HTTP is banned in production; on Android keep `usesCleartextTraffic` off and ship a network security config that does not allow cleartext.
- Certificate pinning is a `strict`-level choice: it blocks man-in-the-middle attacks with rogue CAs, but a rotated or expired pin locks every user out until an app update ships. Pin with a backup pin and a rotation plan, or do not pin.
- Validate TLS properly: never install a trust-all `TrustManager` or hostname verifier that accepts everything, not even "temporarily" for debugging in a release build.
- Send tokens in the `Authorization` header, never in URLs (URLs get logged by proxies and servers).

### Input validation

- Validate all external input — user input, API responses, deep links, file contents — at the boundary, before it reaches business logic or storage.
- On servers, never trust the client: re-validate authorization and input on every request, even if the app already checked.
- Use parameterized queries / ORM bindings, never string-concatenated SQL.
- Treat deep links and intents as untrusted: an exported component must not perform sensitive actions based on unverified extras.

### Auth token handling

- Access tokens are short-lived; refresh tokens rotate and are stored in secure storage (above). On logout, clear tokens locally and revoke server-side where supported.
- Refresh flow must be single-flight: concurrent 401s trigger one refresh, not a stampede, and a failed refresh logs the user out cleanly instead of looping.
- Never log tokens, passwords, or personal data — see module 06 for the full prohibition list. Error messages shown to users must not reveal whether an account exists or which credential part was wrong.

### Dependencies and build

- Know your dependencies: prefer maintained libraries, check for known vulnerabilities before adding (see module 02 for version policy), and remove unused dependencies — every dependency is attack surface.
- Release builds use R8/ProGuard shrinking and obfuscation on Android; keep rules must not expose sensitive class names or disable obfuscation wholesale.
- Debug features (verbose network logging, debug menus, test endpoints) must be impossible to enable in a release build, not merely off by default.

## Examples

```kotlin
// WRONG: secret hardcoded in source, committed to the repo forever
object ApiConfig {
    const val API_KEY = "sk-live-9f2c7ab41d"
}

// RIGHT: secret injected from environment / build configuration
object ApiConfig {
    val apiKey: String = System.getenv("API_KEY")
        ?: error("API_KEY environment variable is not set")
}
```

```kotlin
// WRONG: refresh token in plain SharedPreferences, readable on a rooted device
prefs.edit().putString("refresh_token", token).apply()

// RIGHT: encrypted storage backed by the Android Keystore
val securePrefs = EncryptedSharedPreferences.create(
    context,
    "secure_prefs",
    MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
)
securePrefs.edit().putString("refresh_token", token).apply()
```

```kotlin
// WRONG: trust-all TLS "to make staging work" — accepts any certificate
val trustAll = object : X509TrustManager {
    override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
    override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
    override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
}

// RIGHT: default platform TLS validation; fix the staging certificate instead
val client = HttpClient(CIO) {
    install(ContentNegotiation) { json() }
    // No custom trust manager: certificates are validated by the platform.
}
```

```kotlin
// WRONG: SQL built by string concatenation — injection waiting to happen
val query = "SELECT * FROM users WHERE email = '$email'"

// RIGHT: parameterized query through the ORM/driver binding
val user = database.userQueries.selectByEmail(email).executeAsOneOrNull()
```

```kotlin
// WRONG: token in the URL, where proxies and logs will keep it
client.get("https://api.example.com/profile?access_token=$token")

// RIGHT: token in the Authorization header over HTTPS
client.get("https://api.example.com/profile") {
    header(HttpHeaders.Authorization, "Bearer $token")
}
```

## Checklist

- [ ] Security level was the user's choice (project pattern, recorded `security-level:` in config, or asked and recorded).
- [ ] Nothing was added at this stage (auth provider, crypto library, pinning, analytics/crash SDK) without asking first and receiving approval.
- [ ] No secrets hardcoded or committed; secrets come from environment/secret store, and any leaked secret was rotated.
- [ ] Tokens and credentials are in Keystore/Keychain-backed secure storage, never plain preferences or files.
- [ ] All production traffic is HTTPS, cleartext is disabled, and TLS validation is the platform default (no trust-all).
- [ ] Certificate pinning, if present, was the user's strict-level choice and has a backup pin plus rotation plan.
- [ ] External input is validated at the boundary; SQL is parameterized; exported components treat extras as untrusted.
- [ ] Access tokens are short-lived, refresh is single-flight with rotation, and logout clears and revokes tokens.
- [ ] No tokens, passwords, or personal data in logs (module 06) or in URLs.
- [ ] Release build has R8/obfuscation on and debug features impossible to enable.
