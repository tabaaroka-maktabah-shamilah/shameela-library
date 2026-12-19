import express from 'express'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const app = express()
app.use(express.json({ limit: '1mb' }))
const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

app.post('/api/shamela/search', async (req, res) => {
  const query = String(req.body?.q || '').trim()
  const categoryIds = Array.isArray(req.body?.categoryIds)
    ? req.body.categoryIds.map(Number).filter(Number.isInteger)
    : []
  if (!query) return res.status(400).json({ error: 'Masukkan frasa pencarian.' })

  const client = new Client({ name: 'shameela-library', version: '1.0.0' })
  try {
    const transport = new StreamableHTTPClientTransport(new URL(MCP_URL))
    await client.connect(transport)
    const result = await client.callTool({
      name: 'shamela_find',
      arguments: {
        keywords: [query],
        difficulty: 'medium',
        ...(categoryIds.length ? { category_ids: categoryIds } : {})
      }
    })
    if (result.isError) return res.status(502).json({ error: 'MCP Shamela mengembalikan kesalahan.', detail: result.content })
    return res.json({ source: 'MCP Maktabah Shamela', result: result.structuredContent ?? result.content ?? result })
  } catch (error) {
    console.error('MCP Shamela connection failed:', error)
    return res.status(502).json({
      error: 'Koneksi ke MCP Shamela gagal.',
      detail: process.env.NODE_ENV === 'development' ? String(error) : undefined
    })
  } finally {
    try { await client.close() } catch {}
  }
})
app.listen(process.env.PORT || 3001, () => console.log('Shameela Library API ready'))
