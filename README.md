# Clay Vibes Admin Panel

Standalone Admin Panel for the **Clay Vibes by Tavishi** storefront (`https://shritsharma999-beep.github.io/`).

It connects to the exact same **Supabase** database (`clayvibesbytavishi`), so every product, image (up to 10 MB, 2–10 gallery photos), linked colour variant, out-of-stock toggle, category, offer, homepage setting, and order updates live on your storefront.

## Setup (One-Time)

Add these 3 **GitHub Actions Secrets** in **Settings → Secrets and variables → Actions**:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_ADMIN_EMAIL`

Then go to **Settings → Pages** and set **Source** to **GitHub Actions**, and re-run the workflow in the **Actions** tab.
