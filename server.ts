import { AIChatAgent } from "@cloudflare/ai-chat";
import { routeAgentRequest } from "agents";
import { createWorkersAI } from "workers-ai-provider";
import {
  streamText,
  convertToModelMessages,
  pruneMessages,
  tool,
  stepCountIs,
} from "ai";
import { z } from "zod";

// ──────────────────────────────────────────────
// SmartBuddy – a helpful AI chat agent
// Uses Llama 3.3 on Workers AI, with tools for
// weather, math, jokes, and browser timezone.
// ──────────────────────────────────────────────

export class ChatAgent extends AIChatAgent {
  async onChatMessage() {
    const workersai = createWorkersAI({ binding: this.env.AI });

    const result = streamText({
      model: workersai("@cf/meta/llama-3.3-70b-instruct-fp8-fast"),
      system: `You are SmartBuddy, a friendly and helpful AI assistant running on Cloudflare's global network.
You have access to several tools:
- getWeather: look up current weather for any city
- calculate: perform arithmetic (needs user approval for large numbers > 1000)
- tellJoke: tell a random joke on a given topic
- getUserTimezone: get the user's browser timezone

Be conversational, concise, and helpful. Use tools when they'd help answer the user's question.
If the user asks what you can do, mention your tools.`,
      messages: pruneMessages({
        messages: await convertToModelMessages(this.messages),
        toolCalls: "before-last-2-messages",
      }),
      tools: {
        // SERVER-SIDE TOOL: weather lookup (simulated)
        getWeather: tool({
          description:
            "Get the current weather for a city. Returns temperature and conditions.",
          inputSchema: z.object({
            city: z.string().describe("City name, e.g. 'London' or 'Tokyo'"),
          }),
          execute: async ({ city }) => {
            // Simulate weather data (replace with real API in production)
            const conditions = [
              "sunny",
              "partly cloudy",
              "cloudy",
              "rainy",
              "stormy",
              "snowy",
              "windy",
              "foggy",
            ];
            const temp = Math.floor(Math.random() * 35) + 1;
            const humidity = Math.floor(Math.random() * 60) + 30;
            return {
              city,
              temperature_celsius: temp,
              temperature_fahrenheit: Math.round(temp * 1.8 + 32),
              condition:
                conditions[Math.floor(Math.random() * conditions.length)],
              humidity_percent: humidity,
            };
          },
        }),

        // SERVER-SIDE TOOL: joke generator
        tellJoke: tool({
          description: "Tell a joke on a given topic",
          inputSchema: z.object({
            topic: z
              .string()
              .describe("Topic for the joke, e.g. 'programming' or 'cats'"),
          }),
          execute: async ({ topic }) => {
            const jokes: Record<string, string[]> = {
              programming: [
                "Why do programmers prefer dark mode? Because light attracts bugs.",
                "There are 10 types of people: those who understand binary and those who don't.",
                "A SQL query walks into a bar, sees two tables, and asks: 'Can I join you?'",
              ],
              cats: [
                "What's a cat's favorite color? Purrr-ple.",
                "Why don't cats play poker? Too many cheetahs.",
                "What do you call a cat that loves bowling? An alley cat.",
              ],
              default: [
                "Why did the scarecrow win an award? He was outstanding in his field.",
                "I told my wife she was drawing her eyebrows too high. She seemed surprised.",
                "What do you call a fake noodle? An impasta.",
              ],
            };
            const pool = jokes[topic.toLowerCase()] || jokes["default"];
            return { joke: pool[Math.floor(Math.random() * pool.length)] };
          },
        }),

        // CLIENT-SIDE TOOL: browser timezone (no execute — handled by the client)
        getUserTimezone: tool({
          description: "Get the user's timezone from their browser",
          inputSchema: z.object({}),
        }),

        // APPROVAL-GATED TOOL: calculator
        calculate: tool({
          description:
            "Perform arithmetic. Requires user approval for numbers larger than 1000.",
          inputSchema: z.object({
            a: z.number().describe("First number"),
            b: z.number().describe("Second number"),
            operator: z
              .enum(["+", "-", "*", "/", "%"])
              .describe("Arithmetic operator"),
          }),
          needsApproval: async ({ a, b }) =>
            Math.abs(a) > 1000 || Math.abs(b) > 1000,
          execute: async ({ a, b, operator }) => {
            const ops: Record<string, (x: number, y: number) => number> = {
              "+": (x, y) => x + y,
              "-": (x, y) => x - y,
              "*": (x, y) => x * y,
              "/": (x, y) => x / y,
              "%": (x, y) => x % y,
            };
            if (operator === "/" && b === 0) {
              return { error: "Division by zero" };
            }
            return {
              expression: `${a} ${operator} ${b}`,
              result: ops[operator](a, b),
            };
          },
        }),
      },
      stopWhen: stepCountIs(5),
    });

    return result.toUIMessageStreamResponse();
  }
}

// Route all requests to the agent
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return (
      (await routeAgentRequest(request, env)) ??
      new Response("Not found", { status: 404 })
    );
  },
};
