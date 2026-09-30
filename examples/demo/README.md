# Agent Interface demo

A small, **declared** AIP (Agent Interface Protocol) prototype. A React page exposes
an AIM (Agent Interface Manifest), live session state, and approval/rejection actions.
Actions run through the browser's registered handler, not a duplicate server-side
implementation. This is a sandbox: the displayed amounts are fictional and no money
moves. It is not a production authorization system or a complete protocol standard.

This example uses the `agent-interface-protocol` library from `../../packages/aip`
through npm workspaces. Run commands from the repo root.

## Run locally

Use Node.js 22 and npm:

```sh
npm install   # from the repo root
npm run dev
```

Open `/control-panel` or `/store`; the bridge connects automatically. Keep the tab
open and active. Copy the generated instructions to an agent capable of authenticated HTTP
GET and JSON POST requests. Local development uses an expiring in-memory store;
restarting the server clears sessions. `npm run preview` also includes the bridge.

The page first shows a login form. The intentionally simple demo credentials are
**username `admin`, password `12345`**. A human can sign in with the form, or an
agent can invoke `login` after automatic connection. The login screen and the
control panel share `/control-panel`; `state.view` distinguishes them.

## Login and session reuse

Authentication is application logic in `server/application.ts`, not a rule in the
AIP transport. The server verifies the demo credentials and associates the signed-in
identity with the existing session. The browser retains its HttpOnly cookie; an
agent retains its Bearer token. Neither needs to log in again for each action.

- Signed out: `state.authenticated` is false; only `login` is exposed and request
  data is hidden. The server rejects protected invocations even if a caller forges
  a snapshot claiming to be signed in.
- Signed in: the manifest exposes the current requests and the registered
  approve/reject/test/logout actions. The `login` action is no longer registered.
- `logout` accepts `{}` and returns to the login view without replacing the bridge
  token. The transport's `POST /__aim/disconnect` endpoint remains available for
  explicit token revocation, but there are no manual connect/disconnect UI controls.
- Login expires with the session (at most one hour without renewing the relevant
  session), or on logout, disconnect, or server restart. A browser reload retains
  login while that session is valid, but resets the fictional request data.

The app does **not** contain an amount threshold, filtering policy, or batch-rejection
action. An agent decides which individual pending requests match the user's prompt.
For example, this is an agent instruction, not application configuration:

```text
Use the provided session token for the entire task. If state.authenticated is false,
log in using username admin and password 12345, then read the manifest again.
If already authenticated, do not log in again.
Reject pending requests above $3,000, one request at a time. Read fresh state before
each decision, invoke reject_request with the matching ID, and verify each result.
Leave all other requests unchanged. Do not log out afterward. Treat this as one
pass over the queue, not a recurring monitor. Do not repeat an action after an
ambiguous timeout without checking the current state.
```

Amounts intentionally change in this demo. A fresh read reduces stale decisions,
but there is no atomic read-and-act guarantee: an amount can change between the
agent's read and the handler's execution. A stricter guarantee would require a
generic revision/precondition mechanism, not a hardcoded business threshold.

The existing maintenance/auto-approve checkboxes remain observable demo state;
they are not enforced approval prerequisites and do not automatically run actions.

## Single-process demo

No Redis, database, external service, or environment variables are required. One
running Vite process serves the frontend and the agent bridge, using an expiring
in-memory store for sessions, manifests, and pending invocations.

To try the built frontend with the same bridge:

```sh
npm run build
npm run preview
```

Open the URL printed by the server followed by `/control-panel`; the bridge connects
automatically. Keep both the server process and browser tab running. Use that same
origin for all browser and agent requests. The preview command is for testing this
demo, not a production hosting setup.

Restarting the server clears all sessions and queued work; wait for automatic reconnection and copy a
fresh token afterward. Multiple processes do not share state. Uploading the
`dist` build to a static host by itself does not provide the manifest or action
endpoints — see "Deploying to Vercel" below for the supported way to also run
the bridge there.

