import type { Request } from "@enonic-types/core";

/**
 * The `extensions` function an application exports from its _forms/forms.ts_ to register form integrations.
 *
 * It gets the current request, and runs in the context of the current site with the providing application as the
 * current application, so it can read its own site config and localize its texts. It can return different
 * integrations for different sites.
 *
 * TypeScript does not check the object a function returns for members it does not know, so annotate each returned
 * definition with `satisfies FormExtension` to catch a misspelled member:
 *
 * ```ts
 * export const extensions: Extensions = (req) => ({
 *   id: "email",
 *   displayName: "Email",
 * }) satisfies FormExtension;
 * ```
 */
export type Extensions = (req: Request) => FormExtension | FormExtension[];

/** An integration definition, one of the form types an editor can choose for a form. */
export type FormExtension = {
  /**
   * Unique within the application. The forms application identifies the integration by its full id,
   * `<application key>:<id>`, which is stored on the form and included in the submission event.
   */
  id: string;

  /** The name of the integration in the "Form type" selector */
  displayName: string;

  /** Shown with the integration in the "Form type" selector */
  description?: string;

  /**
   * The reference schema: what the integration expects of a form's submitted values. A form using the integration is
   * checked against it when it is saved, so the editor is told about a missing or wrongly configured field.
   */
  jsonSchema?: ReferenceSchema;

  /**
   * Prepopulation: the initial values of the fields of a form using the integration, keyed by field name. Values the
   * user has entered take precedence.
   *
   * It runs when the form is shown by the form-view part, and also when a headless frontend reads the form's
   * `prepopulatedValues` through Guillotine. Then it runs as the user of that Guillotine request, with the form and its
   * site as the current content and site, so `getUser()` gives a visitor only when the frontend queries with the
   * visitor's identity. A frontend gets only the values of the form's fields, as strings (arrays for checkboxes). As
   * the values depend on the user, the frontend must not cache them or share them between visitors.
   *
   * One that throws is logged, and the form is shown or read without prepopulated values.
   */
  values?: () => Record<string, unknown> | undefined;

  /**
   * The submit hook: called when a form using the integration is submitted, after its values have passed validation
   * and spam prevention, and before the submission event. It runs in the form's context: `getContent()`, `getSite()`
   * and `getSiteConfig()` give the form, its site and the application's config there.
   *
   * Return nothing, or a status from 200 to 399, to let the submission succeed. A status from 400 to 599 makes it
   * fail: the user is shown the form again, with `body.message` and `body.errors`, and no event is sent. A function
   * that throws fails the submission with a general message. Return a `redirect` to send the user somewhere other than
   * the success page.
   *
   * Declared as a method, so that a `post` whose request names its fields, typed with
   * `FormSubmitRequest<{ subject: string }>`, is accepted.
   */
  post?(req: FormSubmitRequest): FormSubmitResponse | undefined;

  /**
   * Customizes what the review page and the read-only preview of a form using the integration list. It gets the
   * answers as they would be listed, one row per visible field in form order, and returns the rows to list instead:
   * combine rows (a date entered as day, month and year), drop rows (one of two fields holding the same thing), relabel
   * and reorder them. Neighbouring rows with the same `section` are listed under one heading with that title.
   *
   * Display only: what is posted, validated, saved and sent in the event is unchanged, so `review` must change how the
   * answers are presented, never what they mean. Return `undefined` or `null` to list the answers as they would be
   * without `review`, for example for a form it does not customize. A `review` that throws or returns something that is
   * not a list of rows is logged, and the answers are listed as without it. Rows are text: markup in them is shown as
   * it is. It runs in the form's context, on every render of the review page and the preview, so keep it fast.
   */
  review?(input: ReviewInput): ReviewRow[] | null | undefined;
};

