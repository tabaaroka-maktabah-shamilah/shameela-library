import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'
const OPENAI_MODEL = 'gpt-6.3-astra'

async function askAI(instructions, input, json = false) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      instructions,
      input,
      ...(json ? { text: { format: { type: 'json_object' } } } : {})
    })
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error?.message || 'OpenAI API gagal.')
  }

  const output = (data.output || [])
    .filter(item => item.type === 'message')
    .flatMap(item => item.content || [])
    .filter(item => item.type === 'output_text')
    .map(item => item.text)
    .join('\n')

  if (!output) throw new Error('AI tidak menghasilkan jawaban.')

  return output
}

function getSources(data) {
  if (Array.isArray(data)) return data

  return (
    data?.evidence?.sources ||
    data?.result?.evidence?.sources ||
    data?.sources ||
    data?.result?.sources ||
    []
  )
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Gunakan metode POST.'
    })
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: 'OPENAI_API_KEY belum dikonfigurasi.'
    })
  }

  const question = String(req.body?.question || '').trim()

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
    // TAHAP 1: Memahami pertanyaan dan membuat kata kunci Arab

    const keywordResponse = await askAI(
      `Anda adalah asisten peneliti kitab Islam.
Ubah pertanyaan pengguna menjadi kata kunci pencarian bahasa Arab.
Pilih 3 sampai 4 frasa Arab yang paling relevan.
Jangan menjawab pertanyaan.
Jangan mengarang istilah yang tidak relevan.
Keluarkan JSON dengan format:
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
      throw new Error('AI tidak menemukan kata kunci pencarian.')
    }

    // TAHAP 2: Mencari sumber dalam Maktabah Shamela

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
      throw new Error('Pencarian kitab Shamela mengalami kesalahan.')
    }

    const rawData =
      searchResult.structuredContent ??
      searchResult.content ??
      searchResult

    const sources = getSources(rawData)

    if (!sources.length) {
      return res.status(200).json({
        success: true,
        question,
        keywords,
        answer: 'Belum ditemukan sumber kitab yang cukup relevan untuk menjawab pertanyaan ini. Coba gunakan istilah atau rumusan pertanyaan lain.',
        sources: []
      })
    }

    // Batasi teks sumber agar permintaan AI tidak terlalu besar.

    const evidence = sources.slice(0, 8).map(source => ({
      book_id: source.book_id,
      page_id: source.page_id,
      citation: source.citation,
      text: String(source.text || source.content || '').slice(0, 5000)
    }))

    // TAHAP 3: Menyusun jawaban berdasarkan sumber kitab

    const answer = await askAI(
      `Anda adalah asisten penelitian fikih dan turats Islam.

Jawablah pertanyaan pengguna berdasarkan bukti dari kitab-kitab yang diberikan.

ATURAN WAJIB:
1. Gunakan hanya informasi yang didukung oleh teks sumber.
2. Jangan mengarang pendapat mazhab, nama ulama, kutipan, kitab, jilid, atau halaman.
3. Jika sumber belum cukup, katakan secara jujur.
4. Bedakan pendapat ulama dengan kesimpulan Anda.
5. Jangan menyatakan suatu pendapat sebagai ijmak jika sumber tidak membuktikannya.
6. Jika terdapat perbedaan pendapat, jelaskan perbedaannya.
7. Gunakan bahasa Indonesia ilmiah yang mudah dipahami.
8. Sertakan nama kitab dan halaman jika tersedia.
9. Jangan menganggap hasil pencarian sebagai bukti bahwa semua mazhab telah terwakili.

Susun jawaban dengan:
- Gambaran masalah
- Pembahasan berdasarkan sumber
- Perbedaan pendapat jika ditemukan
- Kesimpulan sementara
- Catatan keterbatasan sumber jika diperlukan.

Jangan membuat referensi yang tidak ada dalam data.`,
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
    console.error('Shameela AI error:', error)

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
