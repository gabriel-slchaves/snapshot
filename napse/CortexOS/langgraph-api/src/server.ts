import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { Request, Response } from "express";
import * as z from "zod/v4";

import { runCortexOS } from "./agent.js";

const app = createMcpExpressApp();
const port = Number(process.env.PORT ?? 8000);

app.get("/ok", (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: "cortexos-langgraph-api",
    runtime: "typescript",
    provider: "openrouter",
    model: process.env.OPENROUTER_MODEL ?? "openai/gpt-oss-20b:free",
    openrouter_base_url:
      process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    has_api_key: Boolean(process.env.OPENROUTER_API_KEY),
  });
});

app.post("/invoke", async (req: Request, res: Response) => {
  const input = typeof req.body?.input === "string" ? req.body.input.trim() : "";

  if (!input) {
    res.status(400).json({ detail: "input must not be empty" });
    return;
  }

  try {
    res.json(await runCortexOS(input));
  } catch (error) {
    res.status(500).json({
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

app.post("/mcp", async (req: Request, res: Response) => {
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("Error handling MCP request:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.get("/mcp", (_req: Request, res: Response) => {
  res.status(405).set("Allow", "POST").json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed." },
    id: null,
  });
});

app.delete("/mcp", (_req: Request, res: Response) => {
  res.status(405).set("Allow", "POST").json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed." },
    id: null,
  });
});

function createMcpServer() {
  const server = new McpServer({
    name: "cortexos-langgraph",
    version: "0.1.0",
  });

  server.registerTool(
    "organize_idea",
    {
      title: "Organize cortexOS Input",
      description:
        "Classify and structure a raw cortexOS input into a vault target, summary, connections, and next steps.",
      inputSchema: {
        input: z.string().min(1).describe("Raw text, idea, task, project, note, or resource."),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
      },
    },
    async ({ input }) => {
      const output = await runCortexOS(input);
      return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: { ...output },
      };
    },
  );

  return server;
}

const httpServer = app.listen(port, "0.0.0.0", () => {
  console.log(`cortexOS LangGraph TypeScript API listening on ${port}`);
});

process.on("SIGINT", () => {
  httpServer.close(() => {
    process.exit(0);
  });
});
