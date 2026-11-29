// Lite models answer in seconds; full Flash models currently take 70s+ or return 503 under load.
const GEMINI_MODELS = (process.env.GEMINI_MODELS || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.8-flash')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean)
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
const LLM_TIMEOUT_MS = 30000

function buildPrompt({ subjectName, unit, unitTitle, quizType, topic, mcq, subjective, avoid }) {
  const isTask = quizType !== 'theory'
  const scope = isTask
    ? `This is a ${quizType === 'practical' ? 'practical lab' : 'skill'} task: "${topic}".
Write questions that check whether the student can actually perform this task: the procedure and steps, the concepts it relies on, expected outputs, common mistakes, and viva-style questions. Subjective questions may ask for steps, code, or a short worked example.`
    : `Topic: ${topic}
Every question must be strictly about this topic. Vary the style: concepts, definitions, numericals/problems, code output, real-world applications.`

  const avoidBlock = avoid.length
    ? `\nThese questions already exist. Do not repeat or paraphrase them:\n${avoid.map((q) => `- ${q}`).join('\n')}\n`
    : ''

  return `You are an expert university examiner writing a practice quiz for first-semester B.Tech CS/IT students.
Subject: ${subjectName}
Unit ${unit}: ${unitTitle}
${scope}

Write EXACTLY ${mcq} multiple-choice questions and EXACTLY ${subjective} subjective questions. Do not stop early.
Difficulty mix: about 40% easy, 40% medium, 20% hard.
Rules:
- MCQ: exactly 4 distinct options with exactly one correct. "correct_answer" must be copied character-for-character from one of the options. Do not prefix options with letters like "A)".
- Subjective: "options" must be null. "correct_answer" is a concise model answer (3-6 sentences, or a short worked solution or code).
- "explanation": 1-2 sentences on why the answer is correct.
- No duplicate questions.
${avoidBlock}
Return only JSON in this shape:
{"questions":[{"type":"mcq","question":"...","options":["...","...","...","..."],"correct_answer":"...","explanation":"...","difficulty":"easy"}]}`
}

async function callGemini(model, { system, messages, json, temperature }) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
        generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    }
  )
  const body = await res.json()
  if (!res.ok) throw new Error(`Gemini ${model} ${res.status}: ${body?.error?.message}`)
  const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('')
  if (!text) throw new Error(`Gemini ${model} returned no content`)
  return text
}

async function callGroq({ system, messages, json, temperature }) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
      ],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
      temperature,
    }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`Groq ${res.status}: ${body?.error?.message}`)
  return body?.choices?.[0]?.message?.content || ''
}

// Tries each model in turn; `accept` can throw to reject an unusable answer and move on.
export async function runLLM({ system, messages, json = false, temperature = 0.7 }, accept = (text) => text) {
  const options = { system, messages, json, temperature }
  const attempts = GEMINI_MODELS.map((model) => () => callGemini(model, options))
  if (process.env.GROQ_API_KEY) attempts.push(() => callGroq(options))

  let lastError
  for (const attempt of attempts) {
    try {
      return accept(await attempt())
    } catch (err) {
      lastError = err
      console.error('LLM attempt failed, trying next:', err.message)
    }
  }
  throw lastError
}

function parseQuestions(text) {
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '')
  const parsed = JSON.parse(cleaned)
  return Array.isArray(parsed) ? parsed : parsed?.questions || []
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '')

export function normalizeQuestion(raw) {
  if (!raw || typeof raw !== 'object') return null
  const type = raw.type === 'mcq' || raw.type === 'subjective' ? raw.type : null
  const question = clean(raw.question)
  if (!type || !question) return null
  const difficulty = ['easy', 'medium', 'hard'].includes(raw.difficulty) ? raw.difficulty : 'medium'
  const explanation = clean(raw.explanation)
  let correct = clean(raw.correct_answer)

  if (type === 'subjective') {
    if (!correct) return null
    return { type, question, options: null, correct_answer: correct, explanation, difficulty }
  }

  const options = Array.isArray(raw.options)
    ? raw.options.map((o) => clean(String(o)).replace(/^[A-D][).:]\s+/, ''))
    : []
  if (options.length !== 4 || options.some((o) => !o) || new Set(options).size !== 4) return null
  if (/^[A-D]$/i.test(correct)) correct = options['ABCD'.indexOf(correct.toUpperCase())]
  if (!options.includes(correct)) return null
  return { type, question, options, correct_answer: correct, explanation, difficulty }
}

export function generateQuestions(params) {
  return runLLM({ messages: [{ role: 'user', text: buildPrompt(params) }], json: true, temperature: 0.8 }, (text) => {
    const questions = parseQuestions(text).map(normalizeQuestion).filter(Boolean)
    if (!questions.length) throw new Error('LLM returned no usable questions')
    return questions
  })
}
