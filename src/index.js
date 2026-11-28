export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/names" && request.method === "GET") {
      try {
        const rows = await env.DB.prepare("SELECT name FROM names ORDER BY name COLLATE NOCASE").all();
        return json({ names: rows.results.map(row => row.name) });
      } catch { return json({ error: "Could not load names." }, 500); }
    }
    if (url.pathname === "/api/draw" && request.method === "POST") {
      try {
        const { visitor, ownName } = await request.json();
        if (typeof visitor !== "string" || visitor.length < 10 || visitor.length > 100) return json({ error: "Invalid visitor ID" }, 400);
        if (typeof ownName !== "string" || !ownName.trim() || ownName.length > 200) return json({ error: "Please select your name first." }, 400);
        const selected = await env.DB.prepare("SELECT id FROM names WHERE name = ?").bind(ownName).first();
        if (!selected) return json({ error: "That name is not in the name pool. Refresh and select again." }, 400);

        // If a returning visitor's existing assignment is their own name,
        // release it and draw again, excluding their own name.
        const existing = await env.DB.prepare("SELECT names.name FROM assignments JOIN names ON names.id=assignments.name_id WHERE assignments.visitor_id=?").bind(visitor).first();
        if (existing && existing.name === ownName) {
          await env.DB.prepare("DELETE FROM assignments WHERE visitor_id=?").bind(visitor).run();
        } else if (existing) {
          return json({ name: existing.name, existing: true });
        }

        // Select and reserve one random name, excluding the participant's own name.
        await env.DB.prepare(`INSERT OR IGNORE INTO assignments(visitor_id,name_id)
          SELECT ?, names.id FROM names
          WHERE names.name <> ?
          AND NOT EXISTS (SELECT 1 FROM assignments WHERE assignments.name_id=names.id)
          ORDER BY RANDOM() LIMIT 1`).bind(visitor, ownName).run();
        const claimed = await env.DB.prepare("SELECT names.name FROM assignments JOIN names ON names.id=assignments.name_id WHERE assignments.visitor_id=?").bind(visitor).first();
        if (!claimed) return json({ name: null, empty: true });
        if (claimed.name === ownName) {
          await env.DB.prepare("DELETE FROM assignments WHERE visitor_id=?").bind(visitor).run();
          return json({ error: "Could not safely assign a name. Please try again." }, 409);
        }
        return json({ name: claimed.name, existing: false });
      } catch { return json({ error: "Server error. Please try again." }, 500); }
    }
    if (url.pathname === "/api/admin/add" && request.method === "POST") {
      if (!env.ADMIN_KEY || request.headers.get("authorization") !== `Bearer ${env.ADMIN_KEY}`) return json({ error: "Unauthorized" }, 401);
      try {
        const { names } = await request.json();
        if (!Array.isArray(names) || names.length > 10000) return json({ error: "Send a list of up to 10,000 names." }, 400);
        let added = 0, duplicates = 0;
        for (const raw of names) {
          const name = String(raw).trim().slice(0, 200);
          if (!name) continue;
          const result = await env.DB.prepare("INSERT OR IGNORE INTO names(name) VALUES(?)").bind(name).run();
          if (result.meta.changes) added++; else duplicates++;
        }
        return json({ added, duplicates });
      } catch { return json({ error: "Could not add names." }, 400); }
    }
    return env.ASSETS.fetch(request);
  }
};
function json(data, status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
