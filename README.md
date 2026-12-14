# Forms

> [!TIP]
> A version of the review page – called the "Preview page" – can be displayed by appending `?page=0` to the url.

## Site configuration

### Spam prevention

You can choose between two types of spam prevention. [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) or a simple "honeypot". Spam prevention is mandatory, and "honeypot" is selected by default.

 1. You can configure the `turnstileSiteKey` and `turnstileSecretKey` in the site configuration, or in the *no.item.forms.cfg* file under *XP_HOME/config*.
     ```ini
     # These testing keys will always succeed
     turnstileSiteKey=1x00000000000000000000BB
     turnstileSecretKey=1x0000000000000000000000000000000AA
     ``` 
 2. The `[name]` of the honeypot field in the HTML can be configured under the site configuration. The default value is `"website"`.

> [!TIP]
> See the [Turnstile documentation page](https://developers.cloudflare.com/turnstile/troubleshooting/testing/#test-sitekeys) for more test keys.

### Built in email form type

You can enable and configure the built-in "Email" form type under the site config. If you enable it, the following 
fields must be configured in the site config for the xp-forms app:

| Field                      | Description                                                                                                     |
|----------------------------|-----------------------------------------------------------------------------------------------------------------|
| **Sender email address**   | The "from" address used when sending form submission emails. Must be a whitelisted address on your mail server. |
| **Receiver email address** | The address form submissions are sent to.                                                                       |

> [!IMPORTANT]
> Both fields are required for email submissions to work. If either is missing, the form submission will fail with an error.

### Listening for form submissions

Once a form has been sent, an event is emitted with its values. The event is for observers, such as logging or
notifying someone: it comes only after the form's integration has accepted the submission in its `post` function (see
[Handling the submission](#handling-the-submission)), or right away for a form without an integration, and nothing a
listener does can make the submission fail. To send the answers to an API, and tell the user when it refuses them, use
`post` instead.

Add an event listener to your application's _main.ts_ file. Type the event data with `FormEvent` from
[`@item-enonic-types/lib-forms`](packages/lib-forms/README.md) (`npm install --save-dev @item-enonic-types/lib-forms`),
and name the fields your form type expects with its type parameter.

```typescript
import type { FormEvent } from "@item-enonic-types/lib-forms";
import { listener } from "/lib/xp/event";

type EmailValues = {
  name: string;
  email: string;
  subject: string;
};

listener<FormEvent<EmailValues>>({
  type: "custom.form.submit",
  callback: (event) => {
    // Act only on forms sent to your own form type
    if (event.data.integration?.id !== `${app.name}:email`) {
      return;
    }

    // send email or do something else with `event.data.values`
  },
  localOnly: true,
});
```

### Registering a form type

By registering a JSON-schema that you expect the form to conform to you can help the editor remember which fields are
necessary to include in the form. 

In your application create a file _forms/forms.ts_ that exports the `extensions` function. Type it with `Extensions`
from [`@item-enonic-types/lib-forms`](packages/lib-forms/README.md), and annotate each form type it returns with
`satisfies FormExtension`, so a misspelled member does not compile.

The email form type that comes with this application is written the same way, and is a complete example of a form type
with a `post` function: [_src/main/resources/forms/email/index.ts_](src/main/resources/forms/email/index.ts).

```typescript
import type { Extensions, FormExtension, ReferenceSchema } from "@item-enonic-types/lib-forms";

const EMAIL_FORM_RESULT_SCHEMA: ReferenceSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Contact email",
  type: "object",
  properties: {
    name: {
      type: "string",
      description: "Name",
      minLength: 3,
    },
    email: {
      type: "string",
      description: "Email",
    },
    subject: {
      type: "string",
      description: "Subject",
    },
  },
  required: ["name", "email", "subject"],
};

export const extensions: Extensions = () =>
  ({
    id: "email",
    displayName: "My API-backed form type",
    description: "This is a form where the data will be sent to an API, and it needs a specific shape.",
    jsonSchema: EMAIL_FORM_RESULT_SCHEMA,
    values: () => {
      // You can use the http-client to fetch data from an API here and return it to be used in the form
      return {
        email: "this.is@my.email",
      };
    },
  }) satisfies FormExtension;
```

Every function of a form type (`values`, `post`, and `extensions` itself) runs with the form as the current content:
`getContent()`, `getSite()` and `getSiteConfig()` from `/lib/xp/portal` give the form, the form's site and your
application's config on that site. That holds wherever the form is shown or sent: on its own page, in a form picker
(also one on another site), through the submit and review APIs, when a headless frontend reads the form's
[`prepopulatedValues`](#starting-the-form-with-prepopulated-values) through Guillotine (as the user of that request),
and when the form is checked as it is saved. The "Form type"
selector in Content Studio lists the form types without a form, in the context it is called in. A form outside any site
keeps the site of the request.

#### Handling the submission

Give a form type a `post` function to handle its forms' submissions: to send the answers to an API, and to refuse them
with a message the user sees. It is shaped like the `post` of an XP controller. It is called once a form using the form
type is sent, after its values have passed validation and spam prevention, and before the
[submission event](#listening-for-form-submissions).

```typescript
import type { Extensions, FormExtension, FormSubmitRequest, FormSubmitResponse } from "@item-enonic-types/lib-forms";
import { request } from "/lib/http-client";

type RegistrationValues = {
  name: string;
  email: string;
};

export const extensions: Extensions = () =>
  ({
    id: "registration",
    displayName: "Registration",
    post: (req: FormSubmitRequest<RegistrationValues>): FormSubmitResponse | undefined => {
      const res = request({
        url: "https://api.example.com/registrations",
        method: "POST",
        contentType: "application/json",
        // Send the raw values: the value of each chosen option, not the text the user saw
        body: JSON.stringify(req.params),
        // Without timeouts, a slow API keeps the user waiting
        connectionTimeout: 5000,
        readTimeout: 10000,
      });

      if (res.status === 409) {
        return { status: 409, body: { errors: { email: ["This email address is already registered"] } } };
      }

      if (res.status >= 400) {
        return { status: 503, body: { message: "We could not register you. Try again later." } };
      }

      return undefined;
    },
  }) satisfies FormExtension;
```

`req` is the request the form was sent in, so `method`, `cookies`, `headers`, `branch` and `mode` are there as in a
controller, with two changes:

- **`params` holds the form's values, and nothing else**: the raw value of each of the form's fields, from every page
  (also hidden fields and prepopulated values), with the value of each chosen option. Parameters that are not fields,
  such as the page number and the spam prevention's fields, are left out, and so are `body` and `contentType`.
- **`form` is the submitted form**, as in the submission event: `siteId`, `formId`, `branch`, `userKey`, `integration`,
  `fields` and `values`. `form.values` has the same keys as `params`, with the text the user saw for each chosen option
  in place of its value.

When the form is sent through the [submit API](#sending-the-form), `req` is the request to the API: `path` is the API's
path, and `cookies` and `headers` are those of whoever called it (the visitor's browser, or a frontend's server that
forwards the submission). On both paths `Accept-Language` names the form's language when the form or its site has one,
and is otherwise the caller's own.

What `post` returns decides what happens:

| `post` returns                                                 | The submission                                                                        |
|----------------------------------------------------------------|---------------------------------------------------------------------------------------|
| nothing, or a `status` from 200 to 399 (or no `status`)        | succeeds. The event is emitted, and the user sent to `redirect` or the success page.  |
| a `status` from 400 to 599                                     | fails, with `body.message` and `body.errors` (messages keyed by field name)           |
| a `status` from 400 to 599, without a message or field errors  | fails, with a general message                                                         |
| something it cannot read, or `post` throws                     | fails, with a general message, and the problem is logged with the form type's id      |

When a submission fails, the user sees the form again, with the answers kept, the message at the top of the error
summary and each field error at its field (an error for a name that is not a visible field of the form is listed in the
summary without a link), and no event is emitted. Messages are shown as text: markup in them is not rendered. Other
members of an XP response (`contentType`, `headers`, `cookies`) are ignored, and so is a `redirect` on a failure.

Write texts from `post` in the form's language: `req.locales` and the `Accept-Language` header name it (the form's
language, then its site's), so `localize` from `/lib/xp/i18n` can be given `req.locales[0]`. In a form picker, the heading of the error summary and the general message
follow the language of the picker's page, while validation and Turnstile messages follow the form's language, then the
picker's site's, so the texts on one page can differ in language.

#### Sending the user on

Return a `redirect` from a successful `post` to send the user somewhere other than the form's success page. Leaving it
out, or giving `null` or `""`, shows the success page. Two common uses:

- **Show the saved answers.** Save them in `post`, and send the user to the form's preview of the answers, which your
  `values()` fills from what you saved:

  ```typescript
  import { pageUrl } from "/lib/xp/portal";

  // in post, once the answers are saved
  return { redirect: pageUrl({ id: req.form.formId, params: { page: "0" } }) };
  ```

  The URL is the form content's own page, so the form must be rendered there with the form view, for example through a
  page template. A user who sent the form from a form picker leaves the picker.
- **Take a payment.** Create a payment with the provider, and return the URL of its payment page, such as
  `{ redirect: payment.redirectUrl }`.

A `redirect` must be an absolute `http` or `https` URL, or a path that starts with a single `/`, and neither may have a
backslash, whitespace or a control character. Any other value (a relative URL, `//host`, `javascript:`) fails the
submission with the general message, and the problem is logged with the form type's id. When `post` fails, `redirect` is
ignored. On a site that uses Turbo, the page that sends a form whose form type has a `post` makes a full page load
instead of a Turbo visit, so the browser can follow a redirect to another domain.

#### The submission id

`req.form.submissionId` (and `submissionId` in the [submission event](#listening-for-form-submissions)) is the id of the
filled-in form. It stays the same while the user goes through the pages, and when the same form is sent again, such as by
a double click or the back button after the form was sent. A new visit, after the form was sent or once the saved
answers have expired, gets a new id. Pass it to the receiver as an idempotency key, such as the `Idempotency-Key`
header of Vipps' ePayment API, so a repeat cannot create a second payment or registration. A listener may receive the
same id twice, when a `post` ran for over 60 seconds and was called again.

The id comes from the browser, so it must not authorise anything:

- Do not use it as a reference others see, such as a payment's `reference`. Make your own.
- The outcome of a successful submission, its `redirect` included, is given to whoever posts the same id for 24 hours.
  Never return a URL taken from the submitted values (one built from data `post` created for the submission, such as an
  order id, is fine), and never a `redirect` that grants more than the user's own next step.

When `post` succeeded but sending the event then throws, the user sees an error page. Sending the form again replays the
outcome without calling `post`.

#### Sending the same form twice

The forms application calls `post` once for each submission id, and answers repeats itself:

- **After a success**, a repeat (a double click, the back button and submit again, a retry from another node) gets the
  same outcome for 24 hours: the same `redirect`, or the success page. `post` is not called again, and no event is
  emitted.
- **While `post` runs**, a repeat waits for it, for up to 10 seconds, and then gets its outcome. When `post` takes longer,
  the repeat gets the general failure message, with the answers kept.
- **After a failure**, sending again calls `post` again, with the same `req.form.submissionId`. The forms application
  cannot know whether the receiver got the first attempt, so it leaves that to the integration.

So that a retry cannot create a second registration or payment, `post` should either finish completely or leave nothing
behind, and pass `req.form.submissionId` to the receiver as an idempotency key, so a receiver that already has the
submission returns its existing result. Keep `post` within 30 seconds, with timeouts on the calls it makes: a repeat
after 60 seconds takes `post` to have stopped, and calls it again. The general failure message says only that the form
could not be confirmed as sent; an integration that is idempotent can say in its own `body.message` that sending again
is safe.

Two tabs with the same form in one session share the saved answers, and so the submission id. A tab that is already on
the page that sends the form when the other tab's submission succeeds gets that outcome when it is sent, and its own
answers are not sent.

#### Customizing the review page

The review page and the read-only preview (`?page=0`) list one row per visible field, with its label and answer, under
the title of its page. Give a form type a `review` function to list something else: one row for a date asked as day,
month and year, or only one of two fields that hold the same thing.

`review` gets an object with:

- `rows`: the rows as they would be listed, in form order. Each has `section` (the title of the field's page), `name`,
  `label`, `values` (the raw values, such as an option's value) and `texts` (what is shown, such as the option's text).
  Hidden fields have no row.
- `values`: the raw values of the form's fields, hidden fields included, keyed by field name, as `post` gets them in
  `req.params`. A field left empty is not in it, and a checkboxes field with nothing checked is an empty list.
  Parameters that are not fields, such as the submission id, the honeypot field and a Turnstile token, are left out.
- `locale`: the form's language, for formatting.
- `formId`: the id of the form content.

It returns the rows to list instead. A row needs `section`, `label` and `texts`; `name` and `values` can be left out.
Neighbouring rows with the same `section` are listed under one heading with that title, so give rows a new `section` to
add a heading, change it to move a row under another heading (placed next to its rows), and drop every row of a page to
remove its heading. Rows with the section `""` are listed without a heading. A row with no `texts` shows "not provided".

```typescript
import type { Extensions, FormExtension, ReviewInput, ReviewRow } from "@item-enonic-types/lib-forms";

// XP's script engine has no Intl, and toLocaleDateString ignores the locale, so the month names are written out
const MONTHS: Record<string, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  no: ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"],
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function toDateText(input: ReviewInput): string[] {
  const months = MONTHS[input.locale.split("-")[0]] ?? MONTHS.en;
  const month = months[parseInt(first(input.values.month), 10) - 1];
  const day = first(input.values.day);
  const year = first(input.values.year);

  return day && month && year ? [`${parseInt(day, 10)} ${month} ${year}`] : [];
}

// Day, month and year are listed as one row, where the day was
function combineDate(rows: ReviewRow[], input: ReviewInput): ReviewRow[] {
  return rows
    .filter((row) => row.name !== "month" && row.name !== "year")
    .map((row) => (row.name === "day" ? { section: row.section, label: "Date of birth", texts: toDateText(input) } : row));
}

// The email the user typed wins over the prefilled one
function dropPrefilledEmail(rows: ReviewRow[], input: ReviewInput): ReviewRow[] {
  return first(input.values.email) ? rows.filter((row) => row.name !== "prefilledEmail") : rows;
}

export const extensions: Extensions = () =>
  ({
    id: "application",
    displayName: "Application",
    review: (input) => dropPrefilledEmail(combineDate(input.rows, input), input),
  }) satisfies FormExtension;
```

To customize only some forms, return `undefined` (or `null`) for the others, for example by `input.formId`: their review
page lists the answers as without `review`.

- **It is display only.** What is posted from the review page, validated, saved and sent in the event is unchanged:
  `day`, `month` and `year` are still sent, and so is a row's field that `review` dropped. So change how the answers are
  presented, never what they mean.
- **Rows are text.** Markup in a label, a text or a section is shown as it is, and a line break in a text starts a new
  line.
- **A failure falls back to the default listing.** When `review` throws, or returns something that is not a list of
  rows, the error is logged with the form type's id, and the answers are listed as without it, so the user can still
  send the form.
- **Keep it fast.** It runs, in the form's context, every time the review page or the preview is shown, so a slow
  `review` (one that fetches labels from an API, for example) delays them.
- **Headless frontends get the same rows.** The [`review` API](#building-the-review-page) answers with the listing
  that `review` shapes, so a frontend that renders the form itself shows the same review page.

## Headless frontends

A frontend that renders the form itself, such as Next.js through Guillotine, reads the form from
`data` on `no_item_forms_Form`, validates each page against its `validationSchema`, gets the listing
of its review page from the `review` API, and posts the values to the `submit` API once the visitor
sends the form.

`data` is the type Guillotine generates from the content type, with a few changes:

- **Each form fragment is an interface**, which the field types that use it implement:
  `no_item_forms_FieldPropsCommon` (label, name, help text and value), `no_item_forms_FieldPropsInput`,
  `no_item_forms_FieldPropsSelect`, `no_item_forms_FieldPropsCheckbox` and `no_item_forms_Options`.
  Where Guillotine would make a numbered copy of a fragment's types for each use, the fields share one
  type, such as `no_item_forms_FieldPropsInputProperties`.
- **`name` is never empty.** A field without a name gets one made from its label, the one its value is
  sent and validated under.
- **Texts left empty are filled in** with the defaults, in the form's language: the submit button of
  each page, and the title and submit button of the review page.
- **Options missing a text or value are left out.**
- **Each page has a `validationSchema`**, and the form itself has `submitUrl`, `reviewUrl`,
  `spamPrevention` and `prepopulatedValues`.

```graphql
query ($path: ID!) {
  guillotine {
    get(key: $path) {
      ... on no_item_forms_Form {
        _id
        submitUrl
        reviewUrl
        spamPrevention { type turnstileSiteKey honeypotFieldName }
        data {
          pages {
            title
            text { processedHtml }
            submitButtonText
            validationSchema
            fields {
              _selected
              input { ...FieldPropsCommon ...FieldPropsInput }
              textarea { ...FieldPropsCommon ...FieldPropsInput rows cols }
              select { ...FieldPropsCommon ...Options }
              radiobuttons { ...FieldPropsCommon ...Options }
              checkboxes { label name helpText { processedHtml } value ...Options }
              hidden { name value }
            }
          }
          reviewPage {
            _selected
            showReviewPage { title submitButtonText }
          }
          successPageSections { text { processedHtml } }
        }
      }
    }
  }
}

fragment FieldPropsCommon on no_item_forms_FieldPropsCommon {
  label
  name
  helpText { processedHtml }
  value
}

fragment FieldPropsInput on no_item_forms_FieldPropsInput {
  properties {
    placeholder { placeholder }
    inputMode { inputmode }
    autocomplete { autocomplete }
  }
}

fragment Options on no_item_forms_Options {
  options { text value }
}
```

A field is required when `validationRequired` is among the `_selected` of its `properties`. The
validation rules themselves are easier to read from `validationSchema`.

### Starting the form with prepopulated values

`prepopulatedValues` holds what the form's integration fills in (see
[Registering a form type](#registering-a-form-type)): an object keyed by field name, for the fields of
the form only, hidden fields included. The values have the shapes `validationSchema` describes, as
normalized values do: a string, or an array of strings for checkboxes. Use them as the starting values
of your form state. It is `{}` when there is nothing to fill in, and also when the integration's
`values()` fails, which is logged on the server.

- **Query it with the visitor's identity.** `values()` runs as the user of the Guillotine request, so
  a value that depends on the visitor (the email form type fills in the logged-in user's name and
  email) is only there when your server sends the visitor's identity with the query.
- **Never cache it or share it between visitors.** Ask for it in a query of its own, apart from the
  form's structure, which can be cached:

  ```typescript
  const response = await fetch(guillotineUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...visitorAuthHeaders },
    body: JSON.stringify({
      query: `query ($path: ID!) {
        guillotine { get(key: $path) { ... on no_item_forms_Form { prepopulatedValues } } }
      }`,
      variables: { path: formPath },
    }),
    cache: "no-store",
  });
  ```
- **Ask for it on the form the visitor chose,** not on every form in a picker's `reachableForms`:
  each one runs the integration's `values()`.

### Validating a page

`validationSchema` is a [JSON Schema](https://json-schema.org/draft/2020-12) (draft 2020-12) of the
values on the page, made from the rules the editor set on its fields. It is the same schema the
`submit` API and the `form-view` part validate against.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "minLength": 2,
      "errorMessages": { "required": "Enter your name", "minLength": "Enter an answer with at least 2 characters" }
    },
    "interests": {
      "type": "array",
      "items": { "type": "string", "enum": ["a", "b", "c"] },
      "maxItems": 2,
      "errorMessages": { "maxItems": "Select at most 2 items", "enum": "Choose one of the options" }
    }
  },
  "required": ["name"]
}
```

1. **Normalize the values first.** A field that holds one value is a string: the first non-empty value
   sent. Checkboxes are an array of the non-empty values. A field without a value is left out, which
   is what makes `required` mean "not empty", and keeps the other rules off an optional field left empty.
2. **Take the messages from `errorMessages`** on the field, keyed by the keyword of the rule that
   failed. The message for `required` is there too, although the keyword is on the object. The
   messages are in the form's language, with the editor's own where they wrote one.
3. **Run patterns without the "u" flag**, the way XP's script engine does. With
   [Ajv](https://ajv.js.org):

   ```typescript
   import Ajv2020 from "ajv/dist/2020";

   const ajv = new Ajv2020({ allErrors: true, unicodeRegExp: false });
   ajv.addKeyword("errorMessages");
   ```

A pattern that is not a regular expression is left out of the schema. Content Studio points it out to
the editor when the form is saved, along with other flags after a pattern, which are not checked,
fields that share a name, and fields the form type expects but the form lacks. A form with any of
these cannot be published.

### Building the review page

When the visitor reaches the review step, post the values of **every page** to `reviewUrl`, as form
parameters, the same way as you post them to `submitUrl`. The answer is the listing the form's review
page would show for them, with the form type's [`review`](#customizing-the-review-page) applied: a day,
month and year it combines into one date are one row here too.

```typescript
const response = await fetch(form.reviewUrl, {
  method: "POST",
  body: new URLSearchParams(answers), // the values of every page, as for submitUrl
  cache: "no-store",
});
const { sections } = await response.json();
```

```json
{
  "sections": [
    {
      "title": "About you",
      "rows": [
        { "name": "day", "label": "Date of birth", "texts": ["12 March 1990"] },
        { "name": "email", "label": "Email", "texts": ["ann@example.com"] },
        { "name": "phone", "label": "Phone", "texts": [] }
      ]
    }
  ]
}
```

- **List the sections in order**, each under a heading with its `title`, and its rows as a label
  with the `texts` under it, one per value. A section whose `title` is `""` has no heading. Each
  form page has its own section, also when two pages share a title.
- **The texts are plain text.** Escape them, and start a new line at each line break.
- **An empty answer has no texts.** Show your own "not provided" text for it. The answer has no
  interface texts at all: the review page's title and button text are in `reviewPage`.
- **`name` links a row back to its field**, for a "change" link to the page with it. A row that
  `review` made up may have none.
- **It sends nothing.** The answers are not validated, checked for spam, saved or sent, and the
  submission id and the Turnstile token are ignored, so a token is still unused for `submitUrl`.
- **Ask for it once per review step**, not on every change: it runs the form type's `review`, which
  gets the request to the API, as `post` does through the submit API.

The API answers `404` for an id that is not a form on the site it is called on.

### Sending the form

Post the values of **every page** to `submitUrl` as form parameters
(`application/x-www-form-urlencoded`). The URL ends in the form's `_id`, so the values are all that
is sent. The API validates them against the schema of every page, calls the `post` of the form's
integration (see [Handling the submission](#handling-the-submission)), and when it accepts them sends the
same `form.submit` event as the `form-view` part.

| Response                                                         | Meaning                                                                                   |
|------------------------------------------------------------------|-------------------------------------------------------------------------------------------|
| `200 {"status": "submitted", "redirect": "..."}`                 | The form has been sent. `redirect` is there when the integration gave one.                |
| `400 {"status": "invalid", "errors": {...}}`                     | Validation messages, keyed by field name. Let the visitor fix the answers.                |
| `4xx/5xx {"status": "failed", "message": "...", "errors": {...}}` | The integration refused the answers, or could not take them. No event has been sent.       |

`redirect` is passed on exactly as the integration's `post` returned it (see
[Sending the user on](#sending-the-user-on)). A path is relative to the site as XP serves it, so the frontend resolves
it, or maps it to its own route. An integration that serves headless frontends can return an absolute URL instead.

Send the [submission id](#the-submission-id) along as `_submissionId`: a UUID the frontend makes when the visitor starts
the form, and keeps until it has been sent. A repeat with the same id is then recognised. Without one, or with one that is
not a UUID, the API makes a new id for each post.

A `failed` answer has the status the integration's `post` gave (500 when it threw or gave a response that
cannot be read). Show `message` to the visitor, and each of `errors` (keyed by field name) at its field.
Either can be left out: `errors` when there are none, and `message` when the integration gave only field
errors. When it gave neither, `message` is a general one in the form's language. Show both as text.

The spam prevention chosen in the site configuration applies to the `submit` API too. `spamPrevention`
on the form tells the frontend which one, with what it needs to render it:

- **Turnstile**: render the [Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)
  with `turnstileSiteKey`, and send its token along as `cf-turnstile-response`. A missing or
  failed token gives `400 {"status": "invalid"}` with the message under `cf-turnstile-response`, and
  the frontend needs a new token from the widget before it tries again.
- **Honeypot**: render a field named `honeypotFieldName`, hidden from people, and send it along
  empty. A value in it is taken as a bot. The API answers `200 {"status": "submitted"}`, but the form is not sent.
