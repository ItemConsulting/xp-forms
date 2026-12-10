import type { Request } from "@enonic-types/core";
import type { HiddenValue, PickerLevel } from "/cms/parts/form-picker-view/form-picker-view.freemarker";
import { find, first, forceArray } from "/lib/forms/arrays";
import type { ContentForm, ContentFormPicker } from "/lib/forms/contents";
import { partPathToId } from "/lib/forms/utils";
import { sanitize } from "/lib/xp/common";

/**
 * The query params with the choices start with "_", which a name made from a field's label never has
 * ("sanitize" replaces "_" with "-"), so they can't clash with the fields of the chosen form.
 */
const PARAM_NAME_PREFIX = "_form";

const PARAM_NAME_PATTERN = /^_form(-\d+)?$/;

/** Form pickers can choose each other, so the depth is limited, in case they form a loop */
export const MAX_DEPTH = 10;

export type PickerConfig = {
  title?: string;
  text?: string;
  label?: string;
  forms: ContentFormPicker["data"]["forms"];
};

export type PickerOption = {
  text: string;
  contentId: string;
  /** The value of the option in the query param */
  name: string;
};

/** A form picker, with what the user has chosen in it */
export type Picker = {
  config: PickerConfig;
  /** The name of the query param with the choice in this form picker */
  paramName: string;
  options: PickerOption[];
  selectedOption?: PickerOption;
};

/** The form pickers the user has chosen their way through, from the top, and the form at the end (if chosen) */
export type PickerChain = {
  pickers: Picker[];
  form?: ContentForm;
};

/** Looks up the content an option points to */
export type LookupPickerContent = (key: string) => ContentForm | ContentFormPicker | null;

export function isContentFormPicker(content: { type: string }): content is ContentFormPicker {
  return content.type === "no.item.forms:form-picker";
}

/** The form picker at the top. Its text must already be processed (it is written in an HtmlArea). */
export function toPickerConfig(formPicker: ContentFormPicker, text?: string, defaultTitle?: string): PickerConfig {
  return {
    title: formPicker.data.title ?? defaultTitle,
    text,
    label: formPicker.data.label,
    forms: formPicker.data.forms,
  };
}

/** A nested form picker continues the one above it, so only its options are shown, without its title and text */
export function toNestedPickerConfig(formPicker: ContentFormPicker): PickerConfig {
  return {
    label: formPicker.data.label,
    forms: formPicker.data.forms,
  };
}

/**
 * The ids of the turbo-frames must be the same in every response, or Turbo can't find the frame to update. A part in a
 * fragment has no path, so the id is made from the form picker at the top instead.
 */
export function getPartId(partPath: string | undefined, rootPickerId: string): string {
  return partPath ? partPathToId(partPath) : `form-picker-${rootPickerId}`;
}

/** The name of the query param with the choice in the form picker at this depth: "_form", "_form-1", "_form-2"… */
export function getParamName(depth: number): string {
  return depth === 0 ? PARAM_NAME_PREFIX : `${PARAM_NAME_PREFIX}-${depth}`;
}

/** The params that belong to the chosen form, and not to the form pickers */
export function getFormParams(params: Request["params"]): Request["params"] {
  return Object.keys(params)
    .filter((key) => !PARAM_NAME_PATTERN.test(key))
    .reduce<Request["params"]>((acc, key) => ({ ...acc, [key]: params[key] }), {});
}

export function toPickerOptions(config: PickerConfig): PickerOption[] {
  const options = forceArray(config.forms).filter((option) => option.text && option.contentId);
  const names = options.map((option) => sanitize(option.text));

  return options.map((option, index) => ({
    text: option.text,
    contentId: option.contentId,
    name: toUniqueName(names, index),
  }));
}

/**
 * Options whose texts give the same name get their position added to it (e.g. "car-2"), so each option can be
 * chosen. The first of them keeps the plain name.
 */
