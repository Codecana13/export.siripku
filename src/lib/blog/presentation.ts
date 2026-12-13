export interface ArticleTimestamps {
  created_at: string | null;
  published_at: string | null;
  updated_at: string | null;
}

function toIsoUtc(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function buildArticleDates(article: ArticleTimestamps) {
  const publishedAt = toIsoUtc(article.published_at) || toIsoUtc(article.created_at);
  const updatedAt = toIsoUtc(article.updated_at);

  return {
    publishedAt,
    modifiedAt:
      updatedAt && (!publishedAt || new Date(updatedAt) > new Date(publishedAt))
        ? updatedAt
        : publishedAt,
  };
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function imageAlt(alt: string | undefined, articleTitle: string) {
  const normalized = alt?.trim();
  return normalized || `${articleTitle} illustration`;
}

function decodeHtmlText(value: string) {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeArticleImages(html: string, articleTitle: string) {
  const seen = new Set<string>();

  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const source = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if (!source || seen.has(source)) return '';
    seen.add(source);

    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1];
    const withoutAltOrDimensions = tag
      .replace(/\s(?:alt|width|height)=["'][^"']*["']/gi, '')
      .replace(/\s(?:alt|width|height)=\S+/gi, '');
    const closed = withoutAltOrDimensions.replace(/\s*\/?\s*>$/, '');

    return `${closed} alt="${escapeAttribute(imageAlt(alt, articleTitle))}" width="1200" height="675">`;
  });
}

export function extractArticleImageUrls(ogImage: string | null | undefined, html: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();

  if (ogImage?.trim()) {
    seen.add(ogImage.trim());
    urls.push(ogImage.trim());
  }

  for (const match of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
    const src = match[1]?.trim();
    if (src && !seen.has(src)) {
      seen.add(src);
      urls.push(src);
    }
  }

  return urls;
}

export function shouldRenderArticleHero(ogImage: string | null, html: string) {
  if (!ogImage) return false;
  const sources = [...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((match) => match[1]);
  return !sources.includes(ogImage);
}

export function extractFaqs(html: string) {
  const faqHeading =
    /<h[2-6][^>]*>[\s\S]*?(?:frequently asked questions|\bfaq\b|常见问题|常见问答|常见问题解答|問與答)[\s\S]*?<\/h[2-6]>/i.exec(html);
  if (!faqHeading) return [];

  const afterHeading = html.slice((faqHeading.index || 0) + faqHeading[0].length);
  const section = afterHeading.split(/<h2\b/i, 1)[0];
  const pairs = [...section.matchAll(/<h[3-6][^>]*>([\s\S]*?)<\/h[3-6]>\s*<p[^>]*>([\s\S]*?)<\/p>/gi)];

  return pairs
    .map((pair) => ({
      question: decodeHtmlText(pair[1]),
      answer: decodeHtmlText(pair[2]),
    }))
    .filter((faq) => faq.question && faq.answer);
}
