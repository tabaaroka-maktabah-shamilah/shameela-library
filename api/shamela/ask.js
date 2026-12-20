import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'
const GEMINI_MODEL = 'gemini-3.8-flash'

// JEDA
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// GEMINI DENGAN AUTO RETRY
async function askAI(instructions, input, json = false) {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi.')
  }

  const maxAttempts = 3
  let lastError

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: instructions }]
            },
            contents: [{
              role: 'user',
              parts: [{ text: input }]
            }],
            generationConfig: {
              temperature: json ? 0.1 : 0.4,
              ...(json
                ? { responseMimeType: 'application/json' }
                : {})
            }
          }),
          signal: AbortSignal.timeout(60000)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        const error = new Error(
          data.error?.message || 'Gemini API gagal.'
        )

        error.status = response.status

        const retryable = [
          408, 429, 500, 502, 503, 504
        ].includes(response.status)

        if (!retryable || attempt === maxAttempts) {
          throw error
        }

        lastError = error

        const retryAfter = Number(
          response.headers.get('retry-after')
        )

        const delay = retryAfter > 0
          ? Math.min(retryAfter * 1000, 10000)
          : attempt * 1500 + Math.random() * 1000

        console.log(
          `Gemini gagal (${response.status}). Percobaan ${attempt + 1}/${maxAttempts} dalam ${Math.round(delay)} ms.`
        )

        await sleep(delay)
        continue
      }

      const output = (
        data.candidates?.[0]?.content?.parts || []
      )
        .map(part => part.text || '')
        .join('\n')
        .trim()

      if (!output) {
        throw new Error(
          data.promptFeedback?.blockReason ||
          'Gemini tidak menghasilkan jawaban.'
        )
      }

      return output

    } catch (error) {
      if (error.status) {
        throw error
      }

      lastError = error

      if (attempt === maxAttempts) {
        break
      }

      const delay = attempt * 1500 + Math.random() * 1000

      console.log(
        `Gangguan koneksi Gemini. Percobaan ${attempt + 1}/${maxAttempts}.`
      )

      await sleep(delay)
    }
  }

  throw new Error(
    `Gemini gagal setelah ${maxAttempts} percobaan: ${lastError?.message || 'Gangguan tidak diketahui.'}`
  )
}

// MEMBACA HASIL MCP
function parseMcpData(data, depth = 0) {
  if (depth > 5 || data == null) return null

  if (typeof data === 'string') {
    try {
      return parseMcpData(JSON.parse(data), depth + 1)
    } catch {
      return null
    }
  }

  if (Array.isArray(data)) {
    for (const item of data) {
      if (item?.text) {
        const parsed = parseMcpData(item.text, depth + 1)
        if (parsed) return parsed
      }
    }

    return null
  }

  if (typeof data === 'object') {
    if (data.evidence?.sources || data.sources) {
      return data
    }

    for (const key of ['structuredContent', 'result', 'content']) {
      if (data[key]) {
        const parsed = parseMcpData(data[key], depth + 1)
        if (parsed) return parsed
      }
    }
  }

  return null
}

function getSources(data) {
  const parsed = parseMcpData(data)

  return (
    parsed?.evidence?.sources ||
    parsed?.result?.evidence?.sources ||
    parsed?.sources ||
    parsed?.result?.sources ||
    []
  )
}