/** What an integration's `review` gets */
export type ReviewInput = {
  /** The answers as the review page would list them: one row per visible field, in form order */
  rows: ReviewRow[];

  /**
   * The values of the form's fields, hidden fields included, keyed by field name: raw, with option values rather than
   * their texts. Parameters that are not fields (the submission id, the honeypot, a Turnstile token) are left out.
   */
  values: SubmittedValues;

  /** The form's language, for formatting */
  locale: string;

  /** The id of the form content */
  formId: string;
};

/** One row of the answers on the review page: a label and the texts listed under it */
export type ReviewRow = {
  /** The heading the row is listed under. The title of the field's page on the rows `review` gets. */
  section: string;

  /** The name of the field. Always set on the rows `review` gets. */
  name?: string;

  /** The label the row is listed with */
  label: string;

  /** The raw values, such as option values. Always set on the rows `review` gets, and not listed. */
  values?: string[];

  /** What is listed under the label, one item per value. An empty list shows the "not provided" text. */
  texts: string[];
};

/**
 * The request `post` gets: the request the form was posted in, as an XP controller gets it, with `params` replaced by
 * the form's values and the submitted form added as `form`.
 *
 * Name the fields the integration expects with `Values`, such as `FormSubmitRequest<{ subject: string }>`.
 */
export type FormSubmitRequest<Values extends { [Name in keyof Values]: SubmittedValue } = SubmittedValues> = Request & {
  /** The raw value of each of the form's fields, from every page: option values, not the texts the user saw */
  params: SubmittedValues;

  /** The submitted form, as in the submission event */
  form: {
    /**
     * The id of the filled-in form: the same when the same form is submitted again (a double click, the back button),
     * and new for a new visit. Pass it to the receiver as an idempotency key, such as Vipps' `Idempotency-Key`. It
     * comes from the browser, so never use it to authorise anything, nor as a reference others see, such as a payment's
     * `reference`. Missing with versions of the forms application that do not send it.
     */
    submissionId?: string;
    siteId: string;
    /** The id of the form content */
    formId: string;
    /** The branch the form was submitted in */
    branch?: string;
    /** The key of the logged-in user who submitted the form, if any */
    userKey?: string;
    /** The integration the form is sent to */
    integration: Integration;
    /** The fields of the form, from every page */
    fields: FormField[];
    /** The submitted values keyed by field name, with the value of each option replaced by the text the user saw */
    values: Values;
  };
};

/**
 * What `post` returns. Every member is optional, and other members are ignored.
 *
 * ```ts
 * return { status: 409, body: { errors: { email: ["The email is already registered"] } } };
 * ```
 */
export type FormSubmitResponse = {
  /** 200–399 lets the submission succeed (the default), 400–599 makes it fail */
  status?: number;

  /**
   * Where the user goes after a successful submission, in place of the form's success page. Missing, `null` or `""`
   * shows the success page.
   *
   * Give an absolute `http` or `https` URL, such as a payment provider's page, or a path that starts with a single `/`,
   * such as `pageUrl({ id: req.form.formId, params: { page: "0" } })`. Neither may have a backslash, whitespace or a
   * control character. Any other value fails the submission with a general message, and the problem is logged.
   * Ignored when the submission fails.
   *
   * The same `redirect` is given to whoever posts the same `submissionId` again within 24 hours, so return no URL that
   * grants more than the user's own next step, and never one taken from the submitted values. On a site that uses
   * Turbo, the page that sends the form makes a full page load. The submit API passes it on as it is, in its
   * `submitted` answer.
   */
  redirect?: string;

  /** The body of a failure. The body of a success is ignored. */
  body?: {
    /** Shown to the user at the top of the error summary, as text */
    message?: string;
    /** Messages keyed by field name, shown at the fields and in the error summary, as text */
    errors?: Record<string, string[]>;
  };
};

/** The integration a form is sent to, as the forms application names it in the submission event. */
export type Integration = {
  /** The full id, `<application key>:<id>` */
  id: string;
  displayName: string;
  description?: string;
};