function toUniqueName(names: string[], index: number): string {
  return names.indexOf(names[index]) === index ? names[index] : `${names[index]}-${index + 1}`;
}

/**
 * The options whose target can be shown: a form or a form picker that exists on the branch and can be read. The
 * options are named before this, so an option keeps its name when another one is left out.
 */
export function toAvailableOptions(options: PickerOption[], lookup: LookupPickerContent): PickerOption[] {
  return options.filter((option) => isPickerTarget(lookup(option.contentId)));
}

function isPickerTarget(content: ContentForm | ContentFormPicker | null): boolean {
  return !!content && (content.type === "no.item.forms:form" || isContentFormPicker(content));
}

/**
 * Follows the choices in the query params, from this form picker and down through the form pickers chosen in it.
 * Only the forms and form pickers that are configured in a form picker, and can be shown, can be chosen in it.
 */
export function resolvePickerChain(
  config: PickerConfig,
  params: Request["params"],
  lookup: LookupPickerContent,
  depth = 0,
): PickerChain {
  const paramName = getParamName(depth);
  const selectedName = first(params[paramName]);
  const options = toAvailableOptions(toPickerOptions(config), lookup);
  const selectedOption = find(options, (option) => option.name === selectedName);
  const picker: Picker = { config, paramName, options, selectedOption };

  const selected = selectedOption && depth < MAX_DEPTH ? lookup(selectedOption.contentId) : null;

  if (selected?.type === "no.item.forms:form") {
    return { pickers: [picker], form: selected };
  }

  if (selected && isContentFormPicker(selected)) {
    const rest = resolvePickerChain(toNestedPickerConfig(selected), params, lookup, depth + 1);

    return { pickers: [picker].concat(rest.pickers), form: rest.form };
  }

  return { pickers: [picker] };
}

/** The form pickers and forms a visitor can reach from a form picker, by the choices that are followed */
export type Reachable = {
  /** The form picker itself first, then the ones below it, nearest first */
  formPickers: ContentFormPicker[];
  forms: ContentForm[];
};

/**
 * Every form picker and form that can be shown below a form picker, each once, for a frontend that follows the
 * choices itself. Goes as deep as `resolvePickerChain` follows choices: a form picker at the last level is shown, but
 * what is chosen in it is not.
 */
export function getReachable(root: ContentFormPicker, lookup: LookupPickerContent): Reachable {
  const reachable: Reachable = { formPickers: [root], forms: [] };
  const seen = [root._id];
  let level = [root];

  for (let depth = 0; depth < MAX_DEPTH && level.length > 0; depth++) {
    const next: ContentFormPicker[] = [];

    level.forEach((formPicker) => {
      toPickerOptions(toNestedPickerConfig(formPicker)).forEach(({ contentId }) => {
        if (seen.indexOf(contentId) !== -1) {
          return;
        }

        seen.push(contentId);
        const content = lookup(contentId);

        if (content?.type === "no.item.forms:form") {
          reachable.forms.push(content);
        } else if (content && isContentFormPicker(content)) {
          reachable.formPickers.push(content);
          next.push(content);
        }
      });
    });

    level = next;
  }

  return reachable;
}

/** Nests the form pickers, so each one has the one chosen in it as `next`. The last one gets the form view. */
export function toPickerLevel(pickers: Picker[], partId: string, formView?: string, depth = 0): PickerLevel {
  const level = toFlatPickerLevel(pickers[depth], depth, toHiddenValues(pickers.slice(0, depth)), partId);

  return depth === pickers.length - 1
    ? { ...level, formView }
    : { ...level, next: toPickerLevel(pickers, partId, formView, depth + 1) };
}

/** What was chosen in these form pickers */
export function toHiddenValues(pickers: Picker[]): HiddenValue[] {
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
      // Not based on paramName: the radio buttons add "-<index>" to the id, so "_form" + "-1" would collide with "_form-1"
      id: `${partId}-picker-level-${depth}`,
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
