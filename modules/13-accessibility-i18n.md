# 13 — Accessibility and Internationalization

An app only some people can use is an unfinished product. This module governs screen-reader support, touch targets, contrast, font scaling, string resources, and locale-aware formatting across every Kotlin platform.

## Rules

### User choice

Supported locales and the accessibility target are the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already has locales, string resources, or accessibility conventions, follow them. Never drop a locale or weaken accessibility without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `locales: ...` (the recorded list, e.g. `locales: en, id`) or an accessibility target, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record them in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Single locale, accessibility basics** | Early products, internal tools | Fastest to ship; excludes users until revisited |
| **Multi-locale from the start** | Public products, known international audience | String discipline from day one; translation cost per release |
| **Full accessibility target** (WCAG AA-minded) | Public/government/education products, large audiences | Contrast, scaling, and screen-reader testing in the definition of done |

Default if the user delegates the decision: externalize all strings from the start (cheap now, painful later), ship the user's primary locale, and meet accessibility basics on every screen.

### Ask before adding

- Before adding a translation service, a new locale, or an i18n/accessibility library, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing or reusing what already exists — and the cost (new dependencies, maintenance, runtime or migration impact, lock-in, and money where relevant).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Accessibility basics

- Every interactive element has a meaningful label: `contentDescription` on icon buttons and images that convey information; decorative images get `contentDescription = null` so screen readers skip them.
- Touch targets are at least 48dp (Material guidance) even if the visible icon is smaller; on TV, every focusable element has a clearly visible focus state and logical D-pad order.
- Text contrast meets WCAG AA (4.5:1 for body text, 3:1 for large text) in both light and dark themes. Never convey information by color alone — pair it with text, icon, or shape.
- Layouts survive font scaling to at least 1.3x (and system maximum where feasible): no fixed-height text containers that clip, no text baked into images.
- Semantics are explicit in Compose: merge related elements (`semantics(mergeDescendants = true)`) so a row reads as one item, set roles/headings where appropriate, and provide state descriptions for toggles, progress, and errors.
- Errors are announced and associated with their field, not shown only as a red border.

### String resources

- **No hardcoded user-facing text** in UI code. All strings live in resources (`strings.xml`, Compose Multiplatform resources, or the platform equivalent) from the first screen, even for a single locale.
- Strings are whole sentences with placeholders (`"Hello, %1$s"`), never concatenated fragments — word order differs per language.
- Use quantity/plural resources for counts ("1 item" / "5 items"); never `if (count == 1)` string hacks in code.
- Keep format specifiers type-safe and identical across locales; a missing or mismatched placeholder is a crash in that locale.
- Developer-facing text (logs, exceptions) stays in one language and out of string resources (see module 06).

### Locale-aware formatting and RTL

- Dates, times, numbers, percentages, and currency are formatted with locale-aware formatters (`DateTimeFormatter` with locale, `NumberFormat.getCurrencyInstance(locale)`), never hand-built patterns or hardcoded symbols.
- Never assume date order, decimal separators, or currency placement; the formatter knows.
- Layouts use start/end, not left/right, so RTL locales mirror correctly. Icons that imply direction (back, forward, send) mirror in RTL; media controls and clocks do not.
- Sorting and case conversion use locale rules where user-visible (`Collator`, locale-aware `uppercase(locale)`), not default-locale shortcuts.
- Time zones are explicit: store instants in UTC, display in the user's zone, and say which zone a displayed time uses when it matters.

### Testing accessibility and locales

- Walk each main screen with TalkBack (or the platform screen reader) at least once before release; unlabeled or confusing elements are bugs.
- Check the largest font scale and a long-string pseudo-locale (or German) for clipping and overflow.
- Automated checks where available (Compose semantics assertions in tests, lint accessibility checks) run in CI, not as a manual afterthought.

## Examples

```kotlin
// WRONG: icon-only button with no label; screen reader announces "button"
IconButton(onClick = onDelete) {
    Icon(Icons.Default.Delete, contentDescription = null)
}

// RIGHT: meaningful content description describing the action
IconButton(onClick = onDelete) {
    Icon(Icons.Default.Delete, contentDescription = stringResource(R.string.delete_item))
}
```

```kotlin
// WRONG: hardcoded text, concatenated fragments, plural hack
Text("Halo, " + userName + "! Kamu punya " + count + if (count == 1) " pesan" else " pesan")

// RIGHT: whole-sentence resources with placeholders and plurals
Text(stringResource(R.string.greeting, userName))
Text(pluralStringResource(R.plurals.unread_messages, count, count))
```

```kotlin
// WRONG: hand-built date and currency, wrong in most locales
Text("${date.dayOfMonth}/${date.monthValue}/${date.year} — Rp${amount}")

// RIGHT: locale-aware formatting
val dateText = date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale))
val priceText = NumberFormat.getCurrencyInstance(locale).format(amount)
Text("$dateText — $priceText")
```

```kotlin
// WRONG: tiny touch target, color-only status, fixed height that clips scaled text
Box(Modifier.size(24.dp).clickable { toggle() }.background(if (on) Green else Red))
Text(status, Modifier.height(20.dp))

// RIGHT: 48dp target, icon + text state, flexible height
Row(
    Modifier
        .defaultMinSize(minHeight = 48.dp)
        .clickable { toggle() }
        .semantics { stateDescription = if (on) "On" else "Off" },
    verticalAlignment = Alignment.CenterVertically,
) {
    Icon(if (on) Icons.Default.CheckCircle else Icons.Default.Cancel, contentDescription = null)
    Text(status)
}
```

```kotlin
// WRONG: left/right padding breaks RTL mirroring
Row(Modifier.padding(left = 16.dp)) { /* ... */ }

// RIGHT: start/end padding mirrors automatically in RTL
Row(Modifier.padding(start = 16.dp, end = 16.dp)) { /* ... */ }
```

## Checklist

- [ ] Locales and accessibility target were the user's choice (project pattern, recorded `locales:` in config, or asked and recorded).
- [ ] Nothing was added at this stage (translation service, new locale, i18n library) without asking first and receiving approval.
- [ ] Every interactive element has a meaningful label; decorative images have null content description.
- [ ] Touch targets are at least 48dp; TV focus states are visible with logical D-pad order.
- [ ] Text contrast meets WCAG AA in light and dark themes; information is never conveyed by color alone.
- [ ] Layouts survive large font scaling without clipping; no text baked into images.
- [ ] No hardcoded user-facing strings; whole-sentence resources with placeholders and plural resources.
- [ ] Dates, numbers, and currency use locale-aware formatters; instants stored in UTC, displayed in user zone.
- [ ] Layouts use start/end and mirror correctly in RTL.
- [ ] Main screens were walked with a screen reader and checked at large font scale / long-string locale.
