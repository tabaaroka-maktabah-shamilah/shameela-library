# Shameela Library — MCP integration prototype

Mobile-first PWA with manually curated Indonesian subject categories and a backend bridge to the selected endpoint.

## Selected MCP server
`https://mcp.shamela.ws`

The backend uses Streamable HTTP and the MCP TypeScript SDK. It calls `shamela_find` using Arabic keyword phrases. The browser calls the backend; it does not connect directly to MCP.

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Start frontend: `npm run dev`.
4. Start API in another terminal: `npm run server`.
5. Configure a same-origin reverse proxy for `/api` before deployment.

## Current limitations
- Development prototype; not deployed online.
- Live MCP connection has not been end-to-end tested from this generated project.
- Search works best with Arabic phrases; Indonesian-to-Arabic translation is not implemented.
- Home-page book cards are illustrative, not verified catalogue entries.
- Favourites and history are UI placeholders, not persisted yet.
- Production must use HTTPS.

## Android installation
After HTTPS deployment, open in Chrome → menu (⋮) → Install app / Add to Home screen.
