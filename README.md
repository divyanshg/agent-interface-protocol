# Agent Interface Protocol (AIP)

> Let web pages tell AI agents what they show and what they can do, so agents call typed actions instead of screenshotting and guessing where to click.

![Version](https://img.shields.io/badge/version-0.1--demo-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

Today, an agent that wants to use a website drives a browser: it takes screenshots, guesses which button is which, clicks, and hopes the layout didn't change. AIP replaces that with a contract. The page publishes an **Agent Interface Manifest** listing its live **state** and the **actions** it accepts, each with an input schema. The agent reads the manifest and invokes actions over plain HTTP.

Every action runs through **the same handler the page's own buttons use, in the human's open browser tab**. There is no parallel agent API to maintain, and the human can watch every change happen live.

## How it looks to an agent

```bash
# 1. Discover
curl https://example.com/.well-known/agent-interface

# 2. Read the live manifest (state + actions)
curl https://example.com/store.toon -H "Authorization: Bearer $TOKEN"

# 3. Invoke an action
curl https://example.com/__aim/invoke \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"actionId":"add_to_cart","input":{"variantId":"phone-black-256","quantity":"1"}}'
```

## How it looks to a developer

Wrap the app, publish state, and register actions around code you already have:

```tsx
import { AgentInterfaceProvider, useAgentState, useAgentAction } from "agent-interface-protocol/react";

function ControlPanel() {
  const requests = useRequests();
  useAgentState("requests", requests);              // appears live in the manifest

  useAgentAction(
    {
      id: "approve_request",
      description: "Approve one pending request",
      input_schema: { type: "string", minLength: 1 },
      consequential: true,                         // flagged for agents as a real-world effect
    },
    (id: string) => approveRequest(id),            // the same handler the button calls
  );
  // ...
}

export const App = () => (
  <AgentInterfaceProvider pages={["/control-panel"]}>
    <ControlPanel />
  </AgentInterfaceProvider>
);
```

There's no framework requirement: the `vanilla` entry point works with plain HTML.

## Architecture

```mermaid
sequenceDiagram
    participant Agent
    participant Bridge as Bridge (same origin)
    participant Page as Page (human's browser tab)
    Page->>Bridge: sync state + actions, poll (~1.5s heartbeat)
    Agent->>Bridge: GET /page.toon (Bearer token)
    Bridge-->>Agent: manifest: state + actions
    Agent->>Bridge: POST /__aim/invoke {actionId, input}
    Bridge->>Bridge: validate input, queue invocation
    Bridge-->>Page: invocation (on next poll)
    Page->>Page: run the registered handler
    Page->>Bridge: result + new snapshot
    Bridge-->>Agent: 200 {ok, result}
```

- **Actions run in the browser, not on the server.** The bridge never reimplements business logic.
- **The manifest is live.** A signed-out page exposes only `login`; after login it exposes the real actions.
- **One invocation at a time per session.** A concurrent call gets `409`, which keeps ordering predictable.
- **The human stays in the loop.** A session needs a live, visible tab, and closing it stops processing.

## What's in this repo

| Path | What |
|---|---|
| [`packages/aip`](packages/aip) | The library: protocol types and validators, React bindings, vanilla client, server bridge, Vite plugin |
| [`examples/demo`](examples/demo) | An approval control panel and a shopping store built on AIP, plus a [benchmark](examples/demo/benchmark) of AIP vs browser-only automation with headless Claude Code |
| [`website`](website) | Documentation and specification (Mintlify): [manifest schema](website/specification/manifest-schema.mdx), [HTTP](website/specification/http.mdx), [discovery](website/specification/discovery.mdx), [errors](website/specification/errors.mdx) |
| [`landing`](landing) | Landing page |
| [`media`](media) | The launch video and the scripts that render it |

## Quick start

Requires Node.js 22.

```sh
git clone https://github.com/divyanshg/agent-interface-protocol.git
cd agent-interface-protocol
npm install
npm run dev     # demo at http://localhost:5173 (open /control-panel or /store)
npm test        # library + demo tests
npm run docs    # docs at http://localhost:3000
```

Then point any agent at the demo. The page's built-in panel shows the session token and the instructions to paste. See the [quickstart](website/quickstart.mdx).

| Import | Contents |
|---|---|
| `agent-interface-protocol` | Types, validators, agent instructions |
| `agent-interface-protocol/react` | `AgentInterfaceProvider`, `useAgentState`, `useAgentAction`, `useAgentStore` |
| `agent-interface-protocol/vanilla` | `startAgentInterface`, `registry` |
| `agent-interface-protocol/server` | `createBridge`, `createDiscovery`, `createMemoryStorage` |
| `agent-interface-protocol/vite` | `agentInterfacePlugin` for `vite dev` / `vite preview` |

The package isn't on npm yet. Until it is, use the repo as a workspace or copy `packages/aip`.

## Status

AIP is at `0.1-demo`. The reference implementation is a prototype, not a production authorization system. Read [Security](website/security.mdx) before using real data.

## License

[MIT](LICENSE)
