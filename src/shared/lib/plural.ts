const rules = new Intl.PluralRules("fr");

export function plural(count: number, forms: { one: string; other: string; many?: string }) {
  const category = rules.select(count);
  if (category === "one") return forms.one;
  if (category === "many") return forms.many ?? forms.other;
  return forms.other;
}
