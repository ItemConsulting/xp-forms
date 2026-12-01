import type { Content, PartComponent, Request, Response } from "@enonic-types/core";
import { assetUrl } from "/lib/enonic/asset";
import { find, first, forceArray } from "/lib/forms/arrays";
import type { ContentForm, ContentFormPicker } from "/lib/forms/contents";
import { TURNSTILE_CLIENT_JS } from "/lib/forms/turnstile";
import { assertIsDefined, partPathToId } from "/lib/forms/utils";
import { render } from "/lib/freemarker";
import { sanitize } from "/lib/xp/common";
import { get as getContentByKey } from "/lib/xp/content";
import { getComponent, getContent, getSiteConfig, processHtml } from "/lib/xp/portal";
import type {
  FreemarkerParams,
  HiddenValue,
  PickerLevel,
} from "/site/parts/form-picker-view/form-picker-view.freemarker";
import { createScriptTag, createStyleTag, renderFormView } from "/site/parts/form-view/form-view";

type FormPickerViewPart = PartComponent<"no.item.forms:form-picker-view">;

const view = resolve("./form-picker-view.ftlh");

const PARAM_NAME_PATTERN = /^form(-\d+)?$/;

/** Form pickers can choose each other, so the depth is limited, in case they form a loop */
const MAX_DEPTH = 10;

type PickerConfig = {
  title?: string;
  text?: string;
  label?: string;
  forms: ContentFormPicker["data"]["forms"];
};

type PickerOption = {
  text: string;
  contentId: string;
  /** The value of the option in the query param */
  name: string;
};

/** A form picker, with what the user has chosen in it */
type Picker = {
  config: PickerConfig;
  /** The name of the query param with the choice in this form picker */
  paramName: string;
  options: PickerOption[];
  selectedOption?: PickerOption;
};

/** The form pickers the user has chosen their way through, from the top, and the form at the end (if chosen) */
type PickerChain = {
  pickers: Picker[];
  form?: ContentForm;
};

export function all(req: Request): Response {
  const content = getContent<Content<unknown>>();
  const part = getComponent<FormPickerViewPart>();
  const siteConfig = getSiteConfig<XP.SiteConfig>();

  assertIsDefined(content);
  assertIsDefined(part);
  assertIsDefined(siteConfig);

  const rootConfig = getRootPickerConfig(content, part);

  // Nothing to show until a form picker is chosen in the part config
  if (!rootConfig) {
    return {
      status: 200,
      body: "",
    };
  }

  const { pickers, form } = resolvePickerChain(rootConfig, req.params);

  const formViewResponse = form
    ? renderFormView({
        req,
        content: form,
        part,
        params: getFormParams(req.params),
        embedded: true,
      })
    : undefined;

  // Pass on redirects from the form view (to the next page, on the form content itself)
  if (formViewResponse?.status === 303) {
    return formViewResponse;
  }

  const picker = toPickerLevel(pickers, partPathToId(part.path), formViewResponse?.body as string | undefined);

  return {
    status: formViewResponse?.status ?? 200,
    headers: {
      "Cache-Control": "private, no-store",
    },
    body: render<FreemarkerParams>(view, { picker }),
    pageContributions: {
      ...formViewResponse?.pageContributions,
      headEnd: getHeadEnd(req, siteConfig),
    },
  };
}

/**
 * Gets the form picker chosen in the part config. If none is chosen, and the part is placed on a form picker,
 * that form picker is used.
 */
function getRootPickerConfig(content: Content<unknown>, part: FormPickerViewPart): PickerConfig | undefined {
  if (part.config.formPicker) {
    const formPicker = getContentByKey<ContentFormPicker>({ key: part.config.formPicker });

    return formPicker && isContentFormPicker(formPicker) ? toPickerConfig(formPicker) : undefined;
  }

  if (isContentFormPicker(content)) {
    return toPickerConfig(content, content.displayName);
  }

  return undefined;
}

function toPickerConfig(formPicker: ContentFormPicker, defaultTitle?: string): PickerConfig {
  return {
    title: formPicker.data.title ?? defaultTitle,
    text: formPicker.data.text ? processHtml({ value: formPicker.data.text }) : undefined,
    label: formPicker.data.label,
    forms: formPicker.data.forms,
  };
}

/** A nested form picker continues the one above it, so only its options are shown, without its title and text */
function toNestedPickerConfig(formPicker: ContentFormPicker): PickerConfig {
  return {
    label: formPicker.data.label,
    forms: formPicker.data.forms,
  };
}

function isContentFormPicker(content: Content<unknown>): content is ContentFormPicker {
  return content.type === "no.item.forms:form-picker";
}

/** The name of the query param with the choice in the form picker at this depth: "form", "form-1", "form-2"… */
function getParamName(depth: number): string {
  return depth === 0 ? "form" : `form-${depth}`;
}

