# cf_ai_smartbuddy

An AI-powered chat agent built on **Cloudflare Workers**, using **Llama 3.3 70B** via Workers AI. Features real-time streaming, persistent conversation memory, and multiple tool types (server-side, client-side, and human-in-the-loop approval).

## Architecture

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **LLM** | Llama 3.3 70B (Workers AI) | Language model – no API keys needed |
| **Coordination** | Cloudflare Durable Objects + Agents SDK | Agent lifecycle, routing, tool orchestration |
| **User Input** | React chat UI via Vite + Cloudflare Pages | Real-time WebSocket chat interface |
| **Memory / State** | Durable Objects SQLite | Persistent conversation history across sessions |

## Features

- **🌤️ Weather Tool** – Server-side tool that looks up weather for any city
- **🔢 Calculator** – Human-in-the-loop tool: asks user approval for large numbers (>1000)
- **😂 Joke Tool** – Server-side tool that tells topic-based jokes
- **🌍 Timezone Detection** – Client-side tool: runs in the browser, sends result back to the agent
- **💬 Streaming Responses** – Tokens stream to the UI in real-time via WebSocket
- **🧠 Persistent Memory** – Conversations survive page refreshes (stored in Durable Object SQLite)
- **♻️ Resumable Streams** – Disconnected clients can resume mid-stream

## Prerequisites

- **Node.js 18+**
- **A Cloudflare account** (free tier works)
- **Wrangler CLI** (installed as a dev dependency)

## Running Locally

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/cf_ai_smartbuddy.git
cd cf_ai_smartbuddy

# 2. Install dependencies
npm install

# 3. Login to Cloudflare (needed for Workers AI access)
npx wrangler login

# 4. Start the dev server
npm run dev
```

Open **http://localhost:5173** in your browser. You'll see the chat UI — start chatting!

> **Note:** Workers AI requires a Cloudflare account even for local dev, since the model runs on Cloudflare's infrastructure.

## Deploy to Production

```bash
npm run deploy
```

This deploys the agent to Cloudflare's global network. Wrangler will output the live URL.

## Project Structure

```
cf_ai_smartbuddy/
├── src/
│   ├── server.ts      # Agent class with LLM + tools (runs on Cloudflare)
│   └── client.tsx      # React chat UI (runs in browser)
├── index.html          # HTML entry point
├── wrangler.jsonc      # Cloudflare Worker + Durable Object config
├── vite.config.ts      # Vite build config with Cloudflare plugin
├── package.json
├── tsconfig.json
└── README.md
```

## How It Works

1. **User sends a message** → React client sends it over WebSocket to the Durable Object
2. **Agent receives the message** → `onChatMessage()` fires, builds the prompt with conversation history
3. **LLM generates a response** → Llama 3.3 streams tokens back; if it invokes a tool, the agent executes it
4. **Tools run** → Server-side tools execute immediately; client-side tools delegate to the browser; approval tools pause and wait for user confirmation
5. **Response streams to UI** → Tokens appear in real-time; full conversation is persisted to SQLite

## Example Prompts

- "What's the weather in Paris?"
- "Calculate 42 * 17"
- "Tell me a joke about programming"
- "What timezone am I in?"
- "Calculate 5000 + 3000" *(triggers approval prompt)*

## Tech Stack

- [Cloudflare Agents SDK](https://developers.cloudflare.com/agents/) – Agent framework
- [Workers AI](https://developers.cloudflare.com/workers-ai/) – Serverless LLM inference
- [Durable Objects](https://developers.cloudflare.com/durable-objects/) – Stateful coordination
- [Vercel AI SDK](https://sdk.vercel.ai/) – Streaming + tool abstractions
- [React](https://react.dev/) – Chat UI
- [Vite](https://vitejs.dev/) – Build tooling
