export const SORTS = ["title", "-year"] as const;
export type Sort = (typeof SORTS)[number];
