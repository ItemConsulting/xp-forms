/*
  Type tests for the scenarios in openspec/specs/integration-types/spec.md that "compile" or "do not compile".
  Each `@ts-expect-error` marks a line that must not compile: if it compiles, the directive itself fails the check.
  Nothing here is run or published.
*/
import type { Request } from "@enonic-types/core";
import { listener } from "@enonic-types/lib-event";
import type { Extensions, FormEvent, FormExtension, FormSubmitRequest, ReferenceSchema, ReviewRow } from "./index";

/* Typing the integration definition */

// Valid definition compiles
export const valid: Extensions = () => ({ id: "email", displayName: "Email", values: () => ({ name: "Ola" }) });

// Missing display name
// @ts-expect-error: `displayName` is required
export const missingDisplayName: FormExtension = { id: "email" };

// @ts-expect-error: `displayName` is required
export const missingDisplayNameReturned: Extensions = () => ({ id: "email" });

// Misspelled member, on a typed constant
export const misspelledConstant: FormExtension = {
  id: "email",
  displayName: "Email",
  // @ts-expect-error: the member is `values`
  value: () => ({ name: "Ola" }),
};

// Misspelled member, with `satisfies`
export const misspelledSatisfies: Extensions = () =>
  ({
    id: "email",
    displayName: "Email",
    // @ts-expect-error: the member is `values`
    value: () => ({ name: "Ola" }),
  }) satisfies FormExtension;

// Several definitions
export const several: Extensions = (_req: Request) => [
  { id: "email", displayName: "Email" },
  { id: "api", displayName: "API" },
];

// Submit hook typed with the package
export const submitHook: Extensions = () => ({
  id: "api",
  displayName: "API",
  post(req) {
    return req.params.email === "taken@example.com" && req.form.formId
      ? { status: 400, body: { errors: { email: ["taken"] } } }
      : undefined;
  },
});

// A hook that names the fields it expects
export const submitHookWithValues: FormExtension = {
  id: "api",
  displayName: "API",
  post(req: FormSubmitRequest<{ subject: string }>) {
    return { status: 503, body: { message: `Could not send ${req.form.values.subject}` } };
  },
};

// Hook response with no known member
export const submitHookNoKnownMember: FormExtension = {
  id: "api",
  displayName: "API",
  // @ts-expect-error: `stauts` is none of the response's members
  post() {
    return { stauts: 400 };
  },
};

// One misspelled member beside a valid one compiles: a function's return value gets no excess-member check
export const submitHookOneMisspelled: FormExtension = {
  id: "api",
  displayName: "API",
  post() {
    return { status: 400, bdoy: {} };
  },
};

/* Typing the reference schema */

// Schema of the email integration
export const emailSchema: ReferenceSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Contact email",
  type: "object",
  properties: {
    name: { type: "string", description: "Name", minLength: 3 },
    email: { type: "string", description: "Email" },
    subject: { type: "string", description: "Subject" },
  },
  required: ["name", "email", "subject"],
};

// Unsupported keyword
export const unsupportedKeyword: ReferenceSchema = {
  type: "object",
  properties: {
    // @ts-expect-error: `format` is not a keyword of the reference schema
    email: { type: "string", format: "email" },
  },
};

// Keyword the reference check ignores
export const errorMessages: ReferenceSchema = {
  type: "object",
  properties: {
    // @ts-expect-error: `errorMessages` is the forms application's own keyword for its pages, not the reference schema's
    name: { type: "string", errorMessages: { required: "Fill in your name" } },
  },
};

export const enumKeyword: ReferenceSchema = {
  type: "object",
  properties: {
    // @ts-expect-error: the reference check ignores `enum`
    fruit: { type: "string", enum: ["pear", "banana"] },
  },
};

// Wrong schema dialect
export const draft07: ReferenceSchema = {
  // @ts-expect-error: only draft 2020-12
  $schema: "http://json-schema.org/draft-07/schema#",
  type: "object",
  properties: {},
};

// A validation keyword of arrays on a string property
export const minItemsOnString: ReferenceSchema = {
  type: "object",
  properties: {
    // @ts-expect-error: `minItems` belongs to array properties
    name: { type: "string", minItems: 1 },
  },
};

/* Typing the submission event */

declare function takesString(value: string): string;

// Submit hook reads the submission id
export const submitHookReadsId: FormExtension = {
  id: "payment",
  displayName: "Payment",
  post(req: FormSubmitRequest) {
    // @ts-expect-error: older versions of the forms application send no submission id
    takesString(req.form.submissionId);

    return req.form.submissionId ? { redirect: `/pay/${takesString(req.form.submissionId)}` } : { status: 500 };
  },
};

// Listener typed with the package
listener<FormEvent>({
  type: "custom.form.submit",
  localOnly: true,
  callback: (event) => {
    const { data } = event;
    const email: string[] | string | undefined = data.values.email;
    const formId: string = data.formId;
    const fieldName: string = data.fields[0].name;

    return [email, formId, fieldName];
  },
});

// Listener reads the submission id
listener<FormEvent>({
  type: "custom.form.submit",
  localOnly: true,
  callback: (event) => {
    // @ts-expect-error: older versions of the forms application send no submission id
    takesString(event.data.submissionId);

    return event.data.submissionId === undefined ? undefined : takesString(event.data.submissionId);
  },
});

// Integration names its fields
listener<FormEvent<{ email: string; subject: string }>>({
  type: "custom.form.submit",
  localOnly: true,
  callback: (event) => {
    const email: string = event.data.values.email;
    // @ts-expect-error: the integration expects no `phone`
    const phone = event.data.values.phone;

    return [email, phone];
  },
});

// Integration names its fields with an interface, which has no index signature
interface ContactValues {
  email: string;
  topics: string[];
  phone?: string;
}

listener<FormEvent<ContactValues>>({
  type: "custom.form.submit",
  localOnly: true,
  callback: (event) => {
    const topics: string[] = event.data.values.topics;
    const phone: string | undefined = event.data.values.phone;

    return [topics, phone];
  },
});

// A member that a form cannot submit
interface CountValues {
  count: number;
}

// @ts-expect-error: a submitted value is a string or a list of strings
export type CountEvent = FormEvent<CountValues>;

/* Review function */

// Review function typed with the package
export const reviewRelabelled: FormExtension = {
  id: "date",
  displayName: "Date",
  review: (input) => input.rows.map((row) => (row.name === "email" ? { ...row, label: "Your email" } : row)),
};

// Combined row without raw values
export const reviewCombined: FormExtension = {
  id: "date",
  displayName: "Date",
  review: (input) => [
    { section: "About you", label: "Date of birth", texts: [`${input.values.day}.${input.values.month}`] },
  ],
};

// Returned row without a label
export const reviewWithoutLabel: FormExtension = {
  id: "date",
  displayName: "Date",
  // @ts-expect-error: a row needs a `label`
  review: () => [{ section: "About you", texts: ["12 March 1990"] }],
};

// Returning nothing customizes nothing
export const reviewNothing: FormExtension = {
  id: "date",
  displayName: "Date",
  review: (input) => (input.formId === "a1" ? input.rows : undefined),
};

export const reviewRow: ReviewRow = { section: "", label: "Note", texts: [] };
