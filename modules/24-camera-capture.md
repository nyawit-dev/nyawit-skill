# 24 — Camera & Media Capture

A camera feature touches permissions, hardware quirks, private files, and metadata that can reveal where a user lives. This module governs capturing photos and video so the result is correct, private, and does not break on the long tail of real devices.

## Rules

### User choice

The capture approach is the **user's choice**, not the AI's unilateral decision:

1. **Check the project first.** If the project already captures media a certain way, follow it. Never migrate approaches without an explicit user request.
2. **Check the recorded choice.** If `.nyawit-skill/config.md` contains `camera: camerax|intent`, follow it without asking again.
3. **Ask the user.** If neither exists, offer the options below with their trade-offs, wait for the user's decision, then record it in `.nyawit-skill/config.md` so later tasks do not ask again.

| Choice | Best for | Trade-off |
|---|---|---|
| **CameraX** | In-app capture UI, preview overlays, scanning, video recording | More code and lifecycle handling; you own device-quirk behavior |
| **Intent** | Simple "take a photo" flows, delegating to the system camera app | No control over UI or quality; result handling varies by device |

Default if the user delegates the decision: intent for a single photo attachment, CameraX when the camera is part of the product experience.

### Ask before adding

- Before adding ML Kit or any vision/face-recognition SDK, stop and ask the user first. State exactly what would be added, why it is needed now, the alternatives — including adding nothing — and the cost (APK size, model downloads, data leaving the device, maintenance, and money where relevant).
- Before uploading captured media to any cloud service, or adding a new destination for it, ask first: photos and video are among the most sensitive data an app can hold.
- Wait for explicit approval before adding it. Approval of the broader task is not approval for an unmentioned addition; if the user declines, continue without it or clearly report the resulting limitation.
- Respect the `strictness` choice in `.nyawit-skill/config.md` (`strict|balanced|flexible`, default `balanced`): `strict` means ask about each addition individually, `balanced` means ask before each addition or coherent group, and `flexible` means one approval may cover a clearly listed bundle — anything outside that approved bundle still requires asking first.
- This module is dynamic, not a fixed standard: its defaults are recommendations only. Recorded user choices and rules in `.nyawit-skill/custom/` override those defaults.

### Permissions

- Request the camera permission at the moment of use, with a short rationale shown first when the platform allows it — never on first app launch before the user knows why.
- Handle denial gracefully: explain what is unavailable, offer the intent-based fallback or a settings link, and never loop the permission dialog. A denied permission is a state, not a crash.
- Ask only for what the feature needs. Photo capture does not need microphone or location permission; video with audio needs the microphone, and that is a separate, explainable request.
- On Android, prefer the photo picker / intent flow when the user only needs to attach an existing image — it needs no permission at all.

### CameraX lifecycle

- Bind use cases (`Preview`, `ImageCapture`, `VideoCapture`, `ImageAnalysis`) to a lifecycle owner and unbind when the screen leaves. A camera held open in the background drains battery and blocks other apps.
- Configure only the use cases the feature needs. Running `ImageAnalysis` "just in case" costs CPU and heat on every frame.
- Handle the front/back camera switch and flash/torch states explicitly; not every device has both cameras or a flash unit.
- Expect device quirks: test capture on low-end hardware, handle `ImageCaptureException` as a recoverable error with a retry, and never assume the preview aspect ratio equals the captured image aspect ratio.

### Storage and privacy

- Save captures to app-private storage by default. Writing to shared storage / MediaStore makes the media visible to every app and the gallery — do that only when the user explicitly wants it saved there.
- Strip EXIF metadata before upload or sharing, especially GPS coordinates. A photo of a product should not publish the seller's home location (see module 10).
- Give files non-guessable names and clean up temporary captures the user discarded; orphaned photos accumulate silently.
- When the user deletes a capture in the app, delete the file too — "deleted" that only hides the row is a privacy bug.

### Compression and upload

- Compress and downscale before upload to the size the server actually needs. Uploading a 12 MP original over mobile data is slow, expensive for the user, and usually pointless.
- Respect orientation: apply EXIF rotation when decoding, or photos arrive sideways on the server.
- Uploads go through the networking and sync rules (modules 15 and 11): retry only when safe, queue when offline, show progress for large files, and let the user cancel.
- Keep the original until the upload is confirmed; deleting the only copy before the server acknowledges it loses user data on a flaky connection.

## Examples

```kotlin
// WRONG: permission requested at startup, capture saved to shared storage,
// EXIF (with GPS) uploaded untouched, full-size original over mobile data
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestPermissions(arrayOf(Manifest.permission.CAMERA), 1) // no rationale, no context
    }
    fun onPhotoTaken(file: File) {
        MediaStore.Images.Media.insertImage(contentResolver, file.path, "photo", null)
        api.upload(file) // 8 MB original, GPS coordinates included
    }
}

// RIGHT: permission at moment of use with rationale, private storage,
// metadata stripped, downscaled before upload
suspend fun captureAndUpload(capture: ImageCapture, context: Context) {
    val file = File(context.filesDir, "capture_${UUID.randomUUID()}.jpg")
    capture.takePicture(file) // app-private storage
    val prepared = ImagePrep.downscaleAndStripExif(file, maxDimension = 1600)
    uploadQueue.enqueue(prepared) // offline-safe, confirmed before original is deleted
}
```

```kotlin
// WRONG: use cases bound forever, analysis running for no reason
cameraProvider.bindToLifecycle(owner, selector, preview, imageCapture, imageAnalysis)

// RIGHT: only the use cases the feature needs, released with the screen
val camera = cameraProvider.bindToLifecycle(owner, selector, preview, imageCapture)
// on dispose: cameraProvider.unbindAll()
```

```kotlin
// WRONG: denial treated as a dead end
if (!granted) finish()

// RIGHT: denial is a state with a fallback
if (!granted) {
    showRationale(
        message = "Camera access lets you photograph the item.",
        fallback = { launchSystemCameraIntent() },
    )
}
```

## Checklist

- [ ] The choice was the user's (project pattern, recorded config, or asked and recorded).
- [ ] Nothing was added at this stage without asking first and receiving approval.
- [ ] Permission is requested at moment of use with rationale; denial has a graceful fallback.
- [ ] Only needed permissions are requested; microphone/location are separate, justified asks.
- [ ] Camera use cases are bound to a lifecycle and released; only needed use cases run.
- [ ] Captures land in app-private storage unless the user chose shared storage.
- [ ] EXIF/GPS metadata is stripped before upload or sharing.
- [ ] Images are downscaled/compressed before upload; orientation is applied.
- [ ] Originals are kept until upload is confirmed; discarded captures are cleaned up.
