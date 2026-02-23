export default async function handler(req, res) {
  // Allow all origins (so the browser frontend can call this)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Missing url parameter' });

  let target;
  try {
    target = new URL(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  // Only allow http/https
  if (!['http:', 'https:'].includes(target.protocol)) {
    return res.status(400).json({ error: 'Only http/https URLs allowed' });
  }

  try {
    const response = await fetch(target.href, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; VisualIQ-Auditor/1.0)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000), // 10s timeout
    });

    if (!response.ok) {
      return res.status(502).json({ error: `Remote server returned ${response.status}` });
    }

    const html = await response.text();
    return res.status(200).json({ html, finalUrl: response.url });

  } catch (err) {
    const msg = err.name === 'TimeoutError'
      ? 'Request timed out (10s). The site may be slow or blocking bots.'
      : `Could not reach site: ${err.message}`;
    return res.status(502).json({ error: msg });
  }
}
