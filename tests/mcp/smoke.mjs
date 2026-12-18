/* MCP smoke test — connects like Claude does and calls every tool.

   Run against local dev:   node tests/mcp/smoke.mjs
   Run against a deploy:    MCP_URL=https://<preview-url>/api/mcp node tests/mcp/smoke.mjs
*/
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = new URL(process.env.MCP_URL ?? "http://localhost:3000/api/mcp");
const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(url));

const { tools } = await client.listTools();
console.log(`Connected to ${url} — ${tools.length} tools: ${tools.map((t) => t.name).join(", ")}`);

const calls = [
  ["get_profile", {}],
  ["get_experience", {}],
  ["get_experience", { company: "Octoze" }],
  ["get_skills", {}],
  ["get_services", { type: "freelance" }],
  ["get_projects", {}],
  ["get_credentials", {}],
  ["get_contact", {}],
  ["search_portfolio", { query: "Power BI" }],
  ["search_portfolio", { query: "zzqqxx" }], // expected: isError
];

let failed = 0;
for (const [name, args] of calls) {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content?.[0]?.text ?? "";
  const expectError = args.query === "zzqqxx";
  const ok = expectError ? res.isError === true : !res.isError && text.length > 2;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${JSON.stringify(args)} → ${text.length} chars`);
}

// Privacy check: the form key and phone must never be exposed.
const all = await Promise.all(tools.map((t) => client.callTool({ name: t.name, arguments: t.name === "search_portfolio" ? { query: "a" } : {} })));
const dump = JSON.stringify(all);
for (const secret of ["web3forms", "4eb5794c", "9944979507"]) {
  if (dump.includes(secret)) { failed++; console.log(`FAIL  leaked: ${secret}`); }
}

await client.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
