import type { Memo, MemoSummary } from '@/types/memo'
import type { Tables } from './database.types'

type MemoRow = Tables<'memos'>

function isValidSummary(value: unknown): value is MemoSummary {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const obj = value as Record<string, unknown>
  return (
    typeof obj.content === 'string' &&
    typeof obj.generatedAt === 'string' &&
    obj.model === 'gemini-2.5-flash-lite'
  )
}

export function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    summary: isValidSummary(row.summary) ? row.summary : undefined,
  }
}
