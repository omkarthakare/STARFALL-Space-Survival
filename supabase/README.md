# Supabase Database Setup

1. Create a new project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy and run the contents of [`001_initial_schema.sql`](./migrations/001_initial_schema.sql).
4. In **Authentication -> Providers**, ensure **Email** authentication is enabled.
5. Copy your **Project URL** and **anon / publishable key** into the frontend environment (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
6. Copy your **service_role** key strictly into the backend environment (`server/.env` / Render environment variables as `SUPABASE_SERVICE_ROLE_KEY`). Never expose the service role key to the frontend.
