import { DocumentType } from "@/types/document"

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || "gemini-3.8-flash"

export interface ExtractedInfo {
  title: string | null
  type: DocumentType | null
  expiryDate: string | null // "YYYY-MM-DD"
}

const TYPES: DocumentType[] = [
  "license",
  "passport",
  "nic",
  "insurance",
  "emission",
  "membership",
  "subscription",
  "other"
]

const PROMPT = `You read photos of ID cards, licenses, passports, insurance papers and membership cards.
Return ONLY a JSON object with these keys:
- "title": a short name for the document (for example "Driving license"), max 40 characters, or null
- "type": one of ${TYPES.map((t) => `"${t}"`).join(", ")}, or null
- "expiryDate": the date the document EXPIRES / is VALID UNTIL, as "YYYY-MM-DD", or null
Rules:
- The expiry date is NOT the date of birth and NOT the issue date.
- If only a month and year are given (for example "07-2027"), use the last day of that month.
- Treat dates like 07/12/2027 as DD/MM/YYYY unless the text clearly says otherwise.
- If you cannot clearly see an expiry date, use null. Do not guess.`

function isValidISODate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split("-").map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

// photoDataUri is the compressed photo we already keep: "data:image/jpeg;base64,...."
export async function extractDocumentInfo(photoDataUri: string): Promise<ExtractedInfo> {
  if (!API_KEY) {
    throw new Error("OCR is not set up: add EXPO_PUBLIC_GEMINI_API_KEY to your .env file.")
  }

  const base64 = photoDataUri.replace(/^data:image\/\w+;base64,/, "")
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 60000)

  const started = Date.now()
  let response: Response
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              { inline_data: { mime_type: "image/jpeg", data: base64 } }
            ]
          }
        ],
        generationConfig: { responseMimeType: "application/json", temperature: 0 }
      })
    })
  } catch (e) {
    if ((e as Error).name === "AbortError" || /cancel|abort/i.test((e as Error).message)) {
      throw new Error("The AI took too long to answer. Please try again.")
    }
    console.warn("[ocr] fetch failed", e); throw new Error("Couldn't reach the AI service: " + (e as Error).message)
  } finally {
    clearTimeout(timeout)
  }

  console.log("[ocr] answered in", Date.now() - started, "ms, status", response.status)
  const json = await response.json().catch(() => null)

  if (!response.ok) {
    const apiMessage: string = json?.error?.message ?? ""
    if (response.status === 429) {
      throw new Error("The free AI quota is used up for now. Try again in a minute.")
    }
    if (response.status === 400 || response.status === 403) {
      throw new Error(`AI request was rejected. Check your API key and model name. ${apiMessage}`)
    }
    if (response.status === 404) {
      throw new Error(`AI model not found. Check EXPO_PUBLIC_GEMINI_MODEL. ${apiMessage}`)
    }
    throw new Error(`AI service error (${response.status}). ${apiMessage}`)
  }

  const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error("The AI didn't return an answer. Try a clearer photo.")

  let parsed: any
  try {
    parsed = JSON.parse(text.replace(/```json|```/g, "").trim())
  } catch {
    throw new Error("Couldn't understand the AI answer. Try again.")
  }

  return {
    title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim().slice(0, 60) : null,
    type: TYPES.includes(parsed.type) ? (parsed.type as DocumentType) : null,
    expiryDate: isValidISODate(parsed.expiryDate) ? parsed.expiryDate : null
  }
}