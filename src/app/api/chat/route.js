import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'
import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/utils/rate-limit'

export const maxDuration = 30

const MAX_MESSAGES = 30
const MAX_MESSAGE_LENGTH = 4000

function sanitizeMessages(rawMessages) {
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
        return null
    }

    const bounded = rawMessages.slice(-MAX_MESSAGES)
    const sanitized = []

    for (const msg of bounded) {
        if (!msg || typeof msg !== 'object') return null
        if (msg.role !== 'user' && msg.role !== 'assistant') return null
        if (typeof msg.content !== 'string') return null
        const trimmed = msg.content.trim()
        if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return null
        sanitized.push({ role: msg.role, content: trimmed })
    }

    return sanitized
}

function resolveChatModel() {
    const geminiApiKey =
        process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY
    if (geminiApiKey) {
        const googleProvider = createGoogleGenerativeAI({ apiKey: geminiApiKey })
        return googleProvider(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite')
    }

    if (process.env.OPENAI_API_KEY) {
        return openai('gpt-4o-mini')
    }

    return null
}

export async function POST(req) {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const rate = await checkRateLimit(`chat:${user.id}`, { maxHits: 20, windowSeconds: 60 })
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Rate limit exceeded. Please wait before sending more messages.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
            )
        }

        const model = resolveChatModel()
        if (!model) {
            return NextResponse.json(
                { error: 'AI assistant is not configured on this server.' },
                { status: 503 }
            )
        }

        const body = await req.json()
        const messages = sanitizeMessages(body?.messages)
        if (!messages) {
            return NextResponse.json(
                { error: 'Invalid messages payload.' },
                { status: 400 }
            )
        }

        let streamErrorMessage = null
        const result = streamText({
            model,
            messages,
            system: 'You are Nimbus, a helpful AI assistant for a cloud storage platform called NimbusVault. Assist users with file management questions and general inquiries. Keep responses concise and friendly.',
            onError({ error }) {
                console.error('AI Stream onError:', error)
                streamErrorMessage = error?.message || 'Unable to generate an AI response right now.'
            },
        })

        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder()
                let hasOutput = false
                try {
                    for await (const chunk of result.textStream) {
                        if (chunk) {
                            hasOutput = true
                            controller.enqueue(encoder.encode(chunk))
                        }
                    }
                    if (!hasOutput && streamErrorMessage) {
                        controller.enqueue(encoder.encode(`AI Error: ${streamErrorMessage}`))
                    }
                } catch (err) {
                    console.error('Stream Error:', err)
                    if (!hasOutput) {
                        controller.enqueue(
                            encoder.encode(
                                streamErrorMessage ||
                                    err?.message ||
                                    'Unable to reach the AI service right now. Please verify your Gemini/OpenAI API key and quota.'
                            )
                        )
                    }
                }
                controller.close()
            },
        })

        return new Response(stream, {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
    } catch (error) {
        console.error('Chat Setup Error:', error)
        return NextResponse.json(
            { error: 'Unable to process AI request.' },
            { status: 500 }
        )
    }
}
