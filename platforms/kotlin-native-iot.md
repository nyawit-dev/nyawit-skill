# Platform — Kotlin/Native & IoT

Kotlin/Native compiles Kotlin to standalone native binaries for Linux, macOS, Windows, and ARM boards like Raspberry Pi — no JVM required. This module governs targets, the memory model, C interop, GPIO, and headless deployment. Library options are catalogued in `docs/frameworks.md`.

## Rules

### User choice

The native target is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already declares native targets, follow them. Never add or drop a target without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `native-target: linux|macos|windows|raspberry-pi`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Linux x64/ARM64** (`native-target: linux`) | Servers, containers, CLI tools without a JVM | Fast startup, small footprint; fewer libraries than JVM |
| **macOS** (`native-target: macos`) | Native Mac CLI tools and daemons | Requires a Mac (or macOS CI runner) to build |
| **Windows** (`native-target: windows`) | Native Windows executables | MinGW toolchain quirks; path/encoding pitfalls |
| **Raspberry Pi** (`native-target: raspberry-pi`) | GPIO, sensors, home automation, kiosks | ARM cross-compile or slow on-device builds; SD-card wear and power loss are real |

Default if the user delegates the decision: Linux, adding Raspberry Pi only when hardware access is the point.

### Ask before adding

- Before adding C libraries via interop, GPIO frameworks (Pi4J, diozero), MQTT/cloud IoT services, or telemetry, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Targets and build

- Declare targets explicitly (`linuxX64`, `linuxArm64`, `macosArm64`, `mingwX64`); shared code lives in `commonMain`, platform code in the matching source set behind `expect`/`actual`.
- Only multiplatform libraries work: kotlinx-coroutines, kotlinx-serialization, kotlinx-io, Okio, Ktor client. JVM-only libraries (Jackson, JDBC, Spring) do not exist here — check before promising.
- Debug builds are slow to link; use `linkReleaseExecutable` for anything deployed, and measure binary size and startup time.
- Cross-compilation: Linux targets build on Linux CI; macOS targets need a macOS runner; Raspberry Pi binaries cross-compile as `linuxArm64` — never require building on the Pi itself.

### Memory model and concurrency

- The current memory model allows sharing mutable state between threads, but data races are still your bug: guard shared state with atomics (`kotlin.concurrent.atomics`) or confine it to one dispatcher.
- Prefer structured concurrency with `Dispatchers.Default`; there is no `Dispatchers.Main` guarantee outside Apple UI targets.
- Native code crashes hard: an uncaught exception or bad C pointer kills the process. Validate at boundaries; never let exceptions escape into C callbacks.

### C interop

- Wrap every C API behind a small Kotlin facade; raw pointers (`CPointer`, `memScoped`, `alloc`) never leak into business logic.
- Ownership is explicit: document who frees each allocation, and free it in `finally`/`usePinned` scopes. Leaks on a device that runs for months are fatal.
- Generate bindings with `cinterop` from a `.def` file checked into the repo; pin the C library version it was generated against.

### Raspberry Pi and GPIO

- Access GPIO through Pi4J or diozero behind your own interface, so logic tests run on a laptop with a fake. Never scatter pin numbers through the code; one `Pins` object owns the wiring map.
- Debounce inputs in software; treat sensor reads as unreliable (retry, range-check, timestamp) and fail safe: outputs default to the safe state on startup and on error.
- The SD card is fragile: log to RAM or rotate aggressively, write state atomically, and design for sudden power loss — the device must recover unattended.
- Run as a systemd service with `Restart=on-failure`, a dedicated non-root user, and only the device permissions it needs (`gpio` group), never as root by default.

### Deployment and CI

- Ship a single binary plus a systemd unit (Linux/Pi) or a signed executable (macOS/Windows); version it, and keep the previous binary for rollback.
- CI builds every declared target on matching runners and runs `commonTest` plus native tests; a target that is not built in CI will silently rot.
- Health-check headless services (exit code, heartbeat file, or local HTTP endpoint) so a watchdog can restart a hung process.

### Time and offline operation

- Devices boot without network and often without a correct clock: never assume wall-clock time is right at startup; sync via NTP when available and timestamp data with monotonic time plus a synced flag.
- Buffer telemetry locally with a bounded queue and upload when connectivity returns; dropping oldest data under pressure is a stated policy, not an accident.

## Examples

```kotlin
// WRONG: raw pointer and manual free scattered in business logic; leak on error
fun readSensor(): Int {
    val buf = nativeHeap.allocArray<ByteVar>(64)
    val n = c_read_sensor(buf, 64)
    if (n < 0) error("read failed")        // buf leaked
    val value = buf[0].toInt()
    nativeHeap.free(buf)
    return value
}

// RIGHT: interop confined to a facade, memory scoped, errors as values
class SensorReader {
    fun read(): Result<Int> = memScoped {
        val buf = allocArray<ByteVar>(64)  // freed when the scope exits
        val n = c_read_sensor(buf, 64)
        if (n < 0) Result.failure(IOException("sensor read failed"))
        else Result.success(buf[0].toInt())
    }
}
```

```kotlin
// WRONG: pin numbers and Pi4J types spread through the app; untestable
val pi4j = Pi4J.newAutoContext()
val led = pi4j.digitalOutput().create(17)
led.high()

// RIGHT: hardware behind an interface; wiring in one place; fake in tests
interface Led { fun on(); fun off() }
object Pins { const val STATUS_LED = 17 }
class PiLed(context: Context) : Led { /* Pi4J impl using Pins.STATUS_LED */ }
class FakeLed : Led { var state = false; override fun on() { state = true }; override fun off() { state = false } }
```

## Checklist

- [ ] Target follows the recorded `native-target` choice; nothing added without asking.
- [ ] Only multiplatform libraries used; no JVM-only dependency sneaked in.
- [ ] Shared mutable state guarded; exceptions never escape into C callbacks.
- [ ] C interop confined to facades with explicit ownership and freeing.
- [ ] GPIO behind interfaces with one wiring map; logic tested with fakes.
- [ ] Device survives power loss: atomic writes, safe output defaults, systemd restart.
- [ ] CI builds every declared target; deployed binary is versioned with rollback.
