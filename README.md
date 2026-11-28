# Random Name Draw — Cloudflare deployment

Single-page app using a Cloudflare Worker and D1. Each browser receives a visitor ID, and each assignment is globally unique. Before drawing, participants select their own name from a dropdown populated from the database. The backend excludes that selected name from the random draw.

## Deploy / update
1. Cloudflare dashboard → Workers & Pages. Connect the project repository or upload/deploy using Wrangler.
2. Ensure D1 database binding is named `DB` and configured in `wrangler.toml`.
3. Run `schema.sql` against the D1 database if not already initialized.
4. Set Worker secret `ADMIN_KEY` for admin name additions.
5. Deploy/redeploy. For Git-connected deploys, push updated files to your repository and Cloudflare deploys the commit.

## Use
- The app calls `GET /api/names` to populate the self-name dropdown.
- A draw requires both the visitor ID and the selected `ownName`.
- The backend validates that `ownName` is in the names table and excludes it from the SQL selection.
- If a returning visitor's existing assigned name matches their selected own name, the server releases that assignment and draws another eligible name. Otherwise, the existing assignment is returned unchanged.
- Admin adds names using the protected `/api/admin/add` endpoint.

## Important limitation
This prevents a person from drawing the name they selected as their own. It does not authenticate the person's identity; a participant could choose someone else's name in the dropdown. For identity verification, use a login or another trusted validation method.
