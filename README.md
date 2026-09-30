# Agent Interface Protocol (AIP)

AIP lets a web page describe its live state and actions to AI agents. Agents discover them, read them, and invoke actions over HTTP. Each action runs through the same handler the page's own buttons use, in the human's open browser tab.

## Repository

| Path | What |
|---|---|
| [`packages/aip`](packages/aip) | The library, the `agent-interface-protocol` package: protocol types, React bindings, vanilla client, server bridge, Vite plugin |
| [`examples/demo`](examples/demo) | Approval control panel and shopping store built on the library, plus the AIP-vs-browser benchmark |
| [`website`](website) | The documentation site (Mintlify) |
| [`media`](media) | The launch video and the scripts that render it |

## Quick start

Node.js 22:

```sh
npm install
npm run dev     # demo at http://localhost:5173 — open /control-panel or /store
npm test        # library + demo tests
npm run docs    # docs at http://localhost:3000
```

## Using the library

```tsx
import { AgentInterfaceProvider, useAgentAction, useAgentState } from "agent-interface-protocol/react";
import { createBridge, createDiscovery, createMemoryStorage } from "agent-interface-protocol/server";
import { agentInterfacePlugin } from "agent-interface-protocol/vite";
```

See the docs' [React guide](website/develop/react.mdx). The package isn't published to npm yet.
