/* ===================================================================
   /api/mcp — the WEB DOOR to the MCP server.

   LEARNING NOTES
   --------------
   MCP clients (Claude, MCP Inspector) talk to this URL using
   "Streamable HTTP": they POST JSON-RPC messages like
     { "method": "tools/list" }  or  { "method": "tools/call", ... }
   and get JSON back.

   Flow for every request:
     1. Build a fresh server (with all tools)   → createServer()
     2. Build a fresh transport (the HTTP part) → WebStandard...Transport
     3. Connect them, and let the transport answer the request.

   "Stateless" = nothing is remembered between requests. That's
   simple and fits Vercel, where each request may run on a new machine.
=================================================================== */

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createServer } from "@/lib/mcp/server";

// Always run on demand; never cache MCP answers at build time.
export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // undefined = stateless mode
    enableJsonResponse: true, // plain JSON replies instead of a stream
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

// The MCP spec uses POST for messages. GET and DELETE are part of the
// spec too; in stateless mode the transport answers them with a
// polite "not supported", which is what clients expect.
export const POST = handle;
export const GET = handle;
export const DELETE = handle;
