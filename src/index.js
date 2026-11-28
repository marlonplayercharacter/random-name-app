export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/draw" && request.method === "POST") {
      try {
        const { visitor } = await request.json();
        if (typeof visitor !== "string" || visitor.length < 10 || visitor.length > 100) return json({ error: "Invalid visitor ID" }, 400);
        const existing = await env.DB.prepare("SELECT names.name FROM assignments JOIN names ON names.id=assignments.name_id WHERE assignments.visitor_id=?").bind(visitor).first();
        if (existing) return json({ name: existing.name, existing: true });
        await env.DB.prepare(`INSERT OR IGNORE INTO assignments(visitor_id,name_id)
          SELECT ?, names.id FROM names WHERE NOT EXISTS (SELECT 1 FROM assignments WHERE assignments.name_id=names.id)
          ORDER BY RANDOM() LIMIT 1`).bind(visitor).run();
        const claimed = await env.DB.prepare("SELECT names.name FROM assignments JOIN names ON names.id=assignments.name_id WHERE assignments.visitor_id=?").bind(visitor).first();
        if (!claimed) return json({ name: null, empty: true });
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
