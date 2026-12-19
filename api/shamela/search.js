import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Gunakan metode POST.'
    })
  }

  const query = String(req.body?.q || '').trim()

  const categoryIds = Array.isArray(req.body?.categoryIds)
    ? req.body.categoryIds
        .map(Number)
        .filter(id => Number.isInteger(id) && id > 0)
    : []

  if (!query) {
    return res.status(400).json({
      error: 'Masukkan kata kunci pencarian.'
    })
  }

  const client = new Client({
    name: 'shameela-library',
    version: '1.0.0'
  })

  try {
    const transport = new StreamableHTTPClientTransport(
      new URL(MCP_URL)
    )

    await client.connect(transport)

    const result = await client.callTool({
      name: 'shamela_find',
      arguments: {
        keywords: [query],
        difficulty: 'medium',
        ...(categoryIds.length
          ? { category_ids: categoryIds }
          : {})
      }
    })

    if (result.isError) {
      return res.status(502).json({
        error: 'Pencarian Shamela mengalami kesalahan.',
        detail: result.content
      })
    }

    return res.status(200).json({
      success: true,
      source: 'Maktabah Shamela',
      result: result.structuredContent ?? result.content ?? result
    })

  } catch (error) {
    console.error('Shamela search error:', error)

    return res.status(502).json({
      success: false,
      error: 'Gagal melakukan pencarian ke Maktabah Shamela.',
      detail: String(error)
    })

  } finally {
    try {
      await client.close()
    } catch {}
  }
}
