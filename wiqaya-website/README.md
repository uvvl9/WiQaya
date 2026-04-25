# WiQaya Website

Live dashboard + guideline site for the WiQaya Arabic content monitoring project. Reads analyzed tweets from Supabase and syncs in real time as the n8n workflow inserts new data.

## Setup

```bash
cd wiqaya-website
npm install
```

Fill in `.env.local` with your Supabase project credentials (already prefilled for the WiQaya Supabase instance):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## Run

```bash
npm run dev
```

Opens on http://localhost:3001

## Supabase prerequisites

For the dashboard to load data, the anon role needs `SELECT` on the following tables (or RLS policies that grant it):

- `post`
- `post_content_type`
- `content_type`

And for realtime sync (auto-refresh when n8n inserts new data), enable replication on the `post` table:

```
Supabase Dashboard → Database → Replication → supabase_realtime → toggle `post` ON
```

## How the pipeline connects

```
n8n (every 5 min) → twitterapi.io → text + image APIs → Supabase (insert_analysis RPC)
                                                               ↓
                                               Website reads via supabase-js
                                                  + postgres_changes subscription
```

The website does not touch the ML models or n8n directly — it only reads Supabase.
