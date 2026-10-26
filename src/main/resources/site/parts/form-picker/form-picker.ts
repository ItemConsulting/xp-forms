import type { PartComponent, Request, Response } from "@enonic-types/core";
import { assetUrl } from "/lib/enonic/asset";
import { find, forceArray } from "/lib/forms/arrays";
import type { ContentForm } from "/lib/forms/contents";
import { getLocale } from "/lib/forms/locale";
import { TURNSTILE_CLIENT_JS } from "/lib/forms/turnstile";
import { assertIsDefined, partPathToId } from "/lib/forms/utils";
import { render } from "/lib/freemarker";
import { sanitize } from "/lib/xp/common";
import { get as getContentByKey } from "/lib/xp/content";
import { localize } from "/lib/xp/i18n";
import { getComponent, getContent, getSiteConfig, pageUrl } from "/lib/xp/portal";
import type { FreemarkerParams } from "/site/parts/form-picker/form-picker.freemarker";
import { createScriptTag, createStyleTag, renderFormView } from "/site/parts/form-view/form-view";

type FormPickerPart = PartComponent<"no.item.forms:form-picker">;

const view = resolve("./form-picker.ftlh");

type QueryParams = {
  form: string;
  page: string;
};

export function all(req: Request<{ params: QueryParams }>): Response {
  const content = getContent();
  const part = getComponent<FormPickerPart>();
  const siteConfig = getSiteConfig<XP.SiteConfig>();

  assertIsDefined(content);
  assertIsDefined(part);
  assertIsDefined(siteConfig);

  const spamPreventionType = siteConfig.spamPrevention._selected ?? "honeypot";

  const { form: selectedFormName, ...params } = req.params;
  const partId = partPathToId(part.path);
  const locale = getLocale({ content });
  const options = forceArray(part.config.forms)
    .filter((option) => option.text && option.contentId)
    .map((option) => ({
      ...option,
      name: sanitize(option.text),
    }));

  // Only render forms that are configured in the picker
  const selectedOption = find(options, (option) => option.name === selectedFormName);
  const form = selectedOption ? getContentByKey<ContentForm>({ key: selectedOption.contentId }) : null;

  const formViewResponse =
    form?.type === "no.item.forms:form"
      ? renderFormView({
          req,
          content: form,
          part,
          params,
          showAdminErrors: false,
          createPageUrl: (pageNumber) =>
            pageUrl({
              path: content._path,
              params: {
                form: selectedFormName,
                page: pageNumber.toString(),
              },
            }),
        })
      : undefined;

  // Pass on redirects from the form view
  if (formViewResponse?.status === 303) {
    return formViewResponse;
  }

  return {
    status: formViewResponse?.status ?? 200,
    headers: {
      "Cache-Control": "private, no-store",
    },
    body: render<FreemarkerParams>(view, {
      frameId: `${partId}-picker-frame`,
      field: {
        type: "radiobuttons",
        id: `${partId}-form`,
        label:
          part.config.label ??
          localize({
            key: "part.formPicker.label",
            locale,
          }),
        name: "form",
        required: true,
        value: selectedOption?.name,
        options: options.map((option) => ({
          text: option.text,
          value: option.name,
          checked: option.name === selectedOption?.name,
        })),
      },
      submitButtonText: localize({
        key: "part.formPicker.submit",
        locale,
      }),
      formView: formViewResponse?.body as string | undefined,
    }),
    pageContributions: {
      ...formViewResponse?.pageContributions,
      // Include every asset the form view needs, since Turbo doesn't add <head> contributions when it updates a frame
      headEnd: ([] as string[])
        .concat(
          createScriptTag(
            `${TURNSTILE_CLIENT_JS}?render=explicit&amp;onload=xpFormsTurnstileOnload`,
            spamPreventionType === "turnstile",
          ),
        )
        .concat(
          createScriptTag(assetUrl({ path: "scripts/cloudflare-turnstile.mjs" }), spamPreventionType === "turnstile"),
        )
        .concat(createScriptTag(assetUrl({ path: "scripts/form-submit-on-change.mjs" }), true, "module"))
        .concat(createStyleTag("styles/content-studio.min.css", req.mode !== "live"))
        .concat(createStyleTag("styles/main.min.css", siteConfig.includeStyles ?? true))
        .concat(createStyleTag("styles/designsystemet.min.css", siteConfig.includeStyles ?? true))
        .concat(createStyleTag("styles/form-h.min.css", spamPreventionType === "honeypot")),
    },
  };
}
