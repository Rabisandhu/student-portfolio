/**
 * Structural tests for the University Clubs Portal.
 *
 * These run in CI before anything is deployed. They are not placeholder
 * tests: the broken-link check and the navigation consistency check catch
 * real mistakes that are easy to make when editing plain HTML by hand.
 */

const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..', 'src');
const STYLES = path.join(__dirname, '..', 'styles');

const PAGES = [
  'index.html',
  'clubs.html',
  'events.html',
  'join.html',
  'highlights.html',
];

const read = (page) => fs.readFileSync(path.join(SRC, page), 'utf8');

describe('Site structure', () => {
  test('every expected page exists', () => {
    for (const page of PAGES) {
      expect(fs.existsSync(path.join(SRC, page))).toBe(true);
    }
  });

  test('stylesheet exists and is not empty', () => {
    const css = path.join(STYLES, 'style.css');
    expect(fs.existsSync(css)).toBe(true);
    expect(fs.statSync(css).size).toBeGreaterThan(0);
  });
});

describe.each(PAGES)('%s', (page) => {
  let html;

  beforeAll(() => {
    html = read(page);
  });

  test('declares the HTML5 doctype', () => {
    expect(html.trimStart().toLowerCase().startsWith('<!doctype html>')).toBe(true);
  });

  test('sets the document language', () => {
    expect(html).toMatch(/<html[^>]+lang=["'][a-z-]+["']/i);
  });

  test('has a non-empty title', () => {
    const match = html.match(/<title>(.*?)<\/title>/is);
    expect(match).not.toBeNull();
    expect(match[1].trim().length).toBeGreaterThan(0);
  });

  test('declares a responsive viewport', () => {
    expect(html).toMatch(/<meta[^>]+name=["']viewport["']/i);
  });

  test('links the shared stylesheet', () => {
    expect(html).toMatch(/<link[^>]+href=["']\.\.\/styles\/style\.css["']/i);
  });

  test('navigation links to all five pages', () => {
    for (const target of PAGES) {
      expect(html).toContain(`href="${target}"`);
    }
  });
});

describe('Internal links', () => {
  test('no page links to an HTML file that does not exist', () => {
    const broken = [];

    for (const page of PAGES) {
      const html = read(page);
      const hrefs = [...html.matchAll(/href=["']([^"'#]+\.html)["']/gi)].map((m) => m[1]);

      for (const href of hrefs) {
        const target = path.join(SRC, href);
        if (!fs.existsSync(target)) {
          broken.push(`${page} -> ${href}`);
        }
      }
    }

    expect(broken).toEqual([]);
  });
});
