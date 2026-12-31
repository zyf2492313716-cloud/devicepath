#!/usr/bin/env node
// DevicePath MCP facade over stdio. Reuses the same read-only bridge actions the
// website publishes to peer agents, so MCP clients and peer sites get one contract.
import { createInterface } from "node:readline";
import { registerActions } from "../bridge/bridge-actions.js";

const actions = [];
registerActions({ register: (action) => actions.push(action) });
const byName = new Map(actions.map((action) => [action.name, action]));
const SERVER = { name: "devicepath", version: "1.0.0" };
const PROTOCOL = "2024-11-05";

function toolList() {
  return {
    tools: actions.map((action) => ({
      name: action.name,
      description: action.description,
      inputSchema: action.inputSchema
    }))
  };
}

function textResult(action, args) {
  const result = action.execute(args || {});
  const lines = [];
  if (result.ok === false) {
    lines.push(`Error: ${result.error}`);
  } else if (action.name === "classify_device") {
    lines.push(`First pass: ${result.bandLabel}`);
    if (result.category) lines.push(`Closest catalogue entry: ${result.category.code} ${result.category.name}`);
    lines.push(`Confidence: ${result.confidence}`);
    lines.push(result.reason);
    if (result.claimRisk) lines.push(`Claim risk: ${result.claimRisk}`);
    lines.push("", "First dossier items:");
    (result.gaps || []).forEach((gap, i) => lines.push(`${i + 1}. ${gap}`));
    lines.push("", "Not a regulatory opinion.");
  } else {
    lines.push(JSON.stringify(result, null, 2));
  }
  return { content: [{ type: "text", text: lines.join("\n") }], structuredContent: result };
}

function handle(message) {
  const { id, method, params } = message;
  if (method === "initialize") {
    return { protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: SERVER };
  }
  if (method === "notifications/initialized" || method && method.startsWith("notifications/")) return null;
  if (method === "ping") return {};
  if (method === "tools/list") return toolList();
  if (method === "tools/call") {
    const name = params && params.name;
    const action = byName.get(name);
    if (!action) throw new Error(`Unknown tool: ${name}`);
    return textResult(action, params.arguments || {});
  }
  if (method === "resources/list") return { resources: [] };
  if (method === "prompts/list") return { prompts: [] };
  throw new Error(`Method not found: ${method}`);
}

const rl = createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let message;
  try { message = JSON.parse(trimmed); } catch { return; }
  const id = message.id;
  try {
    const result = handle(message);
    if (result !== null && id !== undefined) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n");
  } catch (error) {
    if (id !== undefined) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32601, message: error.message } }) + "\n");
  }
});
