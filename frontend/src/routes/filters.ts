const text = (value: unknown) =>
  value === undefined ? undefined : String(value as string);
/** Reads the named search values as text and drops everything else. */
export const textSearch =
  <Key extends string>(...keys: Key[]) =>
  (search: Record<string, unknown>) =>
    Object.fromEntries(keys.map((key) => [key, text(search[key])])) as Record<
      Key,
      string | undefined
    >;
