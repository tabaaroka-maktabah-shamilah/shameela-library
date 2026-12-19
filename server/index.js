import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const app = express()
app.use(express.json({ limit: '1mb' }))

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distPath = path.resolve(__dirname, '../dist')

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

async function withMcpClient(fn) {
const client = new Client({
name: 'shameela-library',
version: '1.0.2'
})

try {
const transport = new StreamableHTTPClientTransport(new URL(MCP_URL))
await client.connect(transport)
return await fn(client)
} finally {
try {
await client.close()
} catch {}
}
}

app.get('/api/health', (_req, res) => {
res.json({
status: 'ok',
app: 'Shameela Library API'
})
})

app.get('/api/mcp/tools', async (_req, res) => {
try {
const result = await withMcpClient(client => client.listTools())

res.json({
  connected: true,
  endpoint: MCP_URL,
  toolCount: result.tools.length,
  tools: result.tools.map(tool => ({
    name: tool.name,
    description: tool.description || '',
    inputSchema: tool.inputSchema || {}
  }))
})

} catch (error) {
console.error('MCP discovery failed:', error)

res.status(502).json({
  connected: false,
  endpoint: MCP_URL,
  error: 'Gagal terhubung atau membaca daftar alat MCP.',
  detail: process.env.NODE_ENV === 'development'
    ? String(error)
    : undefined
})

}
})

app.use(express.static(distPath))

app.get('/api/*', (_req, res) => {
res.status(404).json({ error: 'API tidak ditemukan.' })
})

app.get('*', (_req, res) => {
res.sendFile(path.join(distPath, 'index.html'))
})

const port = Number(process.env.PORT) || 3001

app.listen(port, () => {
console.log("Shameela Library berjalan pada port ${port}")
})
