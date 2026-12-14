# Design

## Context

- The `form-view` part merges `getPrepopulationValues(integrationId, formId)` (in `lib/forms/extensions.ts`) into
  the answers before anything else. It calls the integration through `ExtensionsBean`, which runs it with a copy of
  the current request that has the form as its content and the form's nearest site as its site
  (`FormTypes.withFormRequest`). With no current request it uses an empty one. This already works outside any site,
  which is where Guillotine is served: `extensions(req)`, `getFormType` and the `submitUrl` and `spamPrevention`
  resolvers depend on it today.
- `src/main/resources/guillotine/guillotine.ts` adds `submitUrl` and `spamPrevention` to `no_item_forms_Form` through
  a creation callback, and resolves them from `env.source`, the form content.
- The shape a frontend validates against is set by `normalizeValues` in `lib/forms/validation.ts`: a string for a
  field that holds one value, an array of strings for checkboxes, empty values left out. The field types come from
  `normalizeFields` in `lib/forms/json-schema.ts`.
- See proposal.md for why.

## Goals / Non-Goals

**Goals:**

- One field a frontend can add to the form query it already makes, with values it can put straight into its own
  state and validate with the page's `validationSchema`.
- No cost for queries that leave the field out: `values()` runs only when the field is asked for.

**Non-Goals:**

- Changing how the `form-view` part uses the values. It keeps passing them on as `values()` returns them. Only a
  `values()` that throws changes there: it no longer fails the page (see below).
- Passing the visitor's identity from a frontend to Guillotine. How a frontend authenticates its Guillotine requests
  (a forwarded session cookie, a token) is up to the frontend and the site's ID provider.
- Saved answers between visits and the submission id. A headless frontend keeps its own state.
- A field with the values for a form picker as a whole. Each form in `reachableForms` has the field, since it is a
  `no_item_forms_Form`.

## Decisions

### A field on the form in Guillotine, not a separate API

`prepopulatedValues` goes on `no_item_forms_Form`, next to `submitUrl` and `spamPrevention`, as asked.

The alternative was a REST API, like the submit API, which the browser calls with the visitor's cookies, so that
`values()` always runs as the visitor. It would avoid the identity and caching risks below. But a frontend that
already queries the form through Guillotine would need a second, different kind of call to get the form ready to
show, and Guillotine requests can carry the visitor's identity when the frontend sends it. The risks are handled in
the docs.

### Name and type: `prepopulatedValues: Json!`

`prepopulated` matches the README's and the integration contract's word for `values()` ("Prepopulation"), and avoids
`values`, which on a field already means its starting `value` set by the editor. It is a JSON object rather than a
list of typed `{ name, value }` objects, so that it has the same keys and value shapes as the normalized values the
frontend validates against `validationSchema`, and can be used as its initial state without reshaping. Non-null: an
empty object stands for "nothing to fill in", so a frontend never has to check for null.

### Only the form's fields, in the schema's shape

A pure function, `toPrepopulatedValues(fields, values)` in a new `lib/forms/prepopulation.ts`, takes the form's
normalized fields and what `values()` returned:

- It keeps only names of fields on the form, so an integration that returns more (such as a whole saved record) does
  not hand values to a frontend that the form never shows. The `form-view` part has the same effect in practice, since
  it only renders and posts the form's fields.
- It turns each value into the shape `normalizeValues` gives: an array for checkboxes, the first value for any other
  field. A number or boolean becomes its text, as it would when the `form-view` part writes it into an input. Null,
  undefined, empty strings, objects and arrays inside arrays are left out, and a field left with no value is missing.
- Hidden fields are included: the `form-view` part posts a prepopulated value for a hidden field in place of the
  field's own `value`.

The function has no XP calls, so it is unit tested with `node --test` like `normalizeValues`. The resolver does the
lookups (`getPrepopulationValues`, `normalizeFields`) and calls it.

Alternative: return `values()`'s object unchanged. Rejected because a frontend would then have to repeat the
normalization, and could get values for names that are not fields.

### A throwing `values()` gives `{}`, and is logged

`ExtensionsBean.getPrepopulationValues` catches an exception from `values()`, logs it with its stack, naming the
form type's id and the form's id, and gives nothing, which becomes `{}`. Since the field is non-null, letting the
error through would make GraphQL null its parent too, and a frontend would lose the whole form. An integration bug
should leave the form usable, as an empty form.

The catch sits in the bean, beside the ones for `post` and `review`, rather than in the resolver. So the `form-view`
part, which calls the same function, also shows the form without prepopulated values instead of failing the page,
and an error in building the schema is not logged as an error of `values()`.

### The values follow the Guillotine request

No new code is needed for the user and branch: `values()` runs in the request and context Guillotine resolves the
field in. That means:

- **User:** `getUser()` in `values()` gives the user of the GraphQL request. A frontend's server that queries without
  the visitor's identity gets no visitor-dependent values.
- **Branch:** `getContent()` in `values()` gives the form on the branch queried.

## Risks / Trade-offs

- [A cached or shared Guillotine answer with one visitor's values shown to another] → The README says the field
  depends on the visitor, and to query it in a request of its own that is not cached and not shared between
  visitors (for example with `cache: "no-store"` in a Next.js `fetch`), apart from the form's structure, which can be
  cached. The TSDoc of `values` says that `values()` can be called by a headless frontend's query, as the requesting
  user.
- [A frontend's server queries anonymously and gets no user values, without noticing] → The README spells out that
  values depending on the visitor need the visitor's identity on the query, and the anonymous scenario in the spec
  makes this explicit.
- [`values()` runs once per form when a frontend asks for `prepopulatedValues` on every form in `reachableForms`] →
  The README advises asking for it only on the form the visitor chose.
- [An integration written for the `form-view` part assumes it runs on the form's page, such as reading
  `getContent()` from the request path] → The form context requirement already covers form pickers and the submit
  API. Guillotine is one more place, and the spec adds a scenario for it.

## Migration Plan

An added field only. Existing queries and the `form-view` part are unchanged, so no migration and no breaking change:
a minor version for `xp-forms`, which the types package follows (it gets the new TSDoc).
