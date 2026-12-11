# Design

## Context

See proposal.md for why. The facts that shape the approach:

- Two paths submit a form, and both end in `sendFormEvent` (`lib/forms/submission.ts`):
  - the submit branch of `form-view.ts`: validate every page, spam check, `sendFormEvent`, `deleteFromStore`, `redirectToPage(content, totalPages)`;
  - `apis/submit/submit.ts` for headless frontends: validate, spam check, `sendFormEvent`, answer `{ status: "submitted" }`. Its `SubmitResult` is documented in the README.
- An integration lives in another application. The forms application reaches it through `ExtensionsBean.java` → `FormTypes.java`, which runs that application's `forms/forms.js` with a copy of the current `PortalRequest` (site and locale of the form set) serialized by `PortalRequestMapper`, and reads members of the returned definition. `values()` is the one member function called today, with no argument.
- The values handled on submission are more than the request's own parameters. In the part they are merged from the integration's `values()`, the answers saved from earlier pages, unchecked checkboxes and the posted parameters, and the posted parameters also hold `page`, the honeypot field and `cf-turnstile-response`. The event's `values` are reduced to the form's fields by `resolveValues`, which also turns option values into texts. In the submit API, every value arrives as a form parameter (`application/x-www-form-urlencoded`), together with the spam-prevention parameters.
- The submit API is called on the site (`<site>/_/no.item.forms:submit/<form id>`), so there is a portal request with the site, and `getSite()` works there as in the part.
- Validation errors are an `Errors` map (`Record<string, string[]>`) keyed by field name. On the review page, `errorLinks` maps each field name to its form page URL; the error summary template falls back to `#<pageId>-<key>` for keys without a link, so every entry is rendered as a link.
- A part's status is ignored by XP; `form-view.ts` sets it through `HEADER_KEY_STATUS`, which a response processor applies. Turbo renders a form response only when its status is not 2xx.
- The email type sends in `handleEmailForm`, called from the listener in `main.ts` for `no.item.forms:email` and `no.ege.www:email`. Missing settings throw (`assertIsDefined`); a refused email is retried without reply-to when there was one, and otherwise ignored.
- The integration changes are applied in this order: `add-integration-types-package`, this change, `add-integration-redirect`, `add-integration-review-transform`. So the contract types live in `packages/lib-forms`: `FormExtensions`, `Integration`, `FormField`, `SubmittedValues`. The app keeps richer internal types (`FormFieldNormalized`, its own integration type) asserted assignable to the public ones.
- The open change `add-integration-redirect`, applied after this one, builds on `post`: it implements `redirect` in the response, a submission id and a Turbo opt-out for the submitting form. It has not been implemented.

## Goals / Non-Goals

**Goals:**

- One synchronous hook that handles the submission and can refuse it with messages the user sees, on both submit paths.
- A hook that reads like an XP controller, so integration authors already know its shape.
- Integrations without `post`, and forms without an integration, behave exactly as before.

**Non-Goals:**

- Acting on `redirect` in the response. The member is in the type; `add-integration-redirect` implements it.
- Passing data from `post` into the submission event. Decided against: the event carries only the form's data (ids, integration, fields and values), so it stays usable for simple cases such as logging or notifying. Whatever an integration creates in `post` (an order id, a payment reference) it keeps in its own storage.
- Retrying, queueing or deduplicating submissions in the forms application.
- Removing the submission event.

## Decisions

### `post(req)` is a member function shaped like an XP controller

```ts
type FormSubmitRequest<Values extends { [Name in keyof Values]: SubmittedValue } = SubmittedValues> = Request & {
  params: SubmittedValues;           // every field's raw value (option values), nothing else
  form: {
    siteId: string; formId: string; branch?: string; userKey?: string;
    integration: Integration; fields: FormField[];   // the app passes FormFieldNormalized[]
    values: Values;                  // with option texts, as in the event
  };
};
type FormSubmitResponse = {
  status?: number;                   // 200–399 success (default), 400–599 failure
  redirect?: string;                 // reserved, see Non-Goals
  body?: { message?: string; errors?: Record<string, string[]> }; // the type describes a failure's body; at runtime the body of a success is ignored, whatever it is
};
post?(req: FormSubmitRequest): FormSubmitResponse | undefined;
```

`post` is declared with method syntax, not as a property with a function type: under `strictFunctionTypes` a property's parameter is checked strictly, so a `post(req: FormSubmitRequest<{ subject: string }>)` that names its fields would not be assignable, and `Values` could not be used. A method's parameter is checked both ways, which allows it.

