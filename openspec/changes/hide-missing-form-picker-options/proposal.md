# Proposal

## Why

A form picker's option points to a form or another form picker, but that content can be missing on the branch being served: not published yet, unpublished, archived or deleted. Today the option is still shown. On the site, choosing it checks the radio button and shows nothing below it. In Guillotine, the option is listed with a `contentId` that a frontend cannot fetch. Visitors are offered a choice that leads nowhere.

## What Changes

- The `form-picker-view` part shows only options whose target exists on the current branch, and is a form or a form picker the visitor can read. On the live site (master) an unpublished or deleted target hides the option. In preview and Content Studio (draft) an unpublished target is shown, as it exists there.
- The value of each remaining option stays the same as today, worked out as today from the options that have a text and a target, before missing ones are left out, so a shared link (`?_form=car-private-3`) keeps working when an option before it is hidden or comes back.
- A URL whose value belongs to a hidden option is handled like any unknown value: nothing is checked at that level and nothing is shown below it.
- Guillotine's form picker `forms` field lists only options whose target exists on the queried branch, with the same values as the site. `reachableFormPickers` and `reachableForms` already leave out missing content; that is now specified.

## Capabilities

### New Capabilities

- `form-picker-guillotine`: how a form picker is exposed through Guillotine (its options and the form pickers and forms reachable from it), for headless frontends.

### Modified Capabilities

- `form-picker-view`: "Options as radio buttons" hides options whose target is missing on the branch; "Choices are kept in the URL" holds only for options that are shown; "Each option can be chosen" states that values are worked out before missing options are left out, so they don't change when an option is hidden.

## Impact

- `lib/forms/form-picker.ts`: `toPickerOptions` keeps naming options as today, and a new step leaves out options whose target the lookup cannot find. `resolvePickerChain` uses it.
- `cms/parts/form-picker-view/form-picker-view.ts`: no change beyond passing its existing lookup.
- `guillotine/guillotine.ts`: the `forms` resolver of the form picker data uses the same step with its existing lookup.
- `src/test/form-picker.test.mts`: tests for hidden options and stable values.
- One content lookup per option of each form picker shown, in the branch of the request. Form pickers have few options, and the chosen option was looked up already.
- No change to the `form-picker` content type, the stored data or the query parameter names.
- Not related to the open `add-integration-*` changes; it touches requirements none of them modify.
