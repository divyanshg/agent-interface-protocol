import { AgentInterfaceProvider, useAgentState } from "agent-interface-protocol/react";
import { ControlPanel } from "./demo/ControlPanel";
import { useEffect } from "react";
import { Login } from "./demo/Login";
import { initializeSession, refreshSession, useAuthStore } from "./demo/authStore";
import { Store } from "./store/Store";

function SessionView() {
  const { authenticated, username, initialized, error } = useAuthStore();
  useAgentState("authenticated", authenticated);
  useAgentState("username", username);
  useAgentState("view", authenticated ? "control_panel" : "login");
  useEffect(() => {
    const timer = setInterval(() => { void refreshSession().catch(() => {}); }, 10000);
    return () => clearInterval(timer);
  }, []);
  if (error) return <div role="alert"><p>{error}</p><button onClick={() => void initializeSession()}>Retry connection</button></div>;
  if (!initialized) return <p role="status">Loading session…</p>;
  return authenticated ? <ControlPanel /> : <Login />;
}

const agentPages = ["/control-panel", "/store"];
const panelStyle = { fontFamily: "sans-serif", maxWidth: 640, margin: "2rem auto", padding: 16, border: "1px solid #ddd" };
const agentInstructions = "This is a sandbox demo; reloading resets its data. Check state.authenticated first. If false, invoke login with the username and password supplied by the user, then re-read the manifest. If true, do not log in again. Reuse the same session token for the entire task. Select pending requests using only the user's requested criteria and the current manifest; invoke approve_request or reject_request with an individual request ID. Amounts can change, so refresh state before each decision and verify the result afterward. Do not repeat completed actions or log out unless requested.";

function App() {
  const isControlPanel = window.location.pathname === "/control-panel";
  const isStore = window.location.pathname === "/store";

  if (isStore) return <AgentInterfaceProvider pages={agentPages} instructions="This is a guest shopping sandbox; no login is needed. Read state.store.catalog and stock. Prices and totals are in integer cents, currency USD. Use variant IDs and string quantities exactly as the schemas specify. Prepare checkout to review the total. Place an order only when the user authorizes it. All purchases are simulated. Cart changes invalidate checkout previews. Reuse a checkout ID to recover an unknown order outcome; inspect orders first. Reloading resets all store data."><Store /></AgentInterfaceProvider>;

  return (
    <AgentInterfaceProvider pages={agentPages} widgetStyle={isControlPanel ? panelStyle : undefined} instructions={agentInstructions} onSessionReady={refreshSession}>
      {isControlPanel ? (
        <SessionView />
      ) : (
        <p>
          Open the <a href="/control-panel">approval demo</a> or <a href="/store">shopping store</a>.
          {" "}<a href="/sitemap.toon">Discover all agent pages</a>.
        </p>
      )}
    </AgentInterfaceProvider>
  );
}

export default App;
