import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

const MODEL = 'gemini-2.5-flash-lite' as const
const MAX_TAGS = 5

interface GenerateTagsRequestBody {
  title: string
  content: string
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

  let body: GenerateTagsRequestBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: '요청 본문이 올바르지 않습니다.' },
      { status: 400 }
    )
  }

  const { title, content, category } = body

  if (
    (typeof title !== 'string' || !title.trim()) &&
    (typeof content !== 'string' || !content.trim())
  ) {
    return NextResponse.json(
      { error: '제목 또는 내용이 필요합니다.' },
      { status: 400 }
    )
  }

  const categoryLine = category ? `\n카테고리: ${category}` : ''

  const prompt = `다음 메모의 내용을 분석해서 핵심 키워드 태그를 최대 ${MAX_TAGS}개 추출해 주세요.

규칙:
- 반드시 콤마(,)로 구분된 단어 목록만 출력하세요 (다른 문장, 설명, 마크다운 불필요)
- 각 태그는 2~10자 이내의 단어 또는 복합어
- 한국어 또는 영문 단어 (혼용 가능)
- 메모 내용에서 직접 유추 가능한 키워드만 사용
- 예시 출력: 프로젝트,회의,일정관리,팀협업

제목: ${title}${categoryLine}

내용:
${content}`

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        temperature: 0.4,
        maxOutputTokens: 128,
      },
    })

    const raw = response.text
    if (!raw) {
      return NextResponse.json(
        { error: '태그 생성 결과를 받지 못했습니다. 다시 시도해 주세요.' },
        { status: 502 }
      )
    }

    const tags = raw
      .split(',')
      .map(t => t.trim().replace(/^[#\-*\s]+|[#\-*\s]+$/g, ''))
      .filter(t => t.length > 0)
      .slice(0, MAX_TAGS)

    return NextResponse.json({ tags })
  } catch (error) {
    console.error('Gemini API error:', error)
    return NextResponse.json(
      { error: 'Gemini API 호출 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 502 }
    )
  }
}
