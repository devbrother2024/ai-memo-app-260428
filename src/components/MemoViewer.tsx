'use client'

import { useEffect, useState } from 'react'
import { Memo, MemoSummary, MEMO_CATEGORIES } from '@/types/memo'
import MarkdownViewer from '@/components/MarkdownViewer'

interface MemoViewerProps {
  memo: Memo
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void | Promise<void>
  onUpdateSummary: (id: string, summary: MemoSummary) => void | Promise<void>
}

export default function MemoViewer({
  memo,
  onClose,
  onEdit,
  onDelete,
  onUpdateSummary,
}: MemoViewerProps) {
  const [summarizing, setSummarizing] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  const handleSummarize = async () => {
    setSummarizing(true)
    setSummaryError(null)
    try {
      const res = await fetch('/api/memos/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: memo.title,
          content: memo.content,
          tags: memo.tags,
          category: memo.category,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setSummaryError(data.error ?? '요약 생성에 실패했습니다.')
        return
      }
      const memoSummary: MemoSummary = {
        content: data.summary as string,
        generatedAt: new Date().toISOString(),
        model: 'gemini-2.5-flash-lite',
      }
      await onUpdateSummary(memo.id, memoSummary)
    } catch {
      setSummaryError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setSummarizing(false)
    }
  }
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      personal: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
      work: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
      study: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
      idea: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
      other: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    }
    return colors[category as keyof typeof colors] || colors.other
  }

  const handleDeleteClick = async () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      await onDelete(memo.id)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="memo-viewer-title"
      >
        <div className="p-6">
          <div className="flex justify-between items-start gap-4 mb-6">
            <div className="min-w-0 flex-1">
              <h2
                id="memo-viewer-title"
                className="text-xl font-semibold text-gray-900 dark:text-gray-100 break-words"
              >
                {memo.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(memo.category)}`}
                >
                  {MEMO_CATEGORIES[memo.category as keyof typeof MEMO_CATEGORIES] ||
                    memo.category}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  생성 {formatDate(memo.createdAt)}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  수정 {formatDate(memo.updatedAt)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
              aria-label="닫기"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="mb-6">
            <MarkdownViewer content={memo.content} />
          </div>

          {memo.tags.length > 0 && (
            <div className="flex gap-2 flex-wrap mb-6">
              {memo.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 text-xs rounded-md"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* AI 요약 영역 */}
          <div className="mb-4">
            {memo.summary && (
              <div className="mb-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m1.636-6.364l.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M12 21v-1"
                    />
                  </svg>
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                    AI 요약
                  </span>
                  <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">
                    {new Date(memo.summary.generatedAt).toLocaleDateString('ko-KR', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {memo.summary.content}
                </p>
              </div>
            )}

            {summaryError && (
              <p className="mb-3 text-sm text-red-600 dark:text-red-400">
                {summaryError}
              </p>
            )}

            <button
              type="button"
              onClick={handleSummarize}
              disabled={summarizing}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {summarizing ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"
                    />
                  </svg>
                  요약 생성 중...
                </>
              ) : memo.summary ? (
                '요약 다시 생성'
              ) : (
                'AI 요약 생성'
              )}
            </button>
          </div>

          <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <button
              type="button"
              onClick={() => onEdit(memo)}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              편집
            </button>
            <button
              type="button"
              onClick={handleDeleteClick}
              className="flex-1 px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors"
            >
              삭제
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
