const M='(?:janvier|f[eé]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[eé]cembre)'
export const DATE_REGEX=new RegExp(`\\b(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|(?:(?:1er|\\d{1,2})\\s+)?${M}\\s+\\d{4}|(?:19|20)\\d{2})\\b`,'gi')
export const NUMBER_REGEX=/\b\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?(?:\s?(?:%|€|euros?\b|mol\/l|ml\b))?/gi
