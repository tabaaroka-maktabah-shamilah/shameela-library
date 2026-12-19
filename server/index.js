import express from 'express'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const app = express()
app.use(express.json({ limit: '1mb' }))

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

async function withMcpClient(fn) {
const client = new Client({
name: 'shameela-library',
version: '1.0.1'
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
app: 'Shameela Library API',
endpoint: MCP_URL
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

app.post('/api/shamela/search', (_req, res) => {
res.status(501).json({
error: 'Pencarian belum diaktifkan.',
message: 'Periksa /api/mcp/tools terlebih dahulu.'
})
})

const port = Number(process.env.PORT) || 3001

app.listen(port, () => {
console.log("Shameela Library API ready on port ${port}")
})
