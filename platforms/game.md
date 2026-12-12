# Platform — Kotlin Games

Kotlin games run on LibGDX (+KTX), KorGE, or raw LWJGL. This module governs the game loop, asset lifecycle, input, save data, and the performance discipline a frame budget demands. Library options are catalogued in `docs/frameworks.md`.

## Rules

### User choice

The game engine is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already uses an engine, follow it. Never migrate engines without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `game-engine: libgdx|korge|lwjgl`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **LibGDX + KTX** (`game-engine: libgdx`) | 2D/3D games targeting desktop, Android, iOS, web from one codebase | Mature and battle-tested; Java-style API, KTX softens it; asset pipeline is manual |
| **KorGE** (`game-engine: korge`) | Pure-Kotlin 2D games, coroutine-friendly code | Idiomatic Kotlin; smaller community and fewer platform guarantees |
| **LWJGL** (`game-engine: lwjgl`) | Custom engines, maximum control over rendering | You build everything yourself: loop, batching, input, audio |

Default if the user delegates the decision: LibGDX + KTX.

### Ask before adding

- Before adding physics engines (Box2D), ECS libraries (Ashley, Fleks), pathfinding, analytics, ads/IAP SDKs, or external services, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Game loop and delta time

- Separate update from render. Update game state with a **fixed timestep** (accumulator pattern) for deterministic physics; render as fast as the display allows, interpolating if needed.
- Never move entities by a constant per frame. Scale movement by delta time (or fixed step count) so gameplay speed is identical at 30 Hz and 144 Hz.
- Clamp delta time (e.g. max 0.25 s) so returning from a pause or a hitch does not teleport entities through walls.
- Pause updates when the window loses focus or the app is backgrounded; resume without a time jump.

### Performance budget

- The frame budget is 16.6 ms at 60 fps. Treat allocations inside the loop as bugs: reuse vectors, rectangles, and iterators; pool frequently spawned objects (particles, projectiles).
- Batch draw calls: one texture atlas and one `SpriteBatch` flush per layer, not one per sprite. Sort by texture, not by entity.
- No string building, logging, or file I/O inside the loop. Precompute HUD strings when values change.
- Profile before optimizing: measure frame time per system (update, physics, render) and fix the measured bottleneck, not the guessed one.

### Assets and disposal

- Load assets through the engine's asset manager with a loading screen; never block the first frame on synchronous disk reads.
- Every disposable (texture, sound, font, mesh) has exactly one owner that disposes it. Screens dispose what they created; shared assets live in the asset manager.
- Use texture atlases; loose PNGs per sprite mean a texture bind per draw.
- Keep asset paths in constants or a manifest, not string literals scattered through gameplay code.

### Structure, ECS, and input

- Separate game logic from rendering: entities/systems update state; renderers only read it. Logic must be testable headlessly.
- Adopt an ECS (Ashley, Fleks) only when entity variety justifies it; a plain list of typed entities is fine for small games. Record the decision with the user.
- Map raw input (keys, touches, gamepad) to named actions (`Jump`, `Pause`) in one input layer. Gameplay code never reads key codes directly, so rebinding and new platforms stay cheap.
- Handle every platform the build targets: touch targets on mobile, gamepad focus on TV/console, window resize everywhere.

### Save data

- Serialize saves with kotlinx-serialization into a versioned format (`"version": 3`); migrate old versions explicitly, never crash on an old save.
- Write saves atomically (temp file + rename) and keep a backup slot; a crash mid-write must not corrupt progress.
- Store settings separately from progress. Cloud save / accounts are additions that require asking first.

### Audio

- Music and sound effects are separate channels with independent volume settings, persisted with settings.
- Preload short effects; stream long music. Never decode audio on the render thread.
- Respect platform audio focus/interruptions (calls, other apps) and resume cleanly.

## Examples

```kotlin
// WRONG: frame-rate-dependent movement, allocation and texture churn per frame
override fun render() {
    player.x += 5f                                  // faster on 144 Hz than 30 Hz
    val pos = Vector2(player.x, player.y)           // allocation every frame
    batch.begin()
    batch.draw(Texture("player.png"), pos.x, pos.y) // loads + leaks a texture per frame
    batch.end()
}

// RIGHT: fixed-step update, reused state, atlas region owned by asset manager
private val accumulator = 0f
override fun render() {
    accumulator += minOf(Gdx.graphics.deltaTime, 0.25f)
    while (accumulator >= STEP) { update(STEP); accumulator -= STEP }
    batch.begin()
    batch.draw(playerRegion, player.x, player.y) // region from shared atlas, no allocation
    batch.end()
}
private fun update(dt: Float) { player.x += player.speed * dt }
```

```kotlin
// WRONG: gameplay reads raw keys; rebinding means hunting through game code
if (Gdx.input.isKeyPressed(Input.Keys.SPACE)) player.jump()

// RIGHT: input layer maps devices to actions once
enum class Action { JUMP, PAUSE }
val bindings = mapOf(Input.Keys.SPACE to Action.JUMP, Input.Keys.ESCAPE to Action.PAUSE)
if (input.isPressed(Action.JUMP)) player.jump()
```

## Checklist

- [ ] Engine follows the recorded `game-engine` choice; nothing added without asking.
- [ ] Update uses fixed timestep with clamped delta; gameplay speed is frame-rate independent.
- [ ] No allocations, logging, or I/O inside the game loop; draw calls batched by atlas.
- [ ] Every disposable has one owner and is disposed; assets load via asset manager.
- [ ] Game logic is separate from rendering and testable headlessly.
- [ ] Input goes through named actions, not raw key codes in gameplay code.
- [ ] Saves are versioned, migrated, and written atomically with a backup.