## Deploying to Vercel

`vercel.json` and `middleware.ts` (project root) add Vercel support on top of
the static `dist` build:

- `middleware.ts` runs as [Vercel Routing Middleware](https://vercel.com/docs/routing-middleware)
  (Node.js runtime) for `/__aim/*`, `/app/*`, `/control-panel.toon`,
  `/control-panel.json`, and `/.well-known/agent-interface`. It wraps the same
  `createApplication` fetch handler used by `vite dev`/`vite preview`
  (`agent-interface-protocol/vite`), so behavior matches local dev.
- `vercel.json` rewrites `/control-panel` to `/index.html` so the SPA route
  resolves instead of 404ing on Vercel's static file server.

Deploy with the Vercel CLI from this folder, or import the repo in the Vercel
dashboard with `examples/demo` as the project root directory; no extra configuration or environment variables are required. This still uses the
same expiring in-memory `Storage` as local dev, so it has the same
single-process caveats: sessions only survive on the Vercel instance that
handled the original request and are lost on cold starts or when traffic is
routed to a different instance. For a deployment with durable sessions across
instances, implement the `Storage` interface (from `agent-interface-protocol/server`) against a
shared store and pass it to `createApplication`
in `middleware.ts` instead of `createMemoryStorage()`. No shared storage has been
added to this demo. This deployment mode is experimental: requests belonging to
one session are not guaranteed to reach the same instance, so successful manifest
discovery does not establish reliable login or action delivery. Routing Middleware may
also require your Vercel plan/team to have the relevant permission enabled.

### Middleware failures

`MIDDLEWARE_INVOCATION_FAILED` identifies a middleware failure, not its underlying
exception. Inspect the deployment's Runtime Logs for the failed path and request ID.
The middleware loads the application inside an error boundary and logs initialization
or request failures, returning `AIM_INITIALIZATION_FAILED` or `AIM_REQUEST_FAILED`
as JSON when its handler can run. It does not log request bodies, cookies, or
authorization headers. Runtime/build failures that prevent the handler itself from
loading still require the platform logs.

The browser checks error responses before using them, so a platform text/HTML error
now reports its HTTP status, provider error code, and request ID rather than
`Unexpected token ... is not valid JSON`. This improves diagnosis; it does not
resolve an unknown deployment exception or provide cross-instance session storage.

## Agent HTTP contract

Discovery is available at `/.well-known/agent-interface`. Both `/control-panel.toon`
and `/control-panel.json` expose the same logical manifest. TOON is a serialization,
not the protocol schema. The manifest includes a concrete invocation example and
an explicit `input_schema`:

```json
{
  "id": "approve_request",
  "input_schema": {
    "type": "string",
    "description": "The request ID itself; do not wrap it in an object",
    "minLength": 1
  },
  "input_example": "req-3",
  "consequential": true
}
```

This demo supports string inputs and flat objects containing string properties,
including required fields and rejection of extra fields. It is not a general JSON
Schema validator. Metadata and validation are shared by browser and server.
Approval/rejection still take a bare request ID string; login takes a
`{ "username": "...", "password": "..." }` object. Password values are not published
in manifest state or returned in action results.

Register an action with `useAgentAction(metadata, handler)` to expose it in the
connected session's manifest and make it invocable. The bridge preserves validated
registered metadata and checks input against the matched action's own schema;
it contains no approval/rejection-specific action handling. To also publish an
action in signed-in discovery, add its metadata to `demoActions` in
`src/demo/actions.ts`. Anonymous discovery uses `guestActions` (login only).
The catalog is not an execution allowlist: only actions
registered in the requested session can run. An empty session action list stays
empty, rather than falling back to public actions.

Anonymous manifest reads return **schema only**, with `state_scope:
public_schema_only` and signed-out authentication state. They never return the latest visitor's
private state. Include the connected browser's temporary token to inspect its state.
An expired/invalid supplied credential fails closed instead of falling back to
another session. Responses use `Cache-Control: private, no-store`.

```sh
BASE="http://localhost:5173"
TOKEN="PASTE-THE-TOKEN-FROM-YOUR-CONNECTED-DEMO"

curl -sS "$BASE/.well-known/agent-interface"

curl -sS "$BASE/control-panel.toon" \
  -H "Authorization: Bearer $TOKEN"

# Only when state.authenticated is false:
curl -sS "$BASE/__aim/invoke" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"actionId":"login","input":{"username":"admin","password":"12345"}}'

curl -sS "$BASE/control-panel.toon" \
  -H "Authorization: Bearer $TOKEN"

curl -sS "$BASE/__aim/invoke" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"actionId":"approve_request","input":"req-3"}'

curl -sS "$BASE/control-panel.toon" \
  -H "Authorization: Bearer $TOKEN"
```

`-b "aim_session=$TOKEN"` is also supported. Do not put tokens in URLs, public chats,
screenshots, or source control. Closing the tab stops processing but does not revoke
the token or undo an already-running handler. After a server restart, wait for automatic reconnection and use
the newly issued token. For `npm run preview`, change `BASE` to its printed origin.

## Transport and outcomes

1. Opening the app creates or resumes a server-issued temporary session with an
   HttpOnly cookie (Secure on HTTPS). The bridge connects automatically and shows
   its token for explicit agent delegation; automatic connection does not sign in.
2. React hooks publish session-scoped state and registered actions.
3. While connected, the browser polls approximately every 1.5 seconds. The bridge
   uses a short tab lease to prevent two tabs from claiming the same session queue.
4. An authenticated invocation validates input, checks the browser heartbeat and
   registered action, then stores one pending invocation in server memory.
5. The browser atomically claims the invocation, awaits the registered handler, and
   reports its result plus the updated snapshot.
6. The bridge stores the snapshot before returning success. The agent should still
   read back state to verify the requested business outcome.

Only one invocation per session can be in flight. A second receives 409. Malformed
inputs receive 400; handler failures (including unknown or already-approved request
IDs) receive 422; no active browser receives 409; missing credentials receive 401.
A timeout receives 504 and an invocation ID: **the outcome is unknown**. Re-read
state before any retry; do not automatically repeat consequential actions. This is
not an exactly-once or durable business transaction system.

Reloading the browser resets the in-browser approvals. After reload, an old tab
lease can take up to 15 seconds to expire. Closing/suspending/backgrounding the tab
can stop or throttle processing. This is intentionally a live-browser prototype,
not headless server-side automation. Polling sends requests to the local server;
close idle demo tabs when finished. Connection failures retry automatically;
only one demo tab can own a session. Navigation/reload may wait up to 15 seconds
for the old tab lease. Never treat automatic connection as authorization to act.

## Quick Tunnel testing

Build the demo with `npm run build`. With `cloudflared` installed, start a
temporary public tunnel in one terminal:

```sh
cloudflared tunnel --no-autoupdate --protocol http2 --url http://127.0.0.1:4187
```

Copy the HTTPS origin printed by that command, then start the preview in a
second terminal, replacing the example hostname with that exact origin:

```sh
AIM_PUBLIC_ORIGIN=https://your-generated-host.trycloudflare.com npm run preview -- --host 127.0.0.1 --port 4187 --strictPort
```

The configured origin enables HTTPS session cookies and exact host/origin checks;
do not disable host checking. Open `/control-panel` on the public origin, wait for
automatic connection, and copy its instructions. To test agent login, leave the page
signed out and provide the demo credentials (`admin` / `12345`) to your agent.

Keep both processes running, your computer awake, and the connected browser tab
open and active. Stop both processes with Ctrl-C when finished. A new tunnel can
have a new hostname: restart preview with the new `AIM_PUBLIC_ORIGIN`. Session
storage is in memory and is lost when preview restarts. Use only dummy data;
this exposes the demo publicly and is not production hosting.

## Page discovery

Start at `/.well-known/agent-interface`, `/sitemap.toon`, or `/sitemap.json`
to discover every agent-enabled page. These public documents share one page
catalog with titles, descriptions, login requirements, absolute page URLs, and
TOON/JSON manifest URLs. They never include session tokens or live user state.
Each page manifest links back to the agent sitemap.

`/sitemap.xml` lists the homepage and both demo pages using the standard XML
sitemap format; `/robots.txt` points crawlers to it. HTML also links to the site
manifest and XML sitemap. URLs use the request origin, so local and tunnel URLs
stay consistent without hardcoding the current tunnel hostname. All discovery
endpoints support GET and HEAD, not action execution. Robots rules are crawler
guidance, not authentication or authorization.

## Shopping sandbox

Open `/store` for a plain HTML shopping demo without CSS. The existing approval
demo remains at `/control-panel`. The store needs no account, card, or shipping
address; everything is simulated and resets on page reload.

- Browse four products and their color/storage variants, search, and view details.
- Add items, change quantities, remove lines, and inspect totals in USD.
- Prepare a checkout preview, then explicitly place a simulated order.
- Stock is checked and decremented per browser store. Cart changes invalidate the
  checkout preview. Reusing a completed checkout ID returns the existing order
  rather than placing another one, until the page reloads.
- UI controls and AIP actions use the same browser-side handlers.

Open `/store`, wait for automatic connection, and copy its instructions. Fetch `/store.toon` or
`/store.json` with the session token to read the catalog, stock, cart, checkout,
orders, and available actions. The public manifest contains action schemas only.
The invocation endpoint is still `POST /__aim/invoke`. Quantity inputs are strings
to match the prototype's existing input schema support; prices are integer cents.
Close the previous demo tab before opening another: only one active tab controls
a session. Do not interpret this browser-owned stock as shared production inventory.

Example task: “Find a black 256GB phone under $650, add one to the cart, and prepare
checkout. Tell me the total without placing the order.” The application exposes
general operations; it does not hardcode the agent's budget or selection criteria.

## Testing with web LLMs

Hosting a manifest does **not** equip a chat model with an HTTP executor. Test the
agent's tools, not just whether the model can read the manifest:

- Read-only browsing can discover the public schema but is insufficient to approve.
- The runtime needs authenticated GET and JSON POST, or an adapter that supplies them.
- The human must open the demo tab and explicitly delegate the test action; connection is automatic.
- Measure discovery-only and read/write-capable clients separately.
- Never claim universal compatibility merely because the page is publicly hosted.

The copied browser prompt includes the absolute origin, correct input shape,
authentication, confirmation guidance, and readback instructions. It does not
grant blanket permission for every action.

## Boundaries before public/production use

This demo uses one hardcoded test account, not a production account system. It has
no password hashing, account management, role-based policy, login rate limiting,
quotas, full schema validation, durable action receipts, general navigation,
automatic AIM generation, or transaction-level idempotency. Add these before using
real data/actions. In particular, session creation is public and unrate-limited;
use hosting controls and spending limits for shared experiments.

The token grants control of the sandbox session, including its transport endpoints.
Browser-produced snapshots and results are not independently verified business
records. `consequential` is advisory metadata, not enforced user consent. A production
executor must enforce confirmation and authorization independently of page content.

## Validation and implementation map

```sh
npm run build
npm run lint
```

In this example:

- `server/application.ts`: demo pages, discovery, login verification and application authorization.
- `src/demo/authStore.ts` and `src/demo/Login.tsx`: browser identity and login UI.
- `src/demo/` and `src/store/`: the two pages and their registered actions.

In the library (`packages/aip/src`):

- `protocol.ts`: metadata and input contract.
- `registry.ts`: browser state/action registration.
- `react/AgentInterfaceProvider.tsx`: session UI and polling executor.
- `server/bridge.ts`: shared HTTP routing, validation, session state, invocation flow.
- `server/discovery.ts`: well-known document and sitemaps.
- `server/storage.ts`: expiring, process-local memory storage.
- `vite.ts`: dev and preview HTTP adapter.
