// Firecrawl Local（https://docs.firecrawl.dev/quickstarts/firecrawl-local）の本文取得
//   Actions のジョブ内で `firecrawl-local serve` を起動し、その localhost の API でページを読む。API キーは不要
//   FIRECRAWL_LOCAL_URL … serve のアドレス（例: http://127.0.0.1:3002）。無ければ Firecrawl Local は使わない
const { FIRECRAWL_LOCAL_URL } = process.env;
export const firecrawlLocalReady = Boolean(FIRECRAWL_LOCAL_URL);

// ページの本文を Markdown で取得する（Chrome があれば JavaScript で描画するページも読める）
export async function firecrawlLocalRead(url) {
  const res = await fetch(`${FIRECRAWL_LOCAL_URL.replace(/\/$/, '')}/v2/scrape`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }),
    signal: AbortSignal.timeout(90000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(`Firecrawl Local ${res.status}: ${String(json.error ?? json.warning ?? '').slice(0, 200)}`);
  }
  const data = json.data ?? {};
  const meta = data.metadata ?? {};
  if (data.blocked || meta.blocked) throw new Error(`Firecrawl Local: ページを取得できませんでした（${String(data.warning ?? meta.warning ?? 'blocked').slice(0, 200)}）`);
  const text = String(data.markdown ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // 画像
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'); // リンクは文字だけ残す
  return {
    url: String(meta.sourceURL ?? meta.url ?? url),
    title: String(meta.title ?? meta.ogTitle ?? ''),
    published: String(meta.publishedTime ?? meta['article:published_time'] ?? ''),
    text,
  };
}
