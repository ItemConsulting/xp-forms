/**
 * The email form type: it sends each submission to an address set in the site config.
 *
 * It is written the way another application would write an integration for the forms application, so it can serve
 * as an example: it uses only XP's own libraries and the types from `@item-enonic-types/lib-forms`, and none of the
 * forms application's internal helpers. In your own application, export an `extensions` function from
 * `forms/forms.ts` that returns form types like this one.
 */
import type { Request } from "@enonic-types/core";
import type {
  FormExtension,
  FormSubmitRequest,
  FormSubmitResponse,
  ReferenceSchema,
} from "@item-enonic-types/lib-forms";
import { getUser } from "/lib/xp/auth";
import { localize } from "/lib/xp/i18n";
import { send as sendEmail } from "/lib/xp/mail";
import { getSiteConfig } from "/lib/xp/portal";

/** The fields the form type expects. A form can have other fields too, which are included in the email. */
type EmailValues = {
  email: string;
  name: string;
  subject: string;
  [key: string]: string[] | string;
};

type EmailSubmission = FormSubmitRequest<EmailValues>["form"];

/** The addresses in the email form type's site config */
type EmailSettings = {
  from: string;
  to: string;
};

type Email = EmailSettings & {
  subject: string;
  body: string;
};

/** A form type chosen in the site config */
type FormType = NonNullable<XP.SiteConfig["formTypes"]>;

/** Helps the editor include the fields the email needs, and is checked when the form is saved */
const EMAIL_SCHEMA: ReferenceSchema = {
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

/**
 * The email form type. `req.locales` names the form's language, then the languages the request accepts, so the
 * texts are localized for the editor or the user.
 */
export function getEmailFormExtension(req: Request): FormExtension {
  return {
    id: "email",
    displayName: localize({ key: "site.formTypes.email", locale: req.locales }),
    description: localize({ key: "site.formTypes.emailHelpText", locale: req.locales }),
    jsonSchema: EMAIL_SCHEMA,
    values() {
      const user = getUser();

      return {
        name: user?.displayName,
        email: user?.email,
      };
    },
    post: postEmail,
  } satisfies FormExtension;
}

/**
 * Sends the submission by email. `post` is called once, in the request that submits the form, so exactly one email is
 * sent. Missing settings throw, which the forms application logs and shows the user as a general failure. An email
 * the mail service refuses fails the submission with a message of its own, so the user can try again.
 */
function postEmail(req: FormSubmitRequest<EmailValues>): FormSubmitResponse | undefined {
  // `post` runs with the form's site on the request, so the site config is the one of the form's site
  const email = toEmail(req.form, toEmailSettings(getSiteConfig<XP.SiteConfig>()));

  return sendWithRetry(email, toEmailAddress(req.form.values.email))
    ? undefined
    : {
        status: 502,
        body: {
          message: localize({ key: "site.formTypes.emailNotSent", locale: req.locales }),
        },
      };
}

/** The addresses from the email form type in the site config. Throws when one is missing. */
function toEmailSettings(siteConfig: XP.SiteConfig | null): EmailSettings {
  const config = toArray<FormType>(siteConfig?.formTypes).filter((formType) => formType._selected === "email")[0]
    ?.email;
  const from = config?.formSubmissionSenderEmail;
  const to = config?.formSubmissionReceiverEmail;

  if (!from) {
    throw new Error("formSubmissionSenderEmail is not defined");
  }

  if (!to) {
    throw new Error("formSubmissionReceiverEmail is not defined");
  }

  return { from, to };
}

/** A plain-text email with a line for each field, with the texts the user saw */
function toEmail(form: EmailSubmission, settings: EmailSettings): Email {
  return {
    ...settings,
    subject: form.values.subject,
    body: form.fields
      .map((field) => `${field.description ?? field.name}: ${toArray(form.values[field.name]).join(", ")}`)
      .join("\n\n"),
  };
}

/**
 * Sends the email with the submitter's address as reply-to, so the receiver can answer by replying. The submission
 * must not be lost because the mail service refuses that address, so it is sent again without it. Returns whether the
 * email was sent.
 */
function sendWithRetry(email: Email, replyTo: string | undefined): boolean {
  if (!replyTo) {
    return sendEmail(email);
  }

  if (sendEmail({ ...email, replyTo })) {
    return true;
  }

  log.warning(`Could not send form submission with reply-to "${replyTo}". Sending it without reply-to.`);

  return sendEmail(email);
}

// No whitespace, and none of the characters that separate or group addresses in a mail header
const EMAIL_ADDRESS_PATTERN = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\]+$/;

/** Returns the value if it is a single string that looks like an email address, so it is safe to use in a mail header. */
export function toEmailAddress(value: unknown): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;

  return typeof candidate === "string" && EMAIL_ADDRESS_PATTERN.test(candidate) && hasValidDots(candidate)
    ? candidate
    : undefined;
}

/** The mail library refuses an address where the part before or after the "@" starts or ends with a dot, or has two in a row */
function hasValidDots(address: string): boolean {
  return (
    address.indexOf("..") === -1 &&
    address.split("@").every((part) => part.charAt(0) !== "." && part.charAt(part.length - 1) !== ".")
  );
}

/** XP gives a single value when there is one, and an array when there are more */
function toArray<T>(value: T | T[] | undefined | null): T[] {
  return value === undefined || value === null ? [] : ([] as T[]).concat(value);
}
