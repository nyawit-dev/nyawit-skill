# 25 — Forms & Validation

Forms are where users give an app their data and their patience. Bad validation loses both: errors shown too early feel like nagging, errors shown too late waste a submission, and losing typed input on rotation or a server error is unforgivable. This module governs form state, validation timing, and error presentation.

## Rules

### User choice

The validation style is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already validates forms a certain way, follow it. Never restyle validation across the app without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `validation-style: inline|on-submit`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **Inline** | Long forms, format-heavy fields (email, phone, amounts) | More state per field; can feel naggy if timed badly |
| **On-submit** | Short forms, login, search filters | User discovers all errors at once, after effort |

Default if the user delegates the decision: inline for forms with more than three fields or strict formats, on-submit for short forms.

### Ask before adding

- Before adding a form/validation library, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including hand-rolled validation with no new dependency — and the cost (dependencies, learning curve, maintenance, lock-in).
- Before making a field required, or adding a new required field to an existing form, ask first: every required field costs completions, and some fields carry privacy or legal weight.
- Before tracking form analytics (field focus, abandonment, keystrokes), ask first and treat it as the data-collection decision it is (see module 27).
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Field state

- Each field has explicit state: value, touched/dirty, error, and whether validation has run. State lives in the ViewModel/state holder (see module 04), not scattered in composables, so it survives rotation and process death where the platform allows.
- Never lose user input: rotation, navigation away and back, a failed submission, or a server error must leave every field exactly as typed. Clearing the form is only for confirmed success or an explicit user action.
- Distinguish "empty" from "invalid". An untouched optional field is not an error; a required field left empty becomes an error at submit (or on blur), not while the user is still typing their first characters.

### Validation timing

- Validate on submit always; revalidate on change only after a field has shown an error, so fixing the input clears the message immediately but typing into a fresh field is not interrupted.
- Do not validate on every keystroke from the start. An email field that screams "invalid" after the first letter teaches users to ignore errors.
- On submit with errors, move focus/scroll to the first invalid field and summarize when there are several. Making the user hunt for the red field is a defect.
- Debounce expensive validation (uniqueness checks against a server) and cancel stale checks; a slow response for an old value must not overwrite the state of the current one.

### Input experience

- Set the right keyboard/input type per field: email, phone, number, password, multiline. The wrong keyboard is a daily tax on every user.
- Use autofill hints (email, password, name, address, one-time code) so password managers and the platform can help; never block paste in password or code fields.
- Format as the user types only when it cannot fight them (phone grouping, currency). Never reformat in a way that moves the cursor or eats characters.
- Labels stay visible; placeholder text is not a label. Required vs optional is marked consistently, and the mark is explained once.

### Errors and accessibility

- Error messages say what is wrong and how to fix it, in plain language: "Enter a valid email, like name@example.com" — not "Invalid input" and never a raw server code.
- Errors are announced to screen readers and associated with their field semantically, not conveyed by color alone. Focus moves to the first error on failed submit (see module 13).
- Client validation is a courtesy; **server validation is authoritative**. Always handle server field errors by mapping them back onto the fields, keeping the user's input intact (see module 15).
- Never validate security-sensitive rules only on the client (password policy, uniqueness, permissions). The client hints; the server decides (see module 10).

## Examples

```kotlin
// WRONG: validates from the first keystroke, input lost on error,
// generic message, state trapped in the composable
@Composable
fun EmailField() {
    var email by remember { mutableStateOf("") } // lost on rotation
    OutlinedTextField(
        value = email,
        onValueChange = { email = it },
        isError = !email.contains("@"), // error before the user finishes typing
        supportingText = { if (!email.contains("@")) Text("Invalid input") },
    )
}

// RIGHT: state in the ViewModel, error only after touch/submit,
// revalidates while fixing, specific message, right keyboard + autofill
data class EmailFieldState(
    val value: String = "",
    val touched: Boolean = false,
    val submitted: Boolean = false,
) {
    val error: String?
        get() = when {
            value.isBlank() && submitted -> "Email is required"
            (touched || submitted) && !EMAIL_REGEX.matches(value) ->
                "Enter a valid email, like name@example.com"
            else -> null
        }
}
```

```kotlin
// WRONG: server error wipes the form
fun submit() = viewModelScope.launch {
    runCatching { api.register(form.value) }
        .onFailure { _form.value = FormState() } // everything the user typed: gone
}

// RIGHT: input preserved, server field errors mapped back onto fields
fun submit() = viewModelScope.launch {
    when (val result = repository.register(form.value)) {
        is Result.Success -> navigateToHome()
        is Result.FieldErrors -> _form.update { it.withServerErrors(result.errors) }
        is Result.Failure -> _form.update { it.copy(formError = result.message) }
    }
}
```

```kotlin
// WRONG: submit button silently does nothing when invalid
Button(onClick = { if (form.isValid) submit() }) { Text("Save") }

// RIGHT: submit validates, focuses the first error, explains itself
Button(onClick = {
    val firstError = form.validateAll()
    if (firstError == null) submit() else focusRequester(firstError).requestFocus()
}) { Text("Save") }
```

## Checklist

- [ ] The choice was the user's (project pattern, recorded config, or asked and recorded).
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Field state (value, touched, error) lives outside the UI and survives rotation.
- [ ] User input is never lost on rotation, navigation, or failed submission.
- [ ] Validation timing: on submit always, on change only after an error has shown.
- [ ] Failed submit focuses/scrolls to the first invalid field.
- [ ] Correct keyboard/input types and autofill hints are set; paste is never blocked.
- [ ] Error messages are specific, plain-language, and accessible (not color alone).
- [ ] Server validation errors map back onto fields; client rules are hints, server decides.
