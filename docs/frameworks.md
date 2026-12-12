# Kotlin Frameworks and Libraries Catalog

Every Kotlin framework, its default/official libraries, and the popular
third-party libraries around it. "Default" = ships with or is officially
recommended by the framework/platform owner. Versions live in
`modules/02-latest-docs.md`; this catalog is about what exists and where it
belongs, so the AI offers real options instead of inventing them.

## Mobile

### Android (Google / Jetpack)
- Default: Jetpack Compose + Material 3, Navigation Compose, Lifecycle +
  ViewModel, Room, DataStore, WorkManager, Paging 3, CameraX, Media3,
  Hilt (official DI), kotlinx-coroutines, AppCompat, SplashScreen API
- Popular: Retrofit + OkHttp (networking), Coil / Glide (images), Koin
  (DI alternative), Moshi / kotlinx-serialization, Timber (logging),
  LeakCanary (memory), Lottie (animation), Firebase suite

### Android TV
- Default: Compose for TV (`androidx.tv:tv-material`, tv-foundation),
  Media3 + media session, Leanback (legacy, deprecated)
- Popular: Coil, Koin, Retrofit/Ktor client

### Wear OS
- Default: Wear Compose Material 3, Tiles API, Watch Face Format,
  Health Services, Horologist (Google's helper library)
- Popular: Coil, Koin, DataStore

### Android Automotive / Auto
- Default: Car App Library, Media3
- Popular: —

## Cross-platform

### Kotlin Multiplatform (JetBrains)
- Default: kotlinx-coroutines, kotlinx-serialization, kotlinx-datetime,
  kotlinx-io, Ktor client, Compose Multiplatform (UI)
- Popular: SQLDelight (database), Koin (DI), Kermit / Napier (logging),
  multiplatform-settings, Voyager / Decompose (navigation), Coil 3
  (images), Apollo Kotlin (GraphQL), Realm Kotlin / ObjectBox (database),
  MOKO libraries, Touchlab CrashKiOS

### Compose Multiplatform (JetBrains)
- Default: Compose Material 3, Navigation Compose, Lifecycle/ViewModel
  multiplatform, Compose resources
- Popular: Koin, Coil 3, Voyager, Ktor client, SQLDelight

## Desktop

### Compose Desktop
- Default: Compose Material 3, Compose resources, native packaging
  (jpackage via Gradle plugin)
- Popular: Conveyor (distribution/updates), Jewel (IntelliJ look),
  Koin, SQLDelight, Ktor client

### JavaFX
- Default: JavaFX controls/fxml, CSS styling
- Popular: TornadoFX (Kotlin DSL, legacy), ControlsFX, AtlantaFX (theme)

## Web frontend

### Kotlin/Wasm + Kotlin/JS
- Default: Kotlin stdlib JS/Wasm, kotlinx-html, Compose for Web
- Popular: Kobweb (framework), KVision, Fritz2, kotlin-react wrappers,
  Ktor client, kotlinx-serialization

## Backend / server

### Ktor (JetBrains)
- Default plugins: Routing, ContentNegotiation, Authentication,
  CORS, CallLogging, StatusPages, WebSockets, Sessions, RateLimit
- Popular: Exposed (database), Koin (DI), HikariCP (connection pool),
  kotlinx-serialization, Logback (logging), Flyway (migrations),
  Testcontainers (tests)

### Spring Boot (Kotlin)
- Default: Spring Web/WebFlux starters, Spring Data JPA/Mongo/Redis,
  Spring Security, Jackson + jackson-module-kotlin, Actuator
- Popular: Flyway/Liquibase, Testcontainers, MockK, springdoc-openapi,
  Resilience4j, Micrometer

### Micronaut / Quarkus / Vert.x / http4k
- Micronaut: compile-time DI, Micronaut Data, native image support
- Quarkus: Jakarta EE + MicroProfile, Panache ORM, native image
- Vert.x: event-loop toolkit, vertx-web, coroutines bridge
- http4k: functional HTTP toolkit, no magic, many server backends

### gRPC
- Default: grpc-kotlin, protobuf-kotlin, generated stubs
- Popular: Armeria, grpc-health-check

### Serverless
- Default: AWS Lambda Java runtime, Azure/GCP functions Java runtimes
- Popular: Micronaut/Quarkus native images (cold start), Spring Cloud
  Function, http4k serverless adapters

## Data & background processing

- Database access: Exposed, jOOQ, Hibernate/JPA, Spring Data, SQLDelight,
  Room, Realm Kotlin, ObjectBox, MongoDB Kotlin driver, Lettuce (Redis)
- Messaging: Apache Kafka clients, RabbitMQ client, Spring Kafka,
  Ktor/Vert.x Kafka bridges
- Batch/scheduling: Spring Batch, Quartz, kotlinx-coroutines + cron
- Data analysis: Kotlin DataFrame, Kotlin Notebook, lets-plot
- Machine learning: KotlinDL (TensorFlow/ONNX), Smile, Deep Java Library
- Functional: Arrow (Either, optics, resilience)

## Library, SDK & tooling

### Published library
- Default: Dokka (docs), maven-publish + signing, binary-compatibility-
  validator, explicit API mode
- Popular: Vanniktech Maven Publish plugin, detekt, ktlint

### Gradle plugin / build logic
- Default: Gradle API, Gradle TestKit, convention plugins, version catalogs
- Popular: GradleUp Shadow, Spotless

### Compiler plugin / KSP
- Default: KSP API, Kotlin compiler plugin API (FIR/IR)
- Popular: KSP processors (Room, Moshi codegen, Koin annotations)

### IntelliJ / Android Studio plugin
- Default: IntelliJ Platform SDK, Gradle IntelliJ Platform Plugin, Jewel UI
- Popular: —

### CLI tool
- Default: Kotlin stdlib, kotlinx-coroutines
- Popular: Clikt (argument parsing), Mordant (terminal UI), Kotter,
  Okio (file IO), JLine

### Chat bot
- Telegram: ktgbotapi, java-telegram-bot-api
- Discord: Kord, JDA
- WhatsApp: official Cloud API via Ktor client

## Game & graphics

- LibGDX + KTX (Kotlin extensions) — 2D/3D, cross-platform
- KorGE — pure-Kotlin game engine
- LWJGL — OpenGL/Vulkan bindings
- Popular helpers: Ashley ECS, Box2D

## Native & embedded

- Kotlin/Native: stdlib native, kotlinx-io, Okio, Ktor client native
- Raspberry Pi / IoT: Pi4J, diozero, Ktor server on device
- iOS framework: KMP + SKIE (Swift interop), Touchlab tooling

## Cross-cutting (every framework)

- DI: Koin, Hilt (Android), Kodein, Dagger, manual composition root
- Logging: kotlin-logging + Logback (server), Timber (Android),
  Kermit / Napier (multiplatform), SLF4J facade
- Serialization: kotlinx-serialization, Moshi, Gson, Jackson
- Networking: Ktor client, Retrofit + OkHttp, Apollo Kotlin (GraphQL)
- Images: Coil, Glide, Picasso (legacy)
- Testing: JUnit 5, Kotest, MockK, Turbine (Flow), Robolectric,
  Espresso, Compose UI test, Testcontainers, AssertJ, kotlin.test
- Code quality: detekt, ktlint, Spotless, Konsist (architecture tests)
- Dates: kotlinx-datetime, java.time
- DI-free state: StateFlow, Orbit MVI, MVIKotlin, ReduxKotlin
