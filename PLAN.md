# Plan

> **In short:** Theme Manager's planned and proposed work, and its status. Reasoning stays in the documents each item belongs to.

| Item | Status | What |
| --- | --- | --- |
| Trivial composition | Open | Meet ADR-0012 (see [Resources](RESOURCES.md)): a bundled PostgreSQL store, caller and access defaults, and `examples/minimal-host`, so a host no longer writes its own store and policy ([host contract](CONTRACT.md)) |
| Selection lost on server render | Open (defect) | Meet the required selection restoration in the [host contract](CONTRACT.md#selection-restoration), described below |
| Host contract faults | Corrected; follow-ups open | Faults found by comparing the host contract with the code, described below |
| Mode controller | Proposed | A layer-owned light, dark and system mode, described below |
| Storage register | Implemented; maintain | Keep the [Storage Register](STORAGE-REGISTER.md) aligned with implementation; record proposed mode storage only when implemented |

## Selection lost on server render (open defect)

During server rendering the selected theme is loaded with an internal request that carries none of the visitor's cookies or headers. A theme that only a signed-in person may read is refused, and the fallback clears the `active-theme-id` cookie, so the person loses their selection on a full page load.

The cause is in `app/middleware/theme-runtime.global.ts` and `app/plugins/theme-runtime.client.ts`, which load through `useThemeManagement().loadTheme`, and `useThemeRuntime().failToDefault`, which clears the cookie wherever it runs. Found by reading the code; not yet reproduced. A fix needs a test that fails first, with a policy that refuses visitors.

## Host contract faults

The [host contract](CONTRACT.md) has been corrected for these:

| Fault | Correction |
| --- | --- |
| Advised a policy to refuse archived themes, though `lifecycle` is not passed to it | The policy looks the theme up by `resourceId` |
| Listed *Delete* on the library page | Delete is in the editor |
| Implied a refused `PUT` or `DELETE` answers `404` | They answer `403` |
| Omitted `testMode`, several `/contracts` exports and composable members | Listed |
| Did not say that utilities are `!important`, or that no reduced-motion or forced-colours rules ship | Stated |
| Did not say that test mode keeps the ownership and system-theme rules | Stated |

Two limits of the code behind them stay open for a decision: access requests omit `lifecycle`, and the stylesheet leaves reduced motion and forced colours to each screen.

## Mode controller (proposed)

Today the host sets `html.dark` and handles first paint ([Presentation](docs/presentation.md#light-and-dark)). The proposal would move that into the layer:

| Piece | Where | Would do |
| --- | --- | --- |
| Mode cookie | Layer runtime, beside `active-theme-id` | Store `light`, `dark` or `system` (default `system`) |
| Server render | Layer server plugin | Render `<html class="dark">` for `dark`, no class for `light` |
| Head script | Layer `app.head` | Read `prefers-color-scheme` and update the class before first paint |

With JavaScript disabled, `system` would fall back to light; covering that would mean repeating the dark mappings under `prefers-color-scheme`.
