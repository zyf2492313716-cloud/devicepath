# External model client run over the MCP server

On 2026-12-31, an OpenDev model (`gpt-6.3-astra`) acted as a client that had never seen DevicePath's page. It received only the two tool definitions emitted by `mcp/server.mjs` (`tools/list`) and this user request:

> What NMPA class would a home-use blood glucose meter get, and what should I file first?

The model called `classify_device` with the text "Home-use blood glucose meter for measuring blood glucose at home. What NMPA class would it get, and what should I file first?". The server executed the same action the website bridge exposes and returned Class II · registration, catalogue 22-02-02 血糖及血糖相关参数分析仪器, medium confidence, claim risk none flagged, and the dossier list. The model then wrote a Class II answer with code 22-02-02, registration pathway, and product technical requirements plus a type-test report as the first filing items; it closed by calling the result a first-pass assessment, not a regulatory opinion.

Raw transcript: [`external_client_run.json`](external_client_run.json). This shows a separate model client discovering and calling the published MCP tools. It is not a third-party website or a human reviewer.
