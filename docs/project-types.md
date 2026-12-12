# Kotlin Project Types

Everything that can be built with Kotlin, grouped. Each group maps to the skill's platform modules. The installer detects the
framework from build files and installs only that platform module.

## 1. Mobile
- Android phone/tablet app — `platforms/android.md`
- Android TV app — `platforms/android-tv.md`
- Wear OS app — `platforms/wear-os.md`
- Android Automotive / Android Auto — `platforms/android.md`
- Foldable / large-screen Android — `platforms/android.md`
- iOS app via Kotlin Multiplatform — `platforms/kotlin-multiplatform.md`

## 2. Cross-platform UI
- Compose Multiplatform (Android/iOS/desktop/web) — `platforms/compose-multiplatform.md`
- KMP shared logic library (no UI) — `platforms/kotlin-multiplatform.md`

## 3. Desktop
- Compose Desktop app — `platforms/desktop.md`
- JavaFX desktop app — `platforms/desktop.md`
- CLI / TUI tool — `platforms/kotlin-cli-library.md`

## 4. Web frontend
- Kotlin/Wasm web app — `platforms/kotlin-wasm.md`
- Kotlin/JS (React, plain DOM) — `platforms/kotlin-js-web.md`
- Compose for Web — `platforms/compose-multiplatform.md`

## 5. Backend / server
- Ktor API / web service — `platforms/ktor-server.md`
- Spring Boot service — `platforms/spring-kotlin.md`
- Micronaut / Quarkus service — `platforms/micronaut-quarkus.md`; Vert.x / http4k — closest: spring-kotlin
- gRPC service — `platforms/grpc-service.md`
- Serverless function (AWS Lambda, Cloud Functions) — `platforms/serverless.md`
- WebSocket / realtime service — `platforms/ktor-server.md`

## 6. Data & background processing
- Batch job / scheduler — `platforms/data-batch.md`
- Kafka / message-queue consumer — `platforms/data-batch.md`
- ETL / data pipeline — `platforms/data-batch.md`
- Data analysis (Kotlin DataFrame, notebooks) — `platforms/data-batch.md`
- Machine learning (KotlinDL) — `platforms/data-batch.md`

## 7. Library & SDK
- Published library (Maven Central) — `platforms/kotlin-cli-library.md`
- Multiplatform library — `platforms/kotlin-multiplatform.md`
- Gradle plugin — `platforms/gradle-plugin.md`
- Kotlin compiler plugin / KSP processor — `platforms/gradle-plugin.md` (build tooling)
- Android library (AAR) / SDK — `platforms/android.md`

## 8. Tooling & automation
- CLI tool — `platforms/kotlin-cli-library.md`
- Gradle build logic / convention plugins — `platforms/gradle-plugin.md`
- IntelliJ / Android Studio plugin — `platforms/intellij-plugin.md`
- Kotlin script (.kts) automation — `platforms/kotlin-cli-library.md`
- Chat bot (Telegram, Discord, WhatsApp) — `platforms/chat-bot.md`
- Test automation / QA tooling — `platforms/kotlin-cli-library.md`

## 9. Game & graphics
- 2D/3D game (LibGDX, KorGE) — `platforms/game.md`
- Game server — `platforms/ktor-server.md`

## 10. Native & embedded
- Kotlin/Native executable (Linux/macOS/Windows) — `platforms/kotlin-native-iot.md`
- Raspberry Pi / IoT device app — `platforms/kotlin-native-iot.md`
- iOS framework from KMP — `platforms/kotlin-multiplatform.md`
