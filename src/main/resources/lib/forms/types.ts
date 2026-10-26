export type PickSelected<OPTION_SET extends { _selected: string }, SELECTED extends string> = Extract<
  OPTION_SET,
  { _selected: SELECTED }
>;

export type PickSelectedValue<
  OPTION_SET extends { _selected: string },
  SELECTED extends string,
> = SELECTED extends keyof PickSelected<OPTION_SET, SELECTED> ? PickSelected<OPTION_SET, SELECTED>[SELECTED] : never;

export type Errors = Record<string, string[]>;

/** Creates the url to a given page number in a multi page form */
export type CreatePageUrl = (pageNumber: number) => string;
