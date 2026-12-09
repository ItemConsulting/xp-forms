# Design

## Context

`lib/forms/form-picker.ts` holds the pure logic both paths share:
- `toPickerOptions(config)` drops options without a text or a content id, and names the rest. A name is made from the text, with the position in that filtered list added when an earlier option gives the same name (`car-private-3`).
- `resolvePickerChain` finds the chosen option by name and looks up its target with a `LookupPickerContent` passed in.
- `getReachable` walks the options with the same lookup.

Both callers pass a lookup that is `get` from `/lib/xp/content`, which reads in the request's context: the branch being served, and the current user's permissions. It returns `null` for content that does not exist on that branch or cannot be read. In the part this is `lookupPickerContent` in `form-picker-view.ts`. In Guillotine it is the constant `lookupPickerContent`, run in the branch of the Guillotine endpoint being queried. `getReachable` already skips targets the lookup does not find. `toPickerOptions` never looks anything up, so both the part's radio buttons and Guillotine's `data.forms` list every configured option.

## Goals / Non-Goals

**Goals:**
- One rule for "the option's target is there", used by the part and by Guillotine.
- Option values that do not depend on which other options are visible.

**Non-Goals:**
- Hiding an option whose target is a form picker with no visible options of its own, or one whose form has no fields. The option is still shown, and choosing it shows an empty question or form, as today.
- Warning editors in Content Studio about options that point to unpublished content. XP's own publishing dialog already lists the outgoing dependencies.
- Changing what a form picker with no visible options shows: an empty radio group with its legend (no legend for a form picker without a label once `require-form-picker-label` is applied), as for a form picker whose options all lack a text today.

## Decisions

### Name first, then filter

`toPickerOptions` keeps naming exactly as today: from the options that have a text and a content id. A new pure function, `toAvailableOptions(options, lookup)`, then keeps only the options whose target the lookup returns as a form or a form picker. `resolvePickerChain` uses `toAvailableOptions(toPickerOptions(config), lookup)` for both the radio buttons and finding the chosen option. Guillotine's `data.forms` resolver does the same.

Naming first means a value only depends on the configured options that have a text and a target, not on which targets exist. Draft and master can have different options visible, and an option can come and go as its target is published or unpublished, but a link copied in preview (`?_form=car-private-3`) means the same option on the live site, once that option's target is published there. The value of an option after a hidden one keeps its position-based suffix, so the suffix may skip a number visitors can see. That is harmless, since values are not shown.

- *Alternative: filter first, then name.* Rejected: hiding "Car (private)" would turn `car-private-3` into `car-private-2`, breaking shared links and making draft and master disagree about the same option.

Since a missing option is no longer among the options, a link with its value falls into the existing "Unknown value" behaviour: nothing checked, nothing shown below. Today the radio button is checked and nothing is shown below it.

### The lookup decides, not `exists`

The filter uses the same `LookupPickerContent` the callers already pass, and accepts a target only when it is a `form` or `form-picker`. That is the same test `resolvePickerChain` and `getReachable` already apply to a chosen target, so an option is shown exactly when choosing it would show something (below the nesting limit, where a choice is not followed, as today). `exists` from `/lib/xp/content` would be cheaper per call, but it says nothing about the type, and a second rule beside the lookup could drift from it.

- *Alternative: one query for all targets of a form picker (`query` with an `ids` filter).* Rejected for now: a form picker has a handful of options, `get` by id is a cached node read, and one shape for every lookup keeps the pure functions testable with a plain map in the tests.

### Lookups per request

The part now looks up every option of each form picker it shows, not only the chosen one. With nested pickers that is one `get` per option per level shown. `resolvePickerChain` looks the chosen option up again when following it; the lookup is not memoized, since the extra read is one per level and memoizing would mean state in the pure functions. Guillotine's `data.forms` and `reachable*` resolvers each run their own lookups, as `getReachable` does today.

## Risks / Trade-offs

- **An editor forgets to publish a form, and its option silently disappears on the live site.** → That is the point of the change: today the option leads nowhere. Preview shows the option, so the editor sees it before publishing, and XP's publish dialog offers the form as a dependency of the form picker.
- **A frontend that cached an option list may still have an option whose target is now gone.** → It already has to handle a `contentId` it cannot fetch; the values of the other options stay the same, so nothing else changes for it.
- **More content reads per form picker render.** → Bounded by the number of options shown (at most 10 levels); each is a read by id.
