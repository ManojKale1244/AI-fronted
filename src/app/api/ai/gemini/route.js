export const runtime = "nodejs";

export async function POST(req) {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    const messages = Array.isArray(body?.messages) ? body.messages : [];

    const contents = messages
      .filter((m) => m && typeof m.text === "string" && (m.role === "user" || m.role === "assistant"))
      .slice(-20)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      }));

    if (contents.length === 0) {
      return Response.json({ error: "No messages" }, { status: 400 });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(
      key
    )}`;

    const upstream = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 512,
        },
      }),
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      return Response.json({ error: "Gemini request failed", details: data }, { status: upstream.status });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text)
        .filter(Boolean)
        .join("") ||
      "";

    return Response.json({ text });
  } catch (e) {
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
