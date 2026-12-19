import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

async function withMcpClient(callback) {
  const client = new Client({
    name: 'shameela-library',
    version: '1.0.0'
  })

  try {
    const transport = new StreamableHTTPClientTransport(new URL(MCP_URL))
    await client.connect(transport)
    return await callback(client)
  } finally {
    try {
      await client.close()
    } catch {}
  }
}

export default async function handler(req, res) {
  const pathname = new URL(
    req.url,
    `https://${req.headers.host || 'localhost'}`
  ).pathname

  if (pathname === '/api/health' && req.method === 'GET') {
    return res.status(200).json({
      status: 'ok',
      app: 'Shameela Library'
    })
  }

  if (pathname === '/api/mcp/tools' && req.method === 'GET') {
    try {
      const result = await withMcpClient(client => client.listTools())

      return res.status(200).json({
        connected: true,
        toolCount: result.tools.length,
        tools: result.tools
      })
    } catch (error) {
      return res.status(502).json({
        connected: false,
        error: String(error)
      })
    }
  }

  return res.status(404).json({
    error: 'API tidak ditemukan.'
  })
}
