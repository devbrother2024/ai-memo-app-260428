import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

const MODEL = 'gemini-2.5-flash-lite' as const

interface SummarizeRequestBody {
  title: string
  content: string
  tags?: string[]
  category?: string
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY 환경 변수가 설정되지 않았습니다.' },
      { status: 500 }
    )
  }

  let body: SummarizeRequestBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: '요청 본문이 올바르지 않습니다.' },
      { status: 400 }
    )
  }

  const { title, content, tags, category } = body

  if (typeof title !== 'string' || !title.trim()) {
    return NextResponse.json(
      { error: '제목이 필요합니다.' },
      { status: 400 }
    )
  }
  if (typeof content !== 'string' || !content.trim()) {
    return NextResponse.json(
      { error: '내용이 필요합니다.' },
      { status: 400 }
    )
  }

  const metaParts: string[] = []
  if (category) metaParts.push(`카테고리: ${category}`)
  if (tags && tags.length > 0) metaParts.push(`태그: ${tags.join(', ')}`)
  const metaLine = metaParts.length > 0 ? `\n(${metaParts.join(' | ')})` : ''

  const prompt = `다음 메모를 한국어로 3~5문장으로 간결하게 요약해 주세요.
중요한 액션 아이템이나 할 일이 있으면 반드시 포함하세요.
원문에 없는 내용은 추가하지 마세요.
마크다운 헤더나 불릿 없이 자연스러운 문장으로 작성하세요.

제목: ${title}${metaLine}

내용:
${content}`

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 512,
      },
    })

    const summary = response.text
    if (!summary) {
      return NextResponse.json(
        { error: '요약 결과를 받지 못했습니다. 다시 시도해 주세요.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ summary, model: MODEL })
  } catch (error) {
    console.error('Gemini API error:', error)
    return NextResponse.json(
      { error: 'Gemini API 호출 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 502 }
    )
  }
}
