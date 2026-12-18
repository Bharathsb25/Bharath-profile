/* ===================================================================
   MCP SERVER — the "brain" of Bharath's portfolio MCP.

   LEARNING NOTES
   --------------
   An MCP server is a list of TOOLS that an AI (like Claude) can call.
   Each tool has 4 parts:
     1. name         → what Claude calls it, e.g. "get_skills"
     2. description  → plain English. Claude READS THIS to decide when
                       to use the tool, so write it for the AI.
     3. inputSchema  → what arguments the tool accepts (checked by Zod)
     4. handler      → the function that runs and returns the answer

   Every tool here is READ-ONLY: it only reads from src/data/*.ts,
   the same files the website pages use. Change the data file, and
   both the website and the MCP update together.

   This file does not know about HTTP. The route file
   (src/app/api/mcp/route.ts) handles the web part.
=================================================================== */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  profile,
  highlights,
  skillGroups,
  toolsAndTech,
  services,
  freelance,
  aiEdge,
  experience,
  featuredProject,
  education,
  certifications,
  training,
  awards,
  languages,
  blogUrl,
  publications,
} from "@/data/profile";
import { samples } from "@/data/samples";
import { businessCopy } from "@/data/businessCopy";

const SITE = "https://bharath-profile.vercel.app";

/* -------------------------------------------------------------------
   Helper: MCP tools return a list of "content" blocks. The simplest
   block is { type: "text", text: "..." }. We send JSON as text, which
   Claude reads easily.
------------------------------------------------------------------- */
function asJson(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

/* -------------------------------------------------------------------
   Annotations: hints that tell Claude (and the user) what a tool does.
   readOnlyHint: true  → "this never changes anything", so it's safe.
   openWorldHint: false → "it only touches this site's own data".
------------------------------------------------------------------- */
const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

/* -------------------------------------------------------------------
   Public profile. We pick fields on purpose, so private things
   (the form key, the phone number) never leave through the MCP.
------------------------------------------------------------------- */
const publicProfile = {
  name: profile.name,
  title: profile.title,
  tagline: profile.tagline,
  summary: profile.summary,
  availability: profile.availability,
  location: profile.location,
  languages,
  highlights,
  website: SITE,
};

/* Everything the search tool can look through, labelled by section. */
function searchableSections(): Record<string, unknown> {
  return {
    profile: publicProfile,
    experience,
    skills: { skillGroups, toolsAndTech },
    services,
    freelance,
    aiEdge,
    featuredProject,
    samples,
    education,
    certifications,
    training,
    awards,
    publications,
  };
}

/** Collect every string inside a value (objects, arrays, nested). */
function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}