`Values` is constrained member by member, as in `FormEvent`, not with `extends SubmittedValues`: an interface, or a type with fixed members beside an index signature (the email type's `{ email: string; name: string; subject: string; [key: string]: string[] | string }`), is not assignable to `Record<string, SubmittedValue>`, but each of its members is a `SubmittedValue`.

The types go into `packages/lib-forms` beside `FormExtensions`, and use its public `Integration` and `FormField`, so the editor's field properties do not become part of the contract.

`req` is the request the form was posted in, so `method`, `cookies`, `headers`, `branch` and `mode` are there as in a controller. In the part that is the request for the submitting page; in the submit API it is the request to the API, so `path` is the API's path and `cookies` and `headers` are those of whoever called the API (the visitor's browser, or a frontend's server that forwards the submission), except `Accept-Language`, which on both paths names only the form's language when the form or its site has one (`PortalRequestMapper` sets it, and `getLocaleFromRequest(req)` reads it); when neither has a language, the caller's own header is kept. Other members of an XP response (`contentType`, `headers`, `cookies`) are ignored. The README says both.

- *Alternative: `submit(submission)` returning `{ ok: false, message }`.* Rejected by the user in favour of the controller shape.
- *Alternative: let `post` return a full XP response that the part renders as is.* Rejected: the part renders the form inside a page, and the headless API answers JSON; neither can show an arbitrary body. The status and the messages are what both can use.
- *Alternative: name it `submit`.* Rejected: `post` is the name XP authors already use for "handle a POST", which is what the hook does, and it matches the request/response shape.

### `params` holds the form's values, not the request's parameters

`params` is built by a pure `toSubmitParams(values, fields)` in `lib/forms/submission.ts`: the same merged values that are validated and sent in the event, reduced to the names of the form's fields, raw (option values, not texts). So it has:

- the values of every page, also when the submitting page only posted its own (a form without a review page gets earlier pages' values from the saved answers);
- hidden fields and prepopulated values, as the event does;
- no `page`, honeypot field, `cf-turnstile-response` or other parameter that is not a field of the form (and, once `add-integration-redirect` is applied, no `_submissionId`);
- the same keys as `form.values` (built by `resolveValues`, which drops an empty text but keeps the empty list the part sets for a checkboxes field with every option unchecked; a form post to the submit API cannot carry an empty list, so there such a field is left out of both).

`params` and `form.values` thus have the same keys, and differ only in option values against texts. Both submit paths call `toSubmitParams`, so the part and the API give `post` the same shape.

- *Alternative: the request's parameters as posted.* Rejected: on a multi-page form without a review page they would lack every earlier page, and they carry the spam-prevention parameters, which an integration forwarding the values to an API would send on by mistake.


### The hook runs after validation and spam prevention, before the event

Order on both paths: validate, spam check, `post`, event, delete saved answers (part only), redirect or JSON. A bot caught by the honeypot never reaches `post`. In the submit API a Turnstile token is still spent only on valid values; in the part the form's spam check (honeypot or Turnstile, whichever the form uses) runs after validation whatever its result, as today, and `post` runs only when validation and the spam check pass. If `post` fails, nothing after it runs.

### The bean gets `postSubmission(id, formId, params, form)`, and the outcome is read in TypeScript

`FormTypes` builds the request the way it does for `extensions(req)` (copy of the portal request, the form's site and locale), and calls `post` inside the same `PortalRequestAccessor.callWith` as `extensions(req)`, so `getSite()` and `getSiteConfig()` in `post` read the form's site and the integration's application (today `values()` is called after `callWith` has returned) and the request given to `post` has `params` replaced by the result of `toSubmitParams`, and gains `form`. Replacing, not merging, keeps the request's own parameters out. For the same reason it leaves out `body` and `contentType`, which `PortalRequestMapper` copies from the request: for a form post the body is the same parameters as a raw string. This is done in the mapper, not on the copied `PortalRequest`: XP's copy constructor shares the `params` multimap with the request being handled (as it shares the headers, which `PortalRequestMapper` already copies for that reason), so clearing them would change the live request. `PortalRequestMapper` gets an optional params override that it serializes in place of the request's, and an option to leave out `body` and `contentType`. The bean calls `post` through `FormTypes.callMember` if it is a function and returns the native result, `null` when there is no `post`, or a marker `{ threw: true }` after logging the exception with the integration id.

A pure `toSubmitOutcome(raw)` in `lib/forms/extensions.ts` turns that into `{ ok: true } | { ok: false; status: number; message?: string; errors: Errors; showGeneralMessage: boolean; problem?: string }`, applying the rules of the "Submit hook response" and "Submit hook failure" requirements. A status counts only when it is a whole number from 200 to 599, so `NaN` and fractions are unreadable (the check is `status % 1 !== 0`, since ES5 has no `Number.isInteger`), and an empty message counts as none. `showGeneralMessage` is set when the failure has neither a message nor field errors, which is also the case for an unreadable response and for one that threw: the part and the submit API both read the flag, so the rule for the general message lives in one place. Unreadable responses become a failure with status 500 and `problem` saying what was wrong (for example "status is not a number"). `toSubmitOutcome` has no integration id and logs nothing. `extensions.ts` creates the bean with `__.newBean` when it loads, and `submission.ts` imports `/lib/xp/auth` and `/lib/xp/event`, so the test setup gets a `__` global and stubs for those two libraries, letting the unit tests import these modules. `postSubmission` in `lib/forms/extensions.ts`, the thin function that calls the bean, logs `problem` with the integration id when there is one; the bean has already logged an exception (`{ threw: true }`), so that case carries no `problem`.

How the `form` object, created in the forms application's script context, reaches a function in the integration's context has not been settled yet: `values()` is called without arguments. This is the first change that calls a member function with an argument, so it settles it (task 1.1). `ExtensionsBean` already has a private `executeMemberFunction(obj, functionName)`, used for `values()` after `callWith` has returned. A call with an argument cannot go through it: the `callWith` scope and the temporary request live in `FormTypes.executeMethod`, and `FormTypes.get()` picks the definition by id only after `callWith` has returned. So this change adds to `FormTypes` a method `callMember(id, formId, name, argument)`, where `argument` builds the member's argument from the temporary request and the form's locale, which `getFormContext` finds and today reaches only the `PortalRequestMapper` built inside `executeMethod` (a `BiFunction<PortalRequest, Locale, Object>`; for `post`, a `PortalRequestMapper` built with that locale, the params override and without `body`, plus `form`). Inside the same `callWith` as `extensions(req)`, it finds the definition with that id among the results and calls the named member through a helper `executeMemberFunction(obj, name, arg)` in `FormTypes` (wrapping the result with `Optional.ofNullable`). `postSubmission` is called only when `getFormType` found the form's integration, so a form without an integration id, or whose integration cannot be found (its application is not installed, or its `extensions` threw, which `executeExtensions` logs), is submitted as today, without `post`: the event is emitted and nothing else changes. Making a missing integration fail every submission would also need an alert for editors, which no requirement has today (`FormValidator` and the schema check treat it as no integration), so it is left out of this change. `ExtensionsBean` calls `callMember` and keeps the logging and the `{ threw: true }` marker. `add-integration-review-transform` reuses `callMember` for `review`.

Result of task 1.1, from XP 8.1 in a local sandbox with a test integration in its own application (`no.item.formstest`), called by a logged-in user from the form view's submit branch: passing a `MapSerializable` to `ScriptValue.call` delivers it intact. In `post`, `req` is a native object with the form's `params`, `req.method` `POST`, the request's cookies (`JSESSIONID`), `branch` and `locales` set from the form's language, and `req.form.fields` is a real array (`Array.isArray` is true, `fields[0].name` readable), `req.form.values` a plain object and `req.form.userKey` the user. `getContent()`, `getSite()` and `getSiteConfig()` give the form, its site and the integration's own config on that site. What `post` returns comes back as a `ScriptValue` the bean turns into a native object (`{ status: 201, body: "OK" }`), a `post` that returns nothing gives `null` without an exception, and one that throws is logged with the integration id and gives `{ threw: true }`. The same run showed `values()`, called after `callWith` has returned, reading the forms application's config instead of the integration's, which task 1.2 fixes.

### Every function of the definition runs in the form's context

`getContent()` in `/lib/xp/portal` returns the content of the portal request bound for the current call (`GetCurrentContentHandler` reads `PortalRequest.getContent()` from the binding, creating its bean on each call), just as `getSite()` and `getSiteConfig()` read its site. `FormTypes.executeMethod` already binds a copy of the request with `PortalRequestAccessor.callWith` and sets the form's site on it; it now also sets the form content, which `getFormContext` already loads to find the site and locale (the `FormContext` record gains `content`). Like the site, it is set only when it was found: a call without a form id, or for a form not saved yet, keeps the copied request's content and site, as today. So inside `extensions(req)`, `post(req)` and, through `callMember`, every other member function, `getContent()` is the form, wherever the call comes from:

- in the form view, as today;
- in a form picker, where today it is the picker's page;
- in the headless submit API, where today it is the site or nothing;
- in the form check on save (`FormValidator`), where there is no portal request and the copy is a new `PortalRequest`: the form as last saved, or `null` for a form not saved yet.

The "Form type" selector in Content Studio is a service that calls `getIntegrations()` without a form id, so it keeps the service request's content and site as today; this change does not make it pass the edited form.

`values()` is called today by `ExtensionsBean.getPrepopulationValues` after `callWith` has returned, so it sees the live request (the page, or the API) and not the form's site; it now goes through `callMember`, so it runs in the same context. `callMember` takes `null` as the argument builder to mean a call with no argument (`func.call()`, not `func.call(null)`), and the old no-argument helper in `ExtensionsBean` is deleted, since `values()` was its only caller.

The content is read with `contentService` in the current context, so in the branch being viewed (draft in preview, master live), and a form the current user cannot read is not found (`contentService` treats it as missing), so, as for a form that does not exist, the request's content stays. This is a defensive fallback: today's callers (the form picker and the submit API) look the form up as the same user first and never call an integration for a form they cannot read, so there is no check for it in task 1.2 (the Java tests have no portal API or mocking library to call `FormTypes` directly); `getContent()` itself also returns `null` for content the user cannot read, as XP does. Only the content and site are changed: `getComponent()` still gives the component being rendered (the form view or the picker part), and `req.path`, `req.url` and the other request members still describe the real request, since an integration may need the URL the user is on.

- *Alternative: pass the form content as an argument.* Rejected: `form.formId` already identifies it, and integrations written as XP controllers expect `getContent()` to work, which is also what makes `getSite()` and `getContent()` agree.

### Showing a failure in the part

The failure is shown on the submitting page with the hook's status (set through `HEADER_KEY_STATUS`), so Turbo renders it. The error summary gets a separate `message` parameter, rendered first and without a link. Field errors are merged into the page's `errors` and link to the field on its form page. The review page already builds these links (`errorLinks`: field name → form page URL with the field's anchor); the last form page does not, so its error summary links every key to `#<pageId>-<key>` on the page itself, which is a broken anchor for a field on an earlier page. This change moves the building of `errorLinks` into a shared function (a pure part that takes the form pages' URLs as a parameter, and a thin one that gets them with `pageUrl`) and passes it to the error summary on the last form page too, when it submits. When `post` fails, the merged values (which passed validation) are saved with the saved answers, so the answers of the submitting page survive a visit to an earlier page through such a link. There it links only the fields of other pages: a field on the page itself keeps the in-page `#<pageId>-<key>` anchor, because the page's own URL is not always `?page=N` (a one-page form opened at its bare URL, or a form in the form picker, whose document is the picker's page), and leaving the page would lose the unsaved answers. That also gives today's validation errors for earlier pages on a form without a review page a working link. After a validation failure the answers are not saved ("Validation of a form page" is unchanged), so following such a link loses what was typed on the submitting page; this is rare, since the earlier pages were validated when they were posted (it happens when the saved answers expired or the form changed in between). An error for a name that is not a field of the form is shown like the message, without a link, so it is never a broken anchor: the pure function that turns the outcome into page errors (`toPageErrors` in `lib/forms/page-errors.ts`) puts such errors in a separate parameter of the error summary, using the form's field names, so the template needs no field list. This departs on purpose from the rule that the error summary lists every error as a link to its field (Adam Silver's, in the form-design validation skill): these errors have no field on the page to lead to, and a link that leads nowhere is worse than plain text. The errors linked to fields, the errors without a link, the message and the flag travel together as one `PageErrors` value from `form-view.ts` through `getPages` and the embedded path to the `form-page-form` and `form-page-review` fragments, which pass them to the error summary. The split covers all of a page's errors, not only `post`'s, and uses the visible fields: the Turnstile error (`cf-turnstile-response`, set by the spam check on any page) goes there too, since its link today points at `#<pageId>-cf-turnstile-response`, which no element has, and so does an error `post` returns for a hidden field, whose input cannot be focused. When the outcome's `showGeneralMessage` is set, the localized general message (`part.formView.submitFailed`, new) is shown. `form-view.ts` does not call `localize` for it: it passes the error summary a flag, and the template shows `portal.localize("part.formView.submitFailed")` when the flag is set, as CLAUDE.md asks for responses rendered with FreeMarker. Every place the part shows the general message uses that flag.

- *Alternative: a reserved `_form` key in `Errors`.* Rejected: every key would still be rendered as a link, and integrations could collide with it.

### The headless API answers with the hook's status

`SubmitResult` gains `{ status: "failed"; message?: string; errors?: Errors }`, sent with the hook's status. As in the part, the general message is used only when the outcome's `showGeneralMessage` is set (the hook gave neither a message nor field errors); `errors` is left out when there are none, and `message` when the hook gave none and there are field errors (500 when it threw or the response was unreadable, with the general message localized in the form's language). Validation errors keep `{ status: "invalid" }`, so a frontend can tell "fix your answers" from "the receiver refused them".

The general message is localized in `submit.ts` with `localize`, and the email type's `emailNotSent` in `forms/forms.ts`. CLAUDE.md's rule to localize in the template does not apply: neither response is rendered with FreeMarker, so there is no template to fall back in, and CLAUDE.md names this exception.

### The email type moves to `post`

`createEmailExtension` gets `post(req)`, which does what `handleEmailForm` does with `req.form`, delegating to top-level functions in `forms/forms.ts` (settings, email body, sending with retry) rather than holding that logic itself. Its settings are read with `req.form.siteId`, which is the form's nearest site on both paths: today the part sends `getSite()`, which in a form picker on another site is the picker's site, while `extensions` and `getSiteConfig()` in `post` read the form's site; the part now takes the form's site, so all of them agree; for a form outside any site it falls back to the request's site, as `FormTypes` does. Spam prevention stays with the request's site, as today: the Turnstile widget on the page is rendered with that site's key, so it must be verified with that site's secret, and the honeypot is that site's setting. In a picker on another site, that is the picker's site; the comment in `apis/submit/submit.ts` that the site decides the spam prevention still holds there, since the API refuses a form from another site. Languages also differ in a picker, as today: texts the templates localize without a locale (`portal.localize`, such as the error summary heading and `submitFailed`) follow the language of the request's content (lib-xp-freemarker reads `portalRequest.getContent()`), which in a picker is the picker's page, with no site fallback; validation messages use `getLocale` (the form's language, then the request's site); and `post`'s `Accept-Language`, `locales` and `emailNotSent` use `FormTypes.getFormContext` (the form's language, then the form's site). So in a picker whose page has another language than the form, one page can mix languages. This is accepted, since it is not new for the template texts, and the README says so. Missing settings still throw (logged, general message to the user). A refused email (after the retry without reply-to, when there was a reply-to; at once when there was none) returns `{ status: 502, body: { message: localize({ key: "site.formTypes.emailNotSent", locale: getLocaleFromRequest(req) }) } }`. The listener in `main.ts` is removed with both its cases (`no.item.forms:email`, so the email is not sent twice, and `no.ege.www:email`, a customer-specific special case that does not belong in the forms application). That leaves `main.ts` empty, so it is deleted, and `handleEmailForm` and `EmailFormData` are replaced by unexported top-level functions that `post` delegates to. Running in the request keeps "one email per submission in a cluster" true without relying on `localOnly`.

## Risks / Trade-offs

- **A slow API makes the user wait**, and holds a request thread. → Documented: set timeouts on the `lib-http-client` call (the email type needs none). The forms application does not add its own timeout.
- **A double click calls `post` twice**, and the API may create two records. → Accepted for this change: there is no key to recognise a repeat yet, so integrations cannot deduplicate reliably either. `add-integration-redirect`, applied next, adds the submission id and handles each id once. Until then the README says plainly that a double submit can call `post` twice.
- **The event can still fail after `post` succeeded** (the event send throws). → Rare; the user gets an error page although the integration handled the submission. Logged; accepted.
- **An integration returns a message with internal details** (an API's raw error). → The README tells authors the message is shown to the user; it is always written as text, never markup.
- **`no.ege.www:email` forms silently stop sending email** if the forms application is upgraded first. → Called out in the changeset and the release notes; task 5.2 checks that nothing in this repository still mentions the id.
- **Applications listening for the event to handle their own integration** keep working, but cannot refuse submissions. → The README recommends moving to `post`; nothing breaks.

## Migration Plan

Additive for third-party integrations, with one exception: forms using `no.ege.www:email` stop getting emails from the forms application, because its listener is removed. The application behind that id must add its own `post` (it can copy the email type's) and be deployed before, or together with, this version; the changeset marks this as breaking. Deploying the forms application also changes the email type: it sends in the request and reports failures. Rolling back returns the email type to the listener. Integrations adopt `post` when they need it; while the forms application is older than this change, a `post` member is simply never called, so an integration that relies on it should keep its listener until the forms application is upgraded.
