import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function mcp(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(root, "mcp/server.mjs")], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (err += chunk));
    child.on("error", reject);
    child.on("close", () => {
      try { resolve(out.trim().split("\n").map((line) => JSON.parse(line))); }
      catch { reject(new Error(err || out)); }
    });
    for (const message of messages) child.stdin.write(JSON.stringify(message) + "\n");
    child.stdin.end();
  });
}

test("MCP server initializes, lists tools and classifies over stdio", async () => {
  const replies = await mcp([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "classify_device", arguments: { text: "Home-use blood glucose meter with test strips" } } },
    { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_precheck_state", arguments: {} } }
  ]);
  assert.equal(replies.length, 4);
  assert.equal(replies[0].result.serverInfo.name, "devicepath");
  assert.deepEqual(replies[1].result.tools.map((tool) => tool.name), ["classify_device", "get_precheck_state"]);
  assert.equal(replies[2].result.structuredContent.band, "II");
  assert.equal(replies[2].result.structuredContent.category.code, "22-02-02");
  assert.equal(replies[3].result.structuredContent.hasResult, true);
});
