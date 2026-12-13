# 29 — Animation & Motion (2D and 3D)

Animation is communication, not decoration: it shows where things came
from, what changed, and what is focused. This module governs 2D motion
(Compose animation, Canvas, Lottie/Rive), component effects (focus glow,
shimmer, parallax), and 3D (Filament/SceneView, OpenGL, model viewers) —
with performance budgets, because a beautiful animation that drops frames
on a cheap TV box is a bug, not a feature.

### User choice

The motion approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has an animation
   approach (e.g. per-style component effects, a Lottie setup, a 3D
   engine), follow it. Never replace the motion language unasked.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains
   `motion-style: subtle|expressive|playful` and
   `animation-library: compose|lottie|rive|custom`, follow them.
3. **Ask the user.** If neither exists, offer the options below with
   trade-offs, wait for the decision, then record it.

| Option | Strengths | Costs |
|---|---|---|
| **Compose animation** (`animate*AsState`, `AnimatedVisibility`, `updateTransition`, springs) | No dependency, state-driven, interruptible | Hand-built; complex illustrated motion is slow to author |
| **Lottie** | Designer-authored vector animation from After Effects | Extra dependency + asset pipeline; limited interactivity |
| **Rive** | Interactive, state-machine-driven animation | Extra dependency; designer tool required |
| **Canvas custom drawing** | Full control, particles, waveforms, gauges | You own performance and correctness |
| **3D (SceneView/Filament)** | Real models, lighting, orbit | Heavy: APK size, GPU cost, asset pipeline; justify it |
| **Fake 3D** (parallax, tilt, layered shadows, `graphicsLayer` rotation) | Cheap, runs anywhere | Not real 3D; keep it tasteful |

For 3D specifically, also record `three-d: none|fake|filament|opengl`.

### Ask before adding

Before adding an animation library (Lottie, Rive), a 3D engine
(SceneView/Filament, OpenGL bindings), model assets (.glb/.gltf), or a
motion-heavy redesign, stop and ask the user first. State what would be
added, why, the alternatives — including a Compose-only or fake-3D
version — and the cost (APK size, GPU/battery, frame budget on the
weakest target device). Respect the recorded `strictness` choice, and
remember rules in `.nyawit-skill/custom/` override these defaults.

## Rules

### Motion principles

- Every animation answers a question: where did this come from, what
  changed, what is focused now? Motion without a job is removed.
- Prefer physics-based springs for interactive motion (focus, drag,
  expand) — they are interruptible and feel alive. Prefer tween with
  easing for choreographed entrances/exits. Never animate with linear
  easing except for continuous rotation/progress.
- Durations: micro-interactions 100–200ms, screen transitions
  250–400ms, celebratory moments up to 800ms. Slower than that feels
  broken, not premium.
- Respect reduced-motion settings and provide a way to tone motion down;
  vestibular safety is not optional.

### Component effects

- Focus/hover/pressed effects (scale, glow, border, elevation, tilt) are
  part of the component contract: every interactive component defines
  them, driven by the design tokens, identical in feel across screens.
  On TV, the focus effect *is* the cursor — it must be unmistakable at
  three meters and animate without lagging the remote.
- Loading shimmer/skeleton matches the real layout's shape; a spinner
  alone is the last resort.
- Ripple/indication follows the theme; custom indication is a design
  decision, recorded, not per-screen improvisation.
- Effects must not change layout size in a way that shifts neighbours
  (animate scale/alpha/translation, not width/height, unless layout
  animation is the point).

### 2D animation

- State-driven first: `animateFloatAsState`, `AnimatedVisibility`,
  `AnimatedContent`, `updateTransition` for multi-property state.
  Imperative `Animatable` only when you need control (gestures, decay).
- Shared-element / container transforms for list→detail continuity where
  the platform supports it; fall back gracefully where it does not.
- Canvas particles/effects: cap particle count, reuse objects, no
  allocation in the draw loop, pause when off-screen or backgrounded.
- Lottie/Rive assets: versioned in the repo, sized reasonably, themed
  colors where supported, paused when not visible.

### 3D animation

- Justify real 3D: product viewer, game, spatial UI. For decoration,
  fake 3D (parallax layers, `graphicsLayer` rotationX/Y with camera
  distance, dynamic shadows) wins on cost.
- Filament/SceneView: load models async, cap texture sizes, one render
  surface, release the engine with the lifecycle, test on the weakest
  target GPU — TV boxes and low-end phones included.
- Model assets are content with licensing: record source and license;
  never ship a model of unknown origin.
- Camera motion is eased and user-controllable; auto-rotation pauses on
  interaction and respects reduced motion.

### Physics & engineering realism