/**
 * A reference schema: a JSON Schema (draft 2020-12) of type `object` describing the submitted values of a form.
 *
 * Each property key is the name of a form field. When a form using the integration is saved, it is checked for:
 *
 * - a field with the name of each property,
 * - the fields named in `required` being required,
 * - a validation rule of each kind a property names (`minLength`, `maxLength`, `minItems`, `maxItems`, `pattern`) on
 *   its field. Only the kind is checked: the editor sets the value.
 *
 * A property's `type` is not compared with its field's type, so a text input satisfies `type: "array"`. Keywords the
 * check would ignore entirely, such as `format` or `enum`, do not compile.
 */
export type ReferenceSchema = {
  $schema?: "https://json-schema.org/draft/2020-12/schema";
  /** Documents the schema. Not checked. */
  title?: string;
  /** Documents the schema. Not checked. */
  description?: string;
  type: "object";
  /** The fields the form is expected to have, keyed by field name */
  properties: Record<string, ReferenceProperty>;
  /** The names of the fields the form is expected to make required */
  required?: string[];
};

/**
 * A field in a reference schema: a string, or an array of strings for a multiple-choice field.
 *
 * `type` and `items` say what the integration expects, but are not compared with the form's field. Each validation
 * keyword asks for a validation rule of that kind on the field, whatever its value.
 */
export type ReferenceProperty =
  | {
      type: "string";
      /** Documents the field. Not checked. */
      title?: string;
      /** Documents the field. Not checked. */
      description?: string;
      minLength?: number;
      maxLength?: number;
      pattern?: string;
    }
  | {
      type: "array";
      /** Documents the field. Not checked. */
      title?: string;
      /** Documents the field. Not checked. */
      description?: string;
      items: { type: "string" };
      minItems?: number;
      maxItems?: number;
    };

/** A submitted value: a list for a multiple-choice field, otherwise a string */
export type SubmittedValue = string[] | string | undefined;

/** The submitted values of a form, keyed by field name */
export type SubmittedValues = Record<string, SubmittedValue>;

/** The kind of a form field */
export type FormFieldType = "input" | "textarea" | "select" | "checkboxes" | "radiobuttons" | "hidden";

/** A field of the submitted form, as defined by the editor */
export type FormField = {
  type: FormFieldType;
  /** The name the field's value is submitted with */
  name: string;
  /** The field's label. A hidden field has none. */
  description?: string;
  /** The options of a select, checkboxes or radio buttons field: the text the user saw, keyed by value */
  options?: Record<string, string>;
};

/**
 * The data of the submission event an application listens for in its _main.ts_:
 *
 * ```ts
 * import { listener } from "/lib/xp/event";
 *
 * listener<FormEvent>({
 *   type: "custom.form.submit" satisfies FormSubmitEventType,
 *   localOnly: true,
 *   callback: (event) => {
 *     // act only on the application's own integrations, by `event.data.integration?.id`
 *   },
 * });
 * ```
 *
 * Name the fields the integration expects with `Values`, such as `FormEvent<{ email: string; subject: string }>`.
 * `Values` can be a type alias or an interface, with each member a {@link SubmittedValue}.
 */
export type FormEvent<Values extends { [Name in keyof Values]: SubmittedValue } = SubmittedValues> = {
  /**
   * The id of the filled-in form: the same when the same form is submitted again (a double click, the back button),
   * and new for a new visit. A listener may still receive the same id twice, when an integration's `post` ran for over
   * 60 seconds and was called again. It comes from the browser, so never use it to authorise anything. Missing with
   * versions of the forms application that do not send it.
   */
  submissionId?: string;
  siteId: string;
  /** The id of the form content */
  formId: string;
  /** The branch the form was submitted in */
  branch?: string;
  /** The key of the logged-in user who submitted the form, if any */
  userKey?: string;
  /** The integration the form is sent to, if it has one */
  integration?: Integration;
  /** The fields of the form, from every page */
  fields: FormField[];
  /** The submitted values keyed by field name, with the value of each option replaced by the text the user saw */
  values: Values;
};

/** The type of the submission event, as a listener names it */
export type FormSubmitEventType = "custom.form.submit";
