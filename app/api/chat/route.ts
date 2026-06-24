/**
 * POST /api/chat
 * ---------------
 * RAG chat-endpoint.
 *  1. Pak de laatste user-vraag
 *  2. Embed hem via OpenAI text-embedding-3-small
 *  3. Doe similarity search in festival_docs (match_documents RPC)
 *  4. Geef top-5 chunks aan de LLM mee als context
 *  5. Stream antwoord terug + bronnen-metadata
 */
import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  embed,
  streamText,
  type UIMessage,
} from "ai";
import { supabase } from "@/app/lib/supabase";

export const maxDuration = 30;

type Source = {
  id: string;
  title: string;
  similarity: number;
};

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  // 1. Laatste user-bericht ophalen
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const userQuery =
    lastUser?.parts.find((p) => p.type === "text")?.text ?? "";

  if (!userQuery) {
    return Response.json({ error: "Geen user-vraag gevonden" }, { status: 400 });
  }

  // 2. Embed de vraag
  const { embedding } = await embed({
    model: openai.embedding("text-embedding-3-small"),
    value: userQuery,
  });

  // 3. Similarity search
  const { data: matches, error } = await supabase.rpc("match_documents", {
    query_embedding: embedding,
    match_count: 5,
  });

  if (error) {
    return Response.json({ error: `Search failed: ${error.message}` }, { status: 500 });
  }

  const sources: Source[] = (matches ?? []).map((m: any) => ({
    id: m.id,
    title: m.title,
    similarity: m.similarity,
  }));

  // 4. Context bouwen voor LLM
  const context = (matches ?? [])
    .map(
      (m: any, i: number) =>
        `## Bron ${i + 1}: ${m.title} (similarity ${m.similarity.toFixed(2)})\n${m.content}`,
    )
    .join("\n\n---\n\n");

  // 5. Streaming response
  const result = streamText({
    model: openai("gpt-5-mini"),
    system: `Je bent een vriendelijke en feitelijke assistent voor het Polderfest 2027 Magazine.

Beantwoord vragen UITSLUITEND op basis van de context hieronder.
Als het antwoord NIET in de context staat: zeg dat eerlijk, niet verzinnen.

Eindig elk antwoord met een nieuwe regel "Bronnen: <titel 1>, <titel 2>".

Context:
${context}`,
    messages: await convertToModelMessages(messages),
  });

  // Sources in metadata van final message
  return result.toUIMessageStreamResponse({
    messageMetadata: ({ part }) => {
      if (part.type === "finish") {
        return { sources };
      }
    },
  });
}
