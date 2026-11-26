const rules = new Intl.PluralRules("fr");

/**
 * Choisit la forme du mot selon le nombre, avec les règles du français :
 * 0 et 1 sont au singulier (« 0 livre »), 2 et plus au pluriel.
 * `many` (1 000 000, 2 000 000…) prend la forme plurielle si on ne la donne pas.
 */
export function plural(count: number, forms: { one: string; other: string; many?: string }) {
  const category = rules.select(count);
  if (category === "one") return forms.one;
  if (category === "many") return forms.many ?? forms.other;
  return forms.other;
}
