import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const MCP_URL = process.env.SHAMELA_MCP_URL || 'https://mcp.shamela.ws'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method tidak diizinkan.' })
  }

  const client = new Client({
    name: 'shameela-library',
    version: '1.0.0'
  })

  try {
    const transport = new StreamableHTTPClientTransport(new URL(MCP_URL))
    await client.connect(transport)

    const result = await client.listTools()

    await client.close()

    return res.status(200).json({
      connected: true,
      toolCount: result.tools.length,
      tools: result.tools
    })
  } catch (error) {
    try {
      await client.close()
    } catch {}

    return res.status(502).json({
      connected: false,
      error: String(error)
    })
  }
}
