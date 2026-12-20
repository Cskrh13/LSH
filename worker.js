/**
 * Cloudflare Worker — API sécurisée pour maisons.json
 *
 * Variables à définir dans Cloudflare :
 *   GITHUB_TOKEN : jeton GitHub fine-grained avec Contents: Read and write
 *   WRITE_KEY    : clé secrète longue choisie par vous
 *
 * Modifier OWNER, REPO et FILE_PATH ci-dessous.
 */
const OWNER = "Cskrh13";
const REPO = "LSH";
const FILE_PATH = "maisons.json";
const ALLOWED_ORIGIN = "https://cskrh13.github.io";

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Write-Key",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) }
  });
}
function encodeBase64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origine non autorisée." }, 403, origin);

    const apiUrl = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`;
    const githubHeaders = {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "LSH-housing-list"
    };

    if (request.method === "GET") {
      const response = await fetch(apiUrl, { headers: githubHeaders });
      if (!response.ok) return json({ error: `GitHub : lecture impossible (${response.status}).` }, 502, origin);
      const file = await response.json();
      const decoded = Uint8Array.from(atob(file.content.replace(/\s/g, "")), c => c.charCodeAt(0));
      const text = new TextDecoder().decode(decoded);
      return new Response(text, {
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) }
      });
    }

    if (request.method === "PUT") {
      if (!env.WRITE_KEY || request.headers.get("X-Write-Key") !== env.WRITE_KEY) {
        return json({ error: "Clé d'écriture incorrecte." }, 401, origin);
      }
      let data;
      try { data = await request.json(); }
      catch { return json({ error: "Corps JSON invalide." }, 400, origin); }
      if (!data || !Array.isArray(data.annonces)) {
        return json({ error: "Le JSON doit contenir un tableau « annonces »." }, 400, origin);
      }
      const currentResponse = await fetch(apiUrl, { headers: githubHeaders });
      if (!currentResponse.ok) return json({ error: `GitHub : lecture avant écriture impossible (${currentResponse.status}).` }, 502, origin);
      const current = await currentResponse.json();
      const content = encodeBase64Utf8(JSON.stringify({ version: 1, annonces: data.annonces }, null, 2) + "\n");
      const updateResponse = await fetch(apiUrl, {
        method: "PUT",
        headers: { ...githubHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Mise à jour de la liste des maisons et appartements",
          content,
          sha: current.sha
        })
      });
      const result = await updateResponse.json();
      if (!updateResponse.ok) return json({ error: result.message || `GitHub : écriture refusée (${updateResponse.status}).` }, 502, origin);
      return json({ ok: true }, 200, origin);
    }
    return json({ error: "Méthode non autorisée." }, 405, origin);
  }
};
