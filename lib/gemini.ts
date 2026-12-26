import 'server-only'
import { sanitizeText } from './sanitize'

const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'

type GeminiResult = {
  error?: { message?: string }
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[]
  promptFeedback?: { blockReason?: string }
}

export async function generateText(prompt: string, limit: number): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) {
    console.error('Gemini unavailable: GEMINI_API_KEY is not configured')
    return null
  }
  let status: number | undefined
  try {
    const response = await fetch(`${endpoint}?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 512 },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    status = response.status
    const raw = await response.text()
    let data: GeminiResult
    try {
      data = JSON.parse(raw)
    } catch {
      throw new Error(response.ok ? 'Invalid Gemini response' : raw || response.statusText)
    }
    if (!response.ok || data.error) throw new Error(data.error?.message || raw || response.statusText)
    const candidate = data.candidates?.[0]
    const result = candidate?.content?.parts?.filter(part => !part.thought).map(part => part.text).join('')
    if (!result || (candidate?.finishReason && candidate.finishReason !== 'STOP')) {
      throw new Error(data.promptFeedback?.blockReason || candidate?.finishReason || 'No text returned')
    }
    const text = sanitizeText(result, 2048).replace(/\s+/g, ' ').replace(/^["“]|["”]$/g, '').trim()
    if (!text || text.length > limit || text.includes(key)) throw new Error('Unusable Gemini output')
    return text
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown request failure'
    console.error(`Gemini ${status === undefined ? 'request failed' : 'HTTP ' + status}: ${message.replaceAll(key, '[redacted]').replaceAll(encodeURIComponent(key), '[redacted]')}`)
    return null
  }
}
