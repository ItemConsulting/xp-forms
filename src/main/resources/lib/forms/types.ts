export type PickSelected<OPTION_SET extends { _selected: string }, SELECTED extends string> = Extract<
  OPTION_SET,
  { _selected: SELECTED }
>;

export type PickSelectedValue<
  OPTION_SET extends { _selected: string },
  SELECTED extends string,
> = SELECTED extends keyof PickSelected<OPTION_SET, SELECTED> ? PickSelected<OPTION_SET, SELECTED>[SELECTED] : never;

/** The element type of a field that XP stores as one value or an array of them (`OneOrMany` in the generated types) */
export type ElementOf<T> = T extends ReadonlyArray<infer U> ? U : T;

/**
 * Compiles only when `Type` is assignable to `Target`. Checks that a type the app uses internally still fits the public
 * type in `@item-enonic-types/lib-forms` it is passed as.
 */
export type AssertAssignable<Type extends Target, Target> = Type;
