import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";

// ──────────────────────────────────────────
// SmartBuddy Chat Client
// ──────────────────────────────────────────

function Chat() {
  const [agentName] = useState(() => `user-${crypto.randomUUID().slice(0, 8)}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const agent = useAgent({
    agent: "ChatAgent",
    name: agentName,
  });

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    addToolResult,
  } = useAgentChat({
    agent,
    // Handle client-side tools
    onToolCall({ toolCall }) {
      if (toolCall.toolName === "getUserTimezone") {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      }
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>🤖 SmartBuddy</h1>
        <p style={styles.subtitle}>
          AI Chat Agent on Cloudflare · Powered by Llama 3.3
        </p>
      </header>

      <div style={styles.chatArea}>
        {messages.length === 0 && (
          <div style={styles.welcome}>
            <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>👋 Hello!</p>
            <p>I'm SmartBuddy, your AI assistant. I can:</p>
            <ul style={styles.featureList}>
              <li>🌤️ Check the weather for any city</li>
              <li>🔢 Do math calculations</li>
              <li>😂 Tell jokes on any topic</li>
              <li>🌍 Detect your timezone</li>
            </ul>
            <p style={{ color: "#888", marginTop: "1rem" }}>
              Try: "What's the weather in Tokyo?" or "Tell me a programming joke"
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...styles.messageBubble,
              ...(msg.role === "user" ? styles.userMsg : styles.assistantMsg),
            }}
          >
            <div style={styles.msgRole}>
              {msg.role === "user" ? "You" : "SmartBuddy"}
            </div>

            {/* Render text parts */}
            {msg.parts
              ?.filter((p: any) => p.type === "text")
              .map((p: any, i: number) => (
                <div key={i} style={styles.msgText}>
                  {p.text}
                </div>
              ))}

            {/* Render tool invocations */}
            {msg.parts
              ?.filter((p: any) => p.type === "tool-invocation")
              .map((p: any, i: number) => {
                const inv = p.toolInvocation;
                // Tool needs approval
                if (inv.state === "call" && inv.step !== undefined) {
                  return (
                    <div key={i} style={styles.toolApproval}>
                      <p>
                        🔒 <strong>{inv.toolName}</strong> wants to run with:
                      </p>
                      <pre style={styles.toolArgs}>
                        {JSON.stringify(inv.args, null, 2)}
                      </pre>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          style={styles.approveBtn}
                          onClick={() =>
                            addToolResult({
                              toolCallId: inv.toolCallId,
                              result: "approved",
                            })
                          }
                        >
                          ✅ Approve
                        </button>
                        <button
                          style={styles.denyBtn}
                          onClick={() =>
                            addToolResult({
                              toolCallId: inv.toolCallId,
                              result: "denied by user",
                            })
                          }
                        >
                          ❌ Deny
                        </button>
                      </div>
                    </div>
                  );
                }
                // Tool result
                if (inv.state === "result") {
                  return (
                    <div key={i} style={styles.toolResult}>
                      <span style={{ fontSize: "0.8rem", color: "#888" }}>
                        🔧 {inv.toolName}
                      </span>
                      <pre style={styles.toolArgs}>
                        {JSON.stringify(inv.result, null, 2)}
                      </pre>
                    </div>
                  );
                }
                // Tool is running
                return (
                  <div key={i} style={styles.toolRunning}>
                    ⏳ Running <strong>{inv.toolName}</strong>...
                  </div>
                );
              })}

            {/* Fallback for simple string content */}
            {!msg.parts?.length && msg.content && (
              <div style={styles.msgText}>{String(msg.content)}</div>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div style={{ ...styles.messageBubble, ...styles.assistantMsg }}>
            <div style={styles.typing}>
              <span>●</span>
              <span>●</span>
              <span>●</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} style={styles.inputArea}>
        <input
          value={input}
          onChange={handleInputChange}
          placeholder="Ask me anything..."
          style={styles.input}
          disabled={isLoading}
        />
        <button
          type="submit"
          style={{
            ...styles.sendBtn,
            opacity: isLoading || !input.trim() ? 0.5 : 1,
          }}
          disabled={isLoading || !input.trim()}
        >
          Send
        </button>
      </form>
    </div>
  );
}

// ──────────────────────────────────────────
// Styles
// ──────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    maxWidth: "800px",
    margin: "0 auto",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    background: "#0a0a0a",
    color: "#e0e0e0",
  },
  header: {
    padding: "1rem 1.5rem",
    borderBottom: "1px solid #222",
    textAlign: "center",
  },
  title: {
    margin: 0,
    fontSize: "1.5rem",
    color: "#fff",
  },
  subtitle: {
    margin: "0.25rem 0 0",
    fontSize: "0.85rem",
    color: "#888",
  },
  chatArea: {
    flex: 1,
    overflowY: "auto",
    padding: "1rem 1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  welcome: {
    textAlign: "center",
    padding: "3rem 1rem",
    color: "#aaa",
    lineHeight: 1.6,
  },
  featureList: {
    listStyle: "none",
    padding: 0,
    margin: "1rem 0",
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  messageBubble: {
    maxWidth: "80%",
    padding: "0.75rem 1rem",
    borderRadius: "12px",
    lineHeight: 1.5,
  },
  userMsg: {
    alignSelf: "flex-end",
    background: "#1a3a5c",
    borderBottomRightRadius: "4px",
  },
  assistantMsg: {
    alignSelf: "flex-start",
    background: "#1a1a1a",
    border: "1px solid #333",
    borderBottomLeftRadius: "4px",
  },
  msgRole: {
    fontSize: "0.75rem",
    fontWeight: 600,
    color: "#888",
    marginBottom: "0.25rem",
  },
  msgText: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  toolApproval: {
    background: "#1a1a00",
    border: "1px solid #555500",
    borderRadius: "8px",
    padding: "0.75rem",
    marginTop: "0.5rem",
  },
  toolResult: {
    background: "#0a1a0a",
    border: "1px solid #1a3a1a",
    borderRadius: "8px",
    padding: "0.5rem",
    marginTop: "0.5rem",
  },
  toolRunning: {
    color: "#888",
    marginTop: "0.5rem",
    fontStyle: "italic",
  },
  toolArgs: {
    fontSize: "0.8rem",
    background: "#111",
    padding: "0.5rem",
    borderRadius: "4px",
    overflow: "auto",
    margin: "0.5rem 0",
  },
  approveBtn: {
    padding: "0.4rem 1rem",
    background: "#1a5a1a",
    color: "#fff",
    border: "1px solid #2a8a2a",
    borderRadius: "6px",
    cursor: "pointer",
  },
  denyBtn: {
    padding: "0.4rem 1rem",
    background: "#5a1a1a",
    color: "#fff",
    border: "1px solid #8a2a2a",
    borderRadius: "6px",
    cursor: "pointer",
  },
  inputArea: {
    display: "flex",
    gap: "0.5rem",
    padding: "1rem 1.5rem",
    borderTop: "1px solid #222",
  },
  input: {
    flex: 1,
    padding: "0.75rem 1rem",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "#111",
    color: "#e0e0e0",
    fontSize: "1rem",
    outline: "none",
  },
  sendBtn: {
    padding: "0.75rem 1.5rem",
    borderRadius: "8px",
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontSize: "1rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  typing: {
    display: "flex",
    gap: "4px",
    padding: "0.25rem 0",
    color: "#888",
    animation: "pulse 1s infinite",
  },
};

// Global styles
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0a0a0a; }
  input:focus { border-color: #2563eb !important; }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }
`;
document.head.appendChild(styleSheet);

// Mount
createRoot(document.getElementById("root")!).render(<Chat />);
