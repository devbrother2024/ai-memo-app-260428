'use server'

import { createClient } from '@/lib/supabase/client'
import { rowToMemo } from '@/lib/supabase/memos'
import type { Memo, MemoFormData, MemoSummary } from '@/types/memo'

export async function getMemos(): Promise<Memo[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('getMemos error:', error)
    return []
  }

  return data.map(rowToMemo)
}

export async function createMemo(formData: MemoFormData): Promise<Memo> {
  const supabase = createClient()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('memos')
    .insert({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error || !data) {
    console.error('createMemo error:', error)
    throw new Error('메모 생성에 실패했습니다.')
  }

  return rowToMemo(data)
}

export async function updateMemo(id: string, formData: MemoFormData): Promise<Memo> {
  const supabase = createClient()

  const { data: existing, error: fetchError } = await supabase
    .from('memos')
    .select('content, summary')
    .eq('id', id)
    .single()

  if (fetchError || !existing) {
    throw new Error('메모를 찾을 수 없습니다.')
  }

  const contentChanged = existing.content !== formData.content

  const { data, error } = await supabase
    .from('memos')
    .update({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
      summary: contentChanged ? null : existing.summary,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error || !data) {
    console.error('updateMemo error:', error)
    throw new Error('메모 수정에 실패했습니다.')
  }

  return rowToMemo(data)
}

export async function updateMemoSummary(id: string, summary: MemoSummary): Promise<void> {
  const supabase = createClient()

  const summaryJson = summary as unknown as import('@/lib/supabase/database.types').Json

  const { error } = await supabase
    .from('memos')
    .update({
      summary: summaryJson,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) {
    console.error('updateMemoSummary error:', error)
    throw new Error('요약 저장에 실패했습니다.')
  }
}

export async function deleteMemo(id: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    console.error('deleteMemo error:', error)
    throw new Error('메모 삭제에 실패했습니다.')
  }
}

export async function clearMemos(): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase.from('memos').delete().neq('id', '')

  if (error) {
    console.error('clearMemos error:', error)
    throw new Error('전체 삭제에 실패했습니다.')
  }
}
