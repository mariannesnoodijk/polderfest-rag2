/**
 * POST /api/setup
 * ----------------
 * Eenmalige seed-actie:
 *  1. Bestaande festival_docs leeggooien
 *  2. SEED_DOCS inserten (zonder embeddings)
 *  3. Per document een OpenAI embedding genereren
 *  4. Embeddings terug-updaten in de tabel
 *
 * Geen auth — runt eenmalig per omgeving. Schakel hem uit
 * na initial seed door de route te verwijderen, of zet een
 * SETUP_SECRET in env als je hem wilt beschermen.
 */
import { openai } from "@ai-sdk/openai";
import { embedMany } from "ai";
import { supabase } from "@/app/lib/supabase";
import { SEED_DOCS } from "@/app/lib/seed-docs";

export const maxDuration = 60;

export async function POST() {
  try {
    // 1. Bestaande rijen wissen
    await supabase.from("festival_docs").delete().neq("id", "00000000-0000-0000-0000-000000000000");

    // 2. Docs inserten zonder embeddings
    const { data: inserted, error: insertErr } = await supabase
      .from("festival_docs")
      .insert(SEED_DOCS.map((d) => ({ title: d.title, content: d.content })))
      .select("id, title, content");

    if (insertErr || !inserted) {
      return Response.json(
        { error: `Insert failed: ${insertErr?.message ?? "unknown"}` },
        { status: 500 },
      );
    }

    // 3. Embeddings genereren — title + content samen embedden
    const { embeddings } = await embedMany({
      model: openai.embedding("text-embedding-3-small"),
      values: inserted.map((d) => `${d.title}\n\n${d.content}`),
    });

    // 4. Per rij de embedding terugschrijven
    for (let i = 0; i < inserted.length; i++) {
      await supabase
        .from("festival_docs")
        .update({ embedding: embeddings[i] })
        .eq("id", inserted[i].id);
    }

    // 5. Kapotte/verkeerde vector-index verwijderen (ivfflat lists=100 + weinig docs = lege search)
    await supabase.rpc("rebuild_search_index");

    return Response.json({
      ok: true,
      inserted: inserted.length,
      titles: inserted.map((d) => d.title),
    });
  } catch (err: any) {
    return Response.json({ error: err.message ?? "unknown error" }, { status: 500 });
  }
}