Professional motion obeys physics; amateur motion just moves. Apply real
mechanics, tuned, not decoration:

- **Springs, not durations, for anything touchable.** Model interactive
  motion as a damped spring: choose stiffness (how fast it responds) and
  damping ratio (how much it overshoots). Damping ratio below 1.0 gives
  lively overshoot for focus/selection; at or above 1.0 gives calm,
  no-overshoot settling for panels and dialogs. State the values and why.
- **Momentum and friction.** Flings and scrolls decay with friction
  (exponential decay), carry the gesture's release velocity into the
  animation, and stop at boundaries with a soft resistance curve —
  never a hard wall, never constant speed then sudden stop.
- **Gravity where things fall.** Falling/dropping elements accelerate
  (ease-in), bounce with energy loss (each bounce lower, restitution
  below 1.0), and settle. Rising/floating elements decelerate.
- **Follow-through and overlap.** Secondary parts (icons, badges, shadows,
  trailing cards) lag the primary motion slightly and settle after it.
  Stagger list entrances by a small constant (30–50ms) so the eye reads
  order, not chaos.
- **Squash and stretch conserve volume.** If an element stretches on one
  axis it compresses on the other; total area stays believable. Use
  sparingly in professional UI — a hint, not cartoon.
- **Particles obey forces.** Velocity, gravity, drag, lifespan, and
  collision with bounds; spawn rate and count are budgeted, randomness
  is seeded/tuned, not noise. Confetti falls and flutters; sparks fly
  and fade; liquid fills with a surface wave that damps out.
- **Liquid/glass effects are simulated, not faked with opacity alone:**
  blur radius, highlight movement, and refraction offset move together
  with the surface; a static translucent rectangle is not liquid glass.
- **Delta-time independence.** Motion is a function of elapsed time, not
  frame count: the same animation lasts the same wall-clock time at
  30Hz, 60Hz, and 120Hz. Fixed-timestep integration for simulations
  (particles, physics) with interpolation for rendering.
- **Numerical stability.** Springs with extreme stiffness explode at low
  frame rates; clamp delta time, sub-step the integration when needed,
  and test the worst case (a janked 30fps frame mid-animation).
- **Continuity of velocity.** When an animation is interrupted or
  retargeted, the new motion starts from the current position *and*
  current velocity. A visible velocity jump reads as a glitch.

### Performance

- Animate only cheap properties: alpha, translation, scale, rotation.
  Animating layout, shadows, or blur every frame is how cheap devices
  drop to 20fps.
- No allocation, IO, or logging inside animation/draw loops.
- Verify on the weakest target device, not the emulator: frame time
  during the heaviest animation is part of "done".
- Infinite animations stop when the screen is not visible.

## Examples

```kotlin
// WRONG: linear tween, layout-animating, hardcoded, ignores focus state
val width by animateDpAsState(if (focused) 320.dp else 300.dp,
    tween(durationMillis = 600, easing = LinearEasing), label = "w")
Box(Modifier.width(width).background(Color(0xFF112233)))

// RIGHT: spring-driven scale + glow from tokens, layout untouched
val scale by animateFloatAsState(
    targetValue = if (focused) spec.focusScale else 1f,
    animationSpec = spring(dampingRatio = 0.75f, stiffness = 400f),
    label = "tileFocusScale",
)
Box(
    Modifier
        .graphicsLayer { scaleX = scale; scaleY = scale }
        .border(spec.focusBorder, roles.focus, shape)
)
```

```kotlin
// WRONG: 3D engine added silently for a decorative logo spin
implementation("io.github.sceneview:sceneview:2.x") // +40MB, no approval

// RIGHT: fake 3D with graphicsLayer — approved, cheap, runs on a TV box
val rotation by animateFloatAsState(if (focused) 8f else 0f, spring(), label = "tilt")
Box(Modifier.graphicsLayer {
    rotationY = rotation
    cameraDistance = 12f * density
})
```

## Checklist

- [ ] Motion style and animation library are the user's recorded choices.
- [ ] Nothing (library, engine, model asset) added without asking first.
- [ ] Every animation has a job; durations and easing follow the rules.
- [ ] Component effects (focus/pressed/loading) defined via tokens, consistent everywhere.
- [ ] Only cheap properties animated; no allocation in draw/animation loops.
- [ ] Infinite/3D rendering pauses off-screen; engine released with lifecycle.
- [ ] Reduced-motion respected; verified smooth on the weakest target device.
- [ ] Physics is real: springs with stated stiffness/damping, friction decay, gravity with energy loss, velocity continuity on interruption.
- [ ] Delta-time independent; stable at 30Hz and 120Hz; particles obey forces within budget.
