<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Backend is the user's own existing Supabase project, called from the browser through `src/lib/supabase.ts`; do not enable Lovable Cloud or move data unless the user asks. Why: the user asked to keep the existing Supabase connection.
- `src/lib/supabase.ts` creates the client lazily on first use. Why: creating it at module load breaks server rendering on Workers.
- Schema, RLS and the `buscar-empresas` edge function live in that Supabase project; `docs/supabase-original/` is a read-only reference copy, not deployed from here.
- Auth is client-side: `_authenticated.tsx` guards with `RotaProtegida` (spinner, then redirect to `/login`), not `beforeLoad`. Why: the session lives in browser storage, unknown during SSR.
- Styling keeps the original Tailwind classes (`base-*`, `neon-*`, gray utilities); tokens are in the `@theme` block of `src/styles.css`. Do not restyle to shadcn tokens. Why: the user asked to preserve the design.
- UI text and error messages are Brazilian Portuguese.