/** The params that belong to the chosen form, and not to the form pickers */
function getFormParams(params: Request["params"]): Request["params"] {
  return Object.keys(params)
    .filter((key) => !PARAM_NAME_PATTERN.test(key))
    .reduce<Request["params"]>((acc, key) => {
      acc[key] = params[key];
      return acc;
    }, {});
}

function toPickerOptions(config: PickerConfig): PickerOption[] {
  return forceArray(config.forms)
    .filter((option) => option.text && option.contentId)
    .map((option) => ({
      text: option.text,
      contentId: option.contentId,
      name: sanitize(option.text),
    }));
}

/**
 * Follows the choices in the query params, from this form picker and down through the form pickers chosen in it.
 * Only the forms and form pickers that are configured in a form picker can be chosen in it.
 */
function resolvePickerChain(config: PickerConfig, params: Request["params"], depth = 0): PickerChain {
  const paramName = getParamName(depth);
  const selectedName = first(params[paramName]);
  const options = toPickerOptions(config);
  const selectedOption = find(options, (option) => option.name === selectedName);
  const picker: Picker = { config, paramName, options, selectedOption };

  const selected =
    selectedOption && depth < MAX_DEPTH
      ? getContentByKey<ContentForm | ContentFormPicker>({ key: selectedOption.contentId })
      : null;

  if (selected?.type === "no.item.forms:form") {
    return { pickers: [picker], form: selected };
  }

  if (selected?.type === "no.item.forms:form-picker") {
    const rest = resolvePickerChain(toNestedPickerConfig(selected), params, depth + 1);

    return { pickers: [picker].concat(rest.pickers), form: rest.form };
  }

  return { pickers: [picker] };
}

/** Nests the form pickers, so each one has the one chosen in it as `next`. The last one gets the form view. */
function toPickerLevel(pickers: Picker[], partId: string, formView?: string, depth = 0): PickerLevel {
  const level = toFlatPickerLevel(pickers[depth], depth, toHiddenValues(pickers.slice(0, depth)), partId);

  return depth === pickers.length - 1
    ? { ...level, formView }
    : { ...level, next: toPickerLevel(pickers, partId, formView, depth + 1) };
}

/** What was chosen in these form pickers */
function toHiddenValues(pickers: Picker[]): HiddenValue[] {
  return pickers.reduce<HiddenValue[]>(
    (acc, picker) =>
      picker.selectedOption ? acc.concat({ name: picker.paramName, value: picker.selectedOption.name }) : acc,
    [],
  );
}

function toFlatPickerLevel(
  { config, paramName, options, selectedOption }: Picker,
  depth: number,
  hiddenValues: HiddenValue[],
  partId: string,
): PickerLevel {
  return {
    title: config.title,
    text: config.text,
    frameId: `${partId}-picker-frame${depth === 0 ? "" : `-${depth}`}`,
    hiddenValues,
    field: {
      type: "radiobuttons",
      id: `${partId}-${paramName}`,
      label: config.label,
      name: paramName,
      required: true,
      value: selectedOption?.name,
      options: options.map((option) => ({
        text: option.text,
        value: option.name,
        checked: option.name === selectedOption?.name,
      })),
    },
  };
}

/** Every asset the form view needs is included, since Turbo doesn't add <head> contributions when it updates a frame */
function getHeadEnd(req: Request, siteConfig: XP.SiteConfig): string[] {
  const spamPreventionType = siteConfig.spamPrevention._selected ?? "honeypot";
  const includeStyles = siteConfig.includeStyles ?? true;

  return (
    ([] as string[])
      .concat(
        createScriptTag(
          `${TURNSTILE_CLIENT_JS}?render=explicit&amp;onload=xpFormsTurnstileOnload`,
          spamPreventionType === "turnstile",
        ),
      )
      .concat(
        // As a module, it runs only once, even if Turbo adds the script again when it renders a page
        createScriptTag(
          assetUrl({ path: "scripts/cloudflare-turnstile.mjs" }),
          spamPreventionType === "turnstile",
          "module",
        ),
      )
      .concat(createScriptTag(assetUrl({ path: "scripts/form-submit-on-change.mjs" }), true, "module"))
      // Moves focus to the error summary when it is shown
      .concat(createScriptTag(assetUrl({ path: "scripts/designsystemet.mjs" }), true, "module"))
      .concat(createStyleTag("styles/content-studio.min.css", req.mode !== "live"))
      .concat(createStyleTag("styles/main.min.css", includeStyles))
      .concat(createStyleTag("styles/designsystemet.min.css", includeStyles))
      .concat(createStyleTag("styles/form-h.min.css", spamPreventionType === "honeypot"))
      .concat(createStyleTag("styles/cloudflare-turnstile.min.css", spamPreventionType === "turnstile"))
  );
}
