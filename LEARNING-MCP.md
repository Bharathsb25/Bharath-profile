# Learning MCP with this portfolio

Branch: `learn/mcp` · Stage 1 of 3 (read-only tools)

## 1. What is MCP?

**MCP (Model Context Protocol)** is a standard way to give an AI tools it can call.
Without MCP, Claude only knows what is in the chat. With your MCP connected, Claude can
ask your website for facts: "call `get_experience`" → gets your real work history.

Think of it like a waiter (Claude) and a kitchen (your server):
the **menu** is the tool list, an **order** is a tool call, and the **dish** is the result.

## 2. The files

| File | Job |
|---|---|
| `src/lib/mcp/server.ts` | The kitchen: defines the 8 tools |
| `src/app/api/mcp/route.ts` | The front door: turns web requests into MCP calls |
| `tests/mcp/smoke.mjs` | A test client that behaves like Claude |

## 3. Anatomy of a tool

From `server.ts`:

```ts
server.registerTool(
  "get_experience",                       // name: what Claude calls
  {
    title: "Get work experience",         // label people see
    description: "Get Bharath's work...", // Claude READS this to pick the tool
    inputSchema: {                        // arguments, checked by Zod
      company: z.string().optional().describe("Part of a company name..."),
    },
    annotations: { readOnlyHint: true },  // "safe, changes nothing"
  },
  async ({ company }) => { ... }          // handler: runs and returns data
);
```

**Key lesson:** the description matters more than the code. Claude never sees your code,
only the name, description and schema. Vague description = Claude picks the wrong tool.

## 4. Input types used here

| Tool | Input | Concept |
|---|---|---|
| `get_profile` | none | Simplest tool |
| `get_experience` | `company` (optional) | Optional filter |
| `get_services` | `type`: consulting / freelance / business | `z.enum` = fixed choices |
| `search_portfolio` | `query` (required), `limit` (default 15) | Required input, defaults, limits |

## 5. How a request travels

```
Claude ──POST /api/mcp──▶ route.ts ──▶ transport ──▶ server.ts tool ──▶ src/data/profile.ts
   ◀────────────── JSON result ◀──────────────────────────┘
```

Messages are **JSON-RPC**. Two you'll see most:

- `tools/list` → "what's on the menu?"
- `tools/call` with `{ name, arguments }` → "run this tool"

Try it yourself (with `npm run dev` running):

```bash
curl -s -X POST localhost:3000/api/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_contact","arguments":{}}}'
```

## 6. Design choices (and why)

- **Stateless:** a new server per request. Simple, and fits Vercel's serverless functions.
- **Reads the same data as the website:** edit `src/data/profile.ts` once and both update.
- **Privacy by picking fields:** the form key and phone number are never returned. The test checks this.
- **Errors as results:** `search_portfolio` returns `isError: true` with a hint, so Claude can retry with another word.

## 7. Test it

1. **Smoke test:** `npm run dev`, then `node tests/mcp/smoke.mjs`
2. **MCP Inspector (visual):** `npx @modelcontextprotocol/inspector` → Transport "Streamable HTTP" → URL `http://localhost:3000/api/mcp` → Connect → Tools tab
3. **Real Claude:** Settings → Connectors → Add custom connector → paste the Vercel preview URL + `/api/mcp`. Then ask: *"Using my portfolio connector, what certifications does Bharath have?"*

> Vercel previews may be behind Vercel Authentication. If Claude can't connect to the preview URL, test with the Inspector locally, or turn off preview protection for this project.

## 8. Next stages

- **Stage 2:** Resources (your CV as a readable file) and Prompts (a `/pitch-me` slash command)
- **Stage 3:** Write tools (`add_certification`) behind a secret key, saving to a test branch only
