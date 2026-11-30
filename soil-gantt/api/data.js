// Vercel serverless function: GET = read chart, PUT = save chart (password required)
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const PASSWORD = process.env.ADMIN_PASSWORD || "127992120135"; // set ADMIN_PASSWORD in Vercel to change it
const KEY = "soil-gantt-data";

const redis = (path, body) =>
  fetch(`${URL_}/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${TOKEN}` },
    body,
  }).then((r) => r.json());

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN)
    return res.status(500).json({ error: "Database not connected" });
  try {
    const authed = req.headers["x-admin-password"] === PASSWORD;

    if (req.method === "GET") {
      if (req.query.auth)
        return authed
          ? res.json({ ok: true })
          : res.status(401).json({ error: "Wrong password" });
      const r = await redis(`get/${KEY}`);
      return res.json(r.result ? JSON.parse(r.result) : null);
    }

    if (req.method === "PUT") {
      if (!authed) return res.status(401).json({ error: "Wrong password" });
      const d = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      if (!d || !Array.isArray(d.tasks))
        return res.status(400).json({ error: "Bad data" });
      const json = JSON.stringify({
        title: String(d.title || "").slice(0, 200),
        next: +d.next || 1000,
        tasks: d.tasks,
      });
      if (json.length > 500000)
        return res.status(413).json({ error: "Too large" });
      await redis(`set/${KEY}`, json);
      return res.json({ ok: true });
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
};