// API UTAMA
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Gunakan metode POST.'
    })
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY belum dikonfigurasi.'
    })
  }

  const question = String(
    req.body?.question || ''
  ).trim()

  if (!question) {
    return res.status(400).json({
      error: 'Tuliskan masalah yang ingin ditanyakan.'
    })
  }

  if (question.length > 1500) {
    return res.status(400).json({
      error: 'Pertanyaan terlalu panjang.'
    })
  }

  let client

  try {
    // TAHAP 1: MEMBUAT KATA KUNCI ARAB

    const keywordResponse = await askAI(
      `Anda adalah asisten peneliti kitab Islam.

Ubah pertanyaan pengguna menjadi 3 sampai 4 frasa pencarian bahasa Arab.

Gunakan istilah yang lazim dalam kitab fikih klasik.

Jangan menjawab pertanyaan.
Jangan mengarang istilah yang tidak relevan.

Keluarkan JSON valid:
{"keywords":["frasa Arab 1","frasa Arab 2","frasa Arab 3"]}`,
      question,
      true
    )

    const parsed = JSON.parse(keywordResponse)

    const keywords = Array.isArray(parsed.keywords)
      ? parsed.keywords
          .filter(k => typeof k === 'string' && k.trim())
          .slice(0, 4)
      : []

    if (!keywords.length) {
      throw new Error(
        'Gemini tidak menghasilkan kata kunci Arab.'
      )
    }

    // TAHAP 2: MENCARI KITAB SHAMELA

    client = new Client({
      name: 'shameela-library',
      version: '1.0.0'
    })

    const transport = new StreamableHTTPClientTransport(
      new URL(MCP_URL)
    )

    await client.connect(transport)

    const searchResult = await client.callTool({
      name: 'shamela_find',
      arguments: {
        keywords,
        difficulty: 'medium'
      }
    })

    if (searchResult.isError) {
      throw new Error(
        'Pencarian kitab Shamela mengalami kesalahan.'
      )
    }

    const sources = getSources(searchResult)

    if (!sources.length) {
      return res.status(200).json({
        success: true,
        question,
        keywords,
        answer: 'Belum ditemukan sumber kitab yang cukup relevan. Silakan coba rumusan pertanyaan lain.',
        sources: []
      })
    }

    // TAHAP 3: MENGOLAH SUMBER KITAB

    const evidence = sources.slice(0, 8).map(source => ({
      book_id: source.book_id,
      page_id: source.page_id,
      citation: source.citation,
      text: String(
        source.text ||
        source.content ||
        source.snippet ||
        ''
      ).slice(0, 5000)
    }))

    // TAHAP 4: MENYUSUN JAWABAN

    const answer = await askAI(
      `Anda adalah asisten penelitian fikih dan turats Islam.

Jawablah pertanyaan berdasarkan bukti dari kitab-kitab yang diberikan.

ATURAN WAJIB:

1. Gunakan hanya informasi yang didukung teks sumber.
2. Jangan mengarang pendapat mazhab, nama ulama, kutipan, kitab, jilid, atau halaman.
3. Jika sumber belum cukup, katakan secara jujur.
4. Bedakan pendapat ulama dengan kesimpulan Anda.
5. Jangan menyatakan suatu pendapat sebagai ijmak tanpa bukti.
6. Jika terdapat perbedaan pendapat, jelaskan perbedaannya.
7. Gunakan bahasa Indonesia ilmiah yang mudah dipahami.
8. Sertakan nama kitab dan halaman jika tersedia.
9. Jangan menganggap hasil pencarian mewakili semua mazhab.
10. Jangan membuat referensi yang tidak ada dalam data.

SUSUNAN JAWABAN:

- Gambaran masalah
- Pembahasan berdasarkan sumber
- Perbedaan pendapat jika ditemukan
- Kesimpulan sementara
- Catatan keterbatasan sumber jika diperlukan.`,
      `PERTANYAAN:
${question}

KATA KUNCI ARAB:
${keywords.join('، ')}

SUMBER KITAB:
${JSON.stringify(evidence)}`
    )

    return res.status(200).json({
      success: true,
      question,
      keywords,
      answer,
      sources: evidence
    })

  } catch (error) {
    console.error('Shameela Gemini error:', error)

    return res.status(500).json({
      success: false,
      error: 'Terjadi kesalahan saat memproses pertanyaan.',
      detail: error.message
    })

  } finally {
    if (client) {
      try {
        await client.close()
      } catch {}
    }
  }
}