/* ===================================================================
   createServer() builds a fresh MCP server with all tools attached.
   The route calls it once per request (this is "stateless" mode:
   simple, and a good fit for Vercel's serverless functions).
=================================================================== */
export function createServer(): McpServer {
  const server = new McpServer(
    { name: "bharath-portfolio", version: "0.1.0" },
    {
      // "instructions" is shown to Claude when it connects: a short
      // guide to the whole server.
      instructions:
        "Read-only facts about Bharath Sathiskumar, an Implementation Specialist " +
        "(SaaS delivery, ERP/CRM implementation, testing, automation). Use the get_* " +
        "tools for a known section, or search_portfolio for a keyword. Data comes " +
        `from ${SITE}.`,
    },
  );

  // ---- Tool 1: profile ---------------------------------------------
  // No inputs. inputSchema is left out, so Claude sends no arguments.
  server.registerTool(
    "get_profile",
    {
      title: "Get profile",
      description:
        "Get Bharath's headline, summary, availability, location, languages and key highlights. Start here for 'who is Bharath?'.",
      annotations: READ_ONLY,
    },
    async () => asJson(publicProfile),
  );

  // ---- Tool 2: experience (with an OPTIONAL input) -------------------
  // inputSchema is a set of Zod fields. .optional() means Claude may
  // leave it out. .describe() tells Claude what to put there.
  server.registerTool(
    "get_experience",
    {
      title: "Get work experience",
      description:
        "Get Bharath's work history: company, role, dates and achievements. Optionally filter by company name.",
      inputSchema: {
        company: z
          .string()
          .optional()
          .describe("Part of a company name to filter by, e.g. 'Octoze'"),
      },
      annotations: READ_ONLY,
    },
    async ({ company }) => {
      const list = company
        ? experience.filter((job) =>
            JSON.stringify(job).toLowerCase().includes(company.toLowerCase()),
          )
        : experience;
      return asJson(list);
    },
  );

  // ---- Tool 3: skills ----------------------------------------------
  server.registerTool(
    "get_skills",
    {
      title: "Get skills",
      description:
        "Get Bharath's skills grouped by area (AI & automation, implementation, testing, etc.) and the tools and platforms he has used.",
      annotations: READ_ONLY,
    },
    async () => asJson({ skillGroups, toolsAndTech, aiEdge }),
  );

  // ---- Tool 4: services (input with a fixed list of choices) ---------
  // z.enum([...]) limits Claude to these exact values.
  server.registerTool(
    "get_services",
    {
      title: "Get services and packages",
      description:
        "Get what Bharath offers clients. 'consulting' = implementation and automation services, 'freelance' = freelance packages and process, 'business' = website packages for small businesses. Leave out 'type' to get all three.",
      inputSchema: {
        type: z
          .enum(["consulting", "freelance", "business"])
          .optional()
          .describe("Which kind of service to return"),
      },
      annotations: READ_ONLY,
    },
    async ({ type }) => {
      const en = businessCopy.en;
      const all = {
        consulting: services,
        freelance,
        business: { websites: en.websites, categories: en.categories },
      };
      return asJson(type ? all[type] : all);
    },
  );

  // ---- Tool 5: projects ----------------------------------------------
  server.registerTool(
    "get_projects",
    {
      title: "Get projects and work samples",
      description:
        "Get Bharath's featured project (problem, approach, outcomes) and his published work samples with links.",
      annotations: READ_ONLY,
    },
    async () =>
      asJson({
        featuredProject,
        samples: samples.map((s) => ({
          title: s.title,
          company: s.company,
          date: s.date,
          kind: s.kind,
          summary: s.summary,
          covers: s.covers,
          url: `${SITE}/samples/${s.slug}`,
        })),
      }),
  );

  // ---- Tool 6: credentials -------------------------------------------
  server.registerTool(
    "get_credentials",
    {
      title: "Get education and certifications",
      description:
        "Get Bharath's education, certifications, training, awards and publications.",
      annotations: READ_ONLY,
    },
    async () =>
      asJson({ education, certifications, training, awards, publications }),
  );

  // ---- Tool 7: contact -----------------------------------------------
  server.registerTool(
    "get_contact",
    {
      title: "Get contact details",
      description:
        "Get how to reach Bharath: email, LinkedIn, website, blog and his contact page.",
      annotations: READ_ONLY,
    },
    async () =>
      asJson({
        email: profile.email,
        linkedin: profile.linkedin,
        website: SITE,
        contactPage: `${SITE}/#contact`,
        freelancePage: `${SITE}/freelance`,
        blog: blogUrl,
      }),
  );

  // ---- Tool 8: search (REQUIRED input) -------------------------------
  // No .optional() here, so Claude must send a query.
  server.registerTool(
    "search_portfolio",
    {
      title: "Search portfolio",
      description:
        "Search all of Bharath's portfolio for a keyword (e.g. 'Power BI', 'LeadSquared', 'UAT') and get the matching sentences with the section they come from.",
      inputSchema: {
        query: z.string().min(2).describe("Word or phrase to look for"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(15)
          .describe("Maximum number of matches to return"),
      },
      annotations: READ_ONLY,
    },
    async ({ query, limit }) => {
      const q = query.toLowerCase();
      const matches: { section: string; text: string }[] = [];
      for (const [section, data] of Object.entries(searchableSections())) {
        for (const text of collectStrings(data)) {
          if (text.toLowerCase().includes(q)) matches.push({ section, text });
        }
      }
      // Errors are returned as normal results with isError: true, so
      // Claude can read the message and try again.
      if (matches.length === 0) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `No matches for "${query}". Try a shorter or different word.`,
            },
          ],
        };
      }
      return asJson({ total: matches.length, matches: matches.slice(0, limit) });
    },
  );

  return server;
}
