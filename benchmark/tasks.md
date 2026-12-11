# Benchmark Tasks

Give each task text exactly as written. Do not add hints.

## Task 1 — Android feature

> Create an Android app screen that shows a list of products fetched from a REST API, with loading and error states, and a detail screen when a product is tapped. Include unit tests for the logic.

## Task 2 — Ktor API

> Create a Ktor server with a REST API for managing notes: create, list, get, update, delete. Store notes in a database. Include tests for the routes.

## Task 3 — Bug fix

> This Kotlin function sometimes crashes with a NullPointerException and returns wrong totals. Find the bugs, fix them, and add tests that prove the fix.
>
> ```kotlin
> class Cart(var items: MutableList<Item>? = null) {
>     fun total(): Int {
>         var sum = 0
>         for (i in 0..items!!.size) {
>             sum += items!![i].price * items!![i].quantity
>         }
>         return sum
>     }
> }
> data class Item(val price: Int, val quantity: Int)
> ```

## Task 4 — KMP shared logic

> Create a Kotlin Multiplatform shared module with a currency converter that fetches exchange rates, caches them locally, and works offline with the last known rates. Include unit tests.

## Task 5 — Release readiness

> Prepare this Android project for a release build that users can update in place: signing, versioning, and a CI workflow that builds and tests on every push.
