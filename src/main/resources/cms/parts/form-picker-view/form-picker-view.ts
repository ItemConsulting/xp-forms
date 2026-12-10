import type { Content, PartComponent, Request, Response } from "@enonic-types/core";
import type { FormPickerView } from "/cms/parts";
import type { FreemarkerParams } from "/cms/parts/form-picker-view/form-picker-view.freemarker";
import { createScriptTag, getFormViewHeadEnd, renderFormView } from "/cms/parts/form-view/form-view";
import { HEADER_KEY_STATUS } from "/cms/processors/redirect";
import { assetUrl } from "/lib/enonic/asset";
import type { ContentForm, ContentFormPicker } from "/lib/forms/contents";
import {
  getFormParams,
  getPartId,
  isContentFormPicker,
  resolvePickerChain,
  toPickerConfig,
  toPickerLevel,
} from "/lib/forms/form-picker";
import { assertIsDefined } from "/lib/forms/utils";
import { render } from "/lib/freemarker";
import { get as getContentByKey } from "/lib/xp/content";
import { getComponent, getContent, getSiteConfig, processHtml } from "/lib/xp/portal";

type FormPickerViewPart = PartComponent<"no.item.forms:form-picker-view", FormPickerView>;

const view = resolve("./form-picker-view.ftlh");

/** The form picker shown at the top, and the title to use if it has none */
type RootPicker = {
  formPicker: ContentFormPicker;
  defaultTitle?: string;
};

export function all(req: Request): Response {
  const content = getContent<Content<unknown>>();
  const part = getComponent<FormPickerViewPart>();
  const siteConfig = getSiteConfig<XP.SiteConfig>();

  assertIsDefined(content);
  assertIsDefined(part);
  assertIsDefined(siteConfig);

  const rootPicker = getRootPicker(content, part);

  // Nothing to show until a form picker is chosen in the part config
  if (!rootPicker) {
    return {
      status: 200,
      body: "",
    };
  }

  const rootConfig = toPickerConfig(
    rootPicker.formPicker,
    processRichText(rootPicker.formPicker.data.text),
    rootPicker.defaultTitle,
  );
  const { pickers, form } = resolvePickerChain(rootConfig, req.params, lookupPickerContent);
  const partId = getPartId(part.path, rootPicker.formPicker._id);

  const formViewResponse = form
    ? renderFormView({
        req,
        content: form,
        part,
        params: getFormParams(req.params),
        partId,
        embedded: true,
      })
    : undefined;

  // Pass on redirects from the form view (to the next page, on the form content itself)
  if (formViewResponse?.status === 303) {
    return formViewResponse;
  }

  const picker = toPickerLevel(pickers, partId, formViewResponse?.body as string | undefined);

  const status = formViewResponse?.status ?? 200;

  return {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      // XP ignores a part's status, so the response processor sets it from the header (only for errors)
      ...(status >= 400 ? { [HEADER_KEY_STATUS]: String(status) } : {}),
    },
    body: render<FreemarkerParams>(view, {
      picker,
      headingLevelInt: part.config.headingLevel === "1" ? 1 : 2,
    }),
    pageContributions: {
      ...formViewResponse?.pageContributions,
      // Every asset the form view needs is included, since Turbo doesn't add <head> contributions when it updates a frame
      headEnd: getFormViewHeadEnd(req, siteConfig).concat(
        createScriptTag(assetUrl({ path: "scripts/form-submit-on-change.mjs" }), true, "module"),
      ),
    },
  };
}

/**
 * Gets the form picker chosen in the part config. If none is chosen, and the part is placed on a form picker,
 * that form picker is used, with the content's display name as the default title.
 */
function getRootPicker(content: Content<unknown>, part: FormPickerViewPart): RootPicker | undefined {
  if (part.config.formPicker) {
    const formPicker = getContentByKey<Content<unknown>>({ key: part.config.formPicker });

    return formPicker && isContentFormPicker(formPicker) ? { formPicker } : undefined;
  }

  return isContentFormPicker(content) ? { formPicker: content, defaultTitle: content.displayName } : undefined;
}

function lookupPickerContent(key: string): ContentForm | ContentFormPicker | null {
  return getContentByKey<ContentForm | ContentFormPicker>({ key });
}

/** The text is written in an HtmlArea, so links and macros in it must be processed */
function processRichText(text: string | undefined): string | undefined {
  return text ? processHtml({ value: text }) : undefined;
}
