"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

type Source = { id: string; title: string; similarity: number };

export default function Home() {
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [input, setInput] = useState("");
  const [setupStatus, setSetupStatus] = useState<string | null>(null);

  async function runSetup() {
    setSetupStatus("Bezig met seeden + embeddings genereren...");
    const res = await fetch("/api/setup", { method: "POST" });
    const data = await res.json();
    if (data.ok) {
      setSetupStatus(`Klaar! ${data.inserted} documenten geseed.`);
    } else {
      setSetupStatus(`Fout: ${data.error}`);
    }
  }

  return (
    <main className="max-w-3xl mx-auto p-6 flex flex-col h-screen">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">Polderfest 2027 Magazine</h1>
        <p className="text-sm text-gray-600">
          RAG-Q&A — antwoorden komen uit onze magazine-archieven.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={runSetup}
            className="text-xs px-3 py-1 rounded-md bg-indigo-100 hover:bg-indigo-200 text-indigo-900"
          >
            Setup database
          </button>
          {setupStatus && (
            <span className="text-xs text-gray-600">{setupStatus}</span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.length === 0 && (
          <div className="text-gray-500 text-sm p-4 bg-white/60 rounded-lg">
            <p className="font-medium mb-2">Probeer eens:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Wat zijn de openingstijden van Polderfest 2027?</li>
              <li>Mag ik mijn eigen drinken meenemen?</li>
              <li>Welke food trucks zijn er op zaterdag?</li>
              <li>Hoe duurzaam is het festival?</li>
              <li>Vanaf wanneer kan ik kamperen?</li>
            </ul>
            <p className="mt-3 text-xs text-gray-400">
              Eerst keer? Klik op "Setup database" hierboven.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === "user"
                ? "bg-indigo-50 p-3 rounded-lg ml-12"
                : "bg-white p-3 rounded-lg mr-12 shadow-sm"
            }
          >
            <div className="font-medium text-sm text-gray-500 mb-1">
              {m.role === "user" ? "Jij" : "Magazine"}
            </div>

            {m.parts.map((p, i) => {
              if (p.type === "text") {
                return (
                  <div key={i} className="whitespace-pre-wrap text-sm">
                    {p.text}
                  </div>
                );
              }
            })}

            {/* Sources panel — alleen op assistant-message */}
            {m.role === "assistant" &&
              (m as any).metadata?.sources?.length > 0 && (
                <details className="mt-3 text-xs text-gray-500">
                  <summary className="cursor-pointer">
                    {(m as any).metadata.sources.length} bronnen
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {((m as any).metadata.sources as Source[]).map((s) => (
                      <li key={s.id}>
                        <span className="font-mono text-indigo-700">
                          {s.similarity.toFixed(2)}
                        </span>{" "}
                        — {s.title}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || status !== "ready") return;
          sendMessage({ text: input });
          setInput("");
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Vraag iets over Polderfest 2027..."
          className="flex-1 p-3 rounded-lg border border-gray-300 bg-white"
          disabled={status !== "ready"}
        />
        <button
          type="submit"
          disabled={status !== "ready" || !input.trim()}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white disabled:bg-gray-300"
        >
          Stuur
        </button>
      </form>
    </main>
  );
}
