import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildArticleDates,
  extractArticleImageUrls,
  extractFaqs,
  normalizeArticleImages,
  shouldRenderArticleHero,
} from '../src/lib/blog/presentation.ts';

test('uses publication time and content-only modification time in UTC ISO 8601', () => {
  const scheduledThenPublished = buildArticleDates({
    created_at: '2026-12-02T08:43:12.000Z',
    published_at: '2026-12-07T00:00:00+00:00',
    updated_at: '2026-12-02T08:43:12.000Z',
  });

  assert.equal(scheduledThenPublished.publishedAt, '2026-12-07T00:00:00.000Z');
  assert.equal(scheduledThenPublished.modifiedAt, '2026-12-07T00:00:00.000Z');

  const editedAfterPublish = buildArticleDates({
    created_at: '2026-12-02T08:43:12.000Z',
    published_at: '2026-12-07T00:00:00Z',
    updated_at: '2026-12-08T10:15:30Z',
  });

  assert.equal(editedAfterPublish.publishedAt, '2026-12-07T00:00:00.000Z');
  assert.equal(editedAfterPublish.modifiedAt, '2026-12-08T10:15:30.000Z');
});

test('does not render duplicate featured image when article content already contains it', () => {
  const image = 'https://res.cloudinary.com/dxnj8mv51/image/upload/v1/siripku/articles/seo-article-img-07.png';
  assert.equal(shouldRenderArticleHero(image, `<p><img src="${image}" alt="Horned nerite snail on glass"></p>`), false);
});

test('removes duplicate images and supplies alt text plus intrinsic dimensions', () => {
  const image = 'https://res.cloudinary.com/dxnj8mv51/image/upload/v1/siripku/articles/seo-article-img-08.png';
  const html = normalizeArticleImages(
    `<p><img src="${image}"></p><p><img src="${image}" alt="duplicate"></p>`,
    'Horned Nerite Snails vs. Mystery Snails'
  );

  assert.equal((html.match(/<img\b/g) || []).length, 1);
  assert.match(html, /alt="Horned Nerite Snails vs\. Mystery Snails illustration"/);
  assert.match(html, /width="1200"/);
  assert.match(html, /height="675"/);
});

test('extracts FAQs from parenthetical FAQ headings and decodes HTML entities', () => {
  const html = `
    <h2>Overview</h2>
    <p>Intro</p>
    <h2>Frequently Asked Questions (Horned Nerites vs. Mystery Snails)</h2>
    <h3>Why don&#39;t Horned Nerites overpopulate?</h3>
    <p>They require brackish water &amp; never hatch in freshwater.</p>
    <h3>Are Mystery snails too big?</h3>
    <p>Yes&mdash;adults grow up to 5 cm.</p>
  `;

  assert.deepEqual(extractFaqs(html), [
    {
      question: "Why don't Horned Nerites overpopulate?",
      answer: 'They require brackish water & never hatch in freshwater.',
    },
    {
      question: 'Are Mystery snails too big?',
      answer: 'Yes—adults grow up to 5 cm.',
    },
  ]);
});

test('extracts deduplicated image URLs starting with ogImage', () => {
  const urls = extractArticleImageUrls(
    'https://cdn.example/1.png',
    '<img src="https://cdn.example/1.png"><img src="https://cdn.example/2.png">'
  );
  assert.deepEqual(urls, ['https://cdn.example/1.png', 'https://cdn.example/2.png']);
});
