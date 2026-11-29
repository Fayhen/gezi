import { describe, expect, it } from 'vitest';
import { findPresetBySlug, PRESETS } from '../../src/core/presets';
import { LOCALES } from '../../src/i18n';
import { siteMessagesFor } from '../../src/i18n/site';
import { allReadyPdfs } from '../../src/render/ready-pdfs';
import { breadcrumbList, faqPage, webApplication } from '../../src/site/structured-data';
import {
  allTemplateViews,
  blockMargins,
  relatedTemplates,
  sheetFacts,
  templateView,
} from '../../src/site/template-view';

const tian16 = findPresetBySlug('tian-zi-ge-16mm');

describe('ready-made PDFs', () => {
  it('cover every preset × A4/Letter × four styles, each at its own path', () => {
    const paths = allReadyPdfs().map((pdf) => pdf.path);
    expect(paths).toHaveLength(PRESETS.length * 2 * 4);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('model page view', () => {
  it('reads the numbers of the sheet from the layout', () => {
    if (!tian16) throw new Error('tian-16 missing');
    const view = templateView(tian16, 'en');
    expect(view.fullName).toBe('田字格 16\u00a0mm');
    expect(view.papers.A4.summary.cellsPerPage).toBe(165);
    expect(blockMargins(view.papers.A4.page)).toEqual({
      top: 28.5,
      right: 17,
      bottom: 28.5,
      left: 17,
    });
    expect(sheetFacts(view, 'en').map((fact) => fact.value)).toEqual([
      '16 mm',
      '11 × 15 = 165 on A4 · 11 × 15 = 165 on Letter',
      'Red #D23F31 · guides #E89A92',
      '17 mm at the sides · 28.5 mm at the top and bottom',
    ]);
  });

  it.each(LOCALES)('gives every preset a page view in %s', (locale) => {
    const views = allTemplateViews(locale);
    expect(views.map((view) => view.href)).toEqual(
      PRESETS.map((preset) => expect.stringContaining(`/${preset.slug}/`)),
    );
    for (const view of views) {
      expect(siteMessagesFor(locale).template.purpose[view.contentKind]).toBeTruthy();
    }
  });

  it('relates a model first to others of the same family', () => {
    if (!tian16) throw new Error('tian-16 missing');
    const related = relatedTemplates(templateView(tian16, 'en'), 'en');
    expect(related.slice(0, 2).map((view) => view.preset.id)).toEqual(['tian-20', 'tian-12']);
  });
});

describe('structured data', () => {
  it('builds a FAQPage with one answer per question', () => {
    const data = faqPage([{ q: 'Question?', a: 'Answer.' }], 'en');
    expect(JSON.parse(JSON.stringify(data))).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'en',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Question?',
          acceptedAnswer: { '@type': 'Answer', text: 'Answer.' },
        },
      ],
    });
  });

  it('builds a breadcrumb with absolute URLs and positions from 1', () => {
    const data = breadcrumbList([
      { label: 'Templates', path: '/gezi/en/templates/' },
      { label: '田字格 16 mm', path: '/gezi/en/tian-zi-ge-16mm/' },
    ]);
    expect(data.itemListElement.map((item) => [item.position, item.item])).toEqual([
      [1, 'https://fayhen.github.io/gezi/en/templates/'],
      [2, 'https://fayhen.github.io/gezi/en/tian-zi-ge-16mm/'],
    ]);
  });

  it('describes the editor as a free web application', () => {
    const data = webApplication({
      name: 'Gézi',
      description: 'd',
      path: '/gezi/en/',
      locale: 'en',
    });
    expect(data).toMatchObject({
      '@type': 'WebApplication',
      url: 'https://fayhen.github.io/gezi/en/',
      offers: { price: '0' },
    });
  });
});
