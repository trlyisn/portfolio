# Setup

## Milestone 3 — Supabase backend

1. **Create the project.** At [supabase.com](https://supabase.com), create a new project:
   - Name: `fulltrust`
   - Region: **Central EU (Frankfurt)**
   - Save the database password in your password manager (you won't need it day to day).

2. **Create the schema.** In the project, open **SQL Editor → New query**, paste all of
   `supabase/migrations/0001_init.sql`, and click **Run**. It should end with "Success. No rows returned".

3. **Load the placeholder content.** Open a new query, paste `supabase/seed.sql`, and click **Run**.
   (Regenerate it any time with `npm run seed:sql`. It never overwrites existing rows.)

4. **Get the keys.** Under **Project Settings → API Keys**, copy:
   - the **Project URL** (`https://<ref>.supabase.co`, also under Settings → Data API)
   - the **publishable** key (`sb_publishable_…`). If the project only shows legacy keys, use the **anon** key.

   ⚠️ Never use the `secret` / `service_role` key anywhere in this project.

5. **Create `.env.local`** in the project root (it is git-ignored):

   ```
   SUPABASE_URL=https://<ref>.supabase.co
   SUPABASE_KEY=sb_publishable_...
   ```

6. **Restart the dev server** (`npm run dev`). The page now loads from the database.
   To check, edit a tile title in **Table Editor → tiles** and refresh.

7. **Check privacy (optional).** Open DevTools → Network. Every request should go to `localhost:5173/api/...`; none should go to `supabase.co`.

## Milestone 4 — GitHub login + admin

1. **Create a GitHub OAuth app.** On GitHub, go to **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Application name: `fulltrust`
   - Homepage URL: `https://ohnivaliska.lol`
   - Authorization callback URL: `https://<ref>.supabase.co/auth/v1/callback`
     (the same `<ref>` as in your `SUPABASE_URL`)

   Click **Register**, then **Generate a new client secret**. Keep the tab open.

2. **Enable GitHub in Supabase.** Go to **Authentication → Sign In / Providers → GitHub**, turn it **on**, paste the Client ID and the Client Secret, and save.

3. **Set the redirect URLs.** Go to **Authentication → URL Configuration**:
   - Site URL: `https://ohnivaliska.lol`
   - Redirect URLs (add both): `http://localhost:5173/**` and `https://ohnivaliska.lol/**`

4. **Sign in once.** Open `http://localhost:5173/#login` and approve on GitHub. Back on the site, a bar shows
   **"signed in · not an admin · uid …"**. Copy that uid.

5. **Make yourself admin.** In the **SQL Editor**, run:

   ```sql
   insert into public.admins (user_id) values ('PASTE-UID-HERE');
   ```

   Refresh the page. The bar now shows `root` with **edit / settings / history**.

6. **Lock sign-ups (recommended).** Go to **Authentication → Sign In / Providers** and turn off
   **"Allow new users to sign up"**. You can still sign in. Nobody else can even create an account.
