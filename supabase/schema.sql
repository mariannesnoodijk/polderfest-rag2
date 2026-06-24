-- Polderfest RAG — schema
-- ------------------------
-- Eenmalig uit te voeren in Supabase (SQL editor of via MCP).
-- Maakt de pgvector extensie aan, de festival_docs tabel + index,
-- en een match_documents RPC voor similarity search.

-- 1. pgvector aanzetten
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. festival_docs tabel
CREATE TABLE IF NOT EXISTS festival_docs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  content     text NOT NULL,
  embedding   vector(1536),
  created_at  timestamptz DEFAULT now()
);

-- API-routes gebruiken service_role; zonder deze grants krijg je "permission denied"
GRANT SELECT, INSERT, UPDATE, DELETE ON public.festival_docs TO service_role;

-- 3. Vector index — pas aan na seeden (zie rebuild_search_index RPC)
--    IVFFlat met lists=100 is ONGESCHIKT voor een kleine corpus (<100 docs):
--    queries missen dan de meeste documenten. Gebruik rebuild_search_index()
--    na /api/setup, of laat de index weg tot je duizenden docs hebt.

-- 4. RPC — index opnieuw opbouwen na seed (optioneel, aanbevolen)
CREATE OR REPLACE FUNCTION rebuild_search_index()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  doc_count int;
BEGIN
  DROP INDEX IF EXISTS festival_docs_embedding_idx;

  SELECT count(*) INTO doc_count
  FROM festival_docs
  WHERE embedding IS NOT NULL;

  -- HNSW pas bij grotere corpora; kleine sets doen prima zonder index
  IF doc_count >= 100 THEN
    CREATE INDEX festival_docs_embedding_idx
      ON festival_docs
      USING hnsw (embedding vector_cosine_ops);
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.rebuild_search_index() TO service_role;

-- 5. RPC function — vector search
CREATE OR REPLACE FUNCTION match_documents(
  query_embedding vector(1536),
  match_count int DEFAULT 5
)
RETURNS TABLE (
  id          uuid,
  title       text,
  content     text,
  similarity  float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    id,
    title,
    content,
    1 - (embedding <=> query_embedding) AS similarity
  FROM festival_docs
  WHERE embedding IS NOT NULL
  ORDER BY embedding <=> query_embedding
  LIMIT match_count;
$$;

GRANT EXECUTE ON FUNCTION public.match_documents(vector, int) TO service_role;
