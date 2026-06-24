# Polderfest 2027 Magazine — RAG Q&A

Een Next.js-app die laat zien hoe RAG (Retrieval-Augmented Generation) werkt.

- 8 magazine-style artikelen over Polderfest 2027
- Opgeslagen in Supabase met pgvector
- Embeddings via OpenAI `text-embedding-3-small`
- Chat met source-attribution

## Setup

### 1. Install + env vars

```bash
npm install
cp .env.example .env.local
# vul SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + OPENAI_API_KEY
```

### 2. Database (twee opties)

**Optie A — via Supabase MCP in Cursor** (snelst):

Plak in Cursor chat:

> Open `supabase/schema.sql` en voer hem uit via Supabase MCP in mijn Polderfest-project.

**Optie B — via SQL editor in Supabase Studio:**

Open je Supabase-project → SQL Editor → New Query → plak inhoud van `supabase/schema.sql` → Run.

### 3. Lokaal draaien

```bash
npm run dev
```

Open `http://localhost:3000` → klik **"Setup database"** (eenmalig). Daarna kun je vragen stellen.

## Deployen naar Vercel

Push naar GitHub, importeer in Vercel, zet drie env vars in production:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

Na deploy: open de productie-URL en klik eenmalig **"Setup database"**.

## Hoe werkt het

1. Gebruiker stelt vraag → `/api/chat`
2. Vraag wordt geëmbed met `text-embedding-3-small`
3. `match_documents` RPC doet cosine similarity search in pgvector
4. Top-5 chunks worden als context aan de LLM (`gpt-5-mini`) gegeven
5. LLM streamt antwoord + noemt bronnen
6. Sources panel in de UI toont welke documenten zijn gebruikt

## Eigen documenten

Wil je je eigen content gebruiken? Vervang de array in `app/lib/seed-docs.ts` en run opnieuw `/api/setup`.
