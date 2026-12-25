/** Bulk changes with Gemini: every part, from one place. */
export { BULK_UNREADABLE, MAX_BULK, type BulkAction, type BulkUndo } from './bulkTypes.ts'
export { bulkPrompt } from './bulkPrompt.ts'
export { parseBulk } from './bulkParse.ts'
export { describeBulk, startsTicked } from './bulkDescribe.ts'
export { applyBulk, undoBulk } from './bulkApply.ts'
