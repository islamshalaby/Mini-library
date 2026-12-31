import { describe, expect, it } from 'vitest';

import theme from './app.css?raw';

/** Every authored style source: the theme file and the application's modules. */
const authored = import.meta.glob<string>(
  ['../../**/*.{ts,tsx,css}', '!../../**/*.spec.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
);

/** The `--name: value` pairs of the first block opened by `selector`. */
function declarationsOf(selector: string): Record<string, string> {
  const start = theme.indexOf(`${selector} {`);
  const block = theme.slice(start, theme.indexOf('}', start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.replace(/\s+/g, ' ').trim(),
    ]),
  );
}

/** Copied from `docs/Engineering/design-system/002-design-tokens.md`. */
const documentedTokens = {
  background: '#ffffff',
  foreground: '#171717',
  card: '#ffffff',
  'card-foreground': '#171717',
  popover: '#ffffff',
  'popover-foreground': '#171717',
  primary: '#000000',
  'primary-foreground': '#ffffff',
  secondary: '#f5f5f5',
  'secondary-foreground': '#171717',
  muted: '#f5f5f5',
  'muted-foreground': '#525252',
  accent: '#e5e5e5',
  'accent-foreground': '#171717',
  destructive: '#000000',
  'destructive-foreground': '#ffffff',
  border: '#000000',
  input: '#000000',
  ring: '#000000',
  'focus-gap': '#ffffff',
  'disabled-background': '#e5e5e5',
  'disabled-foreground': '#525252',
  radius: '0px',
  'stroke-control': '2px',
  'stroke-display': '3px',
  'stroke-separator': '1px',
  'focus-gap-width': '2px',
  'focus-frame-width': '3px',
  'control-min-height': '44px',
  'control-large-height': '52px',
  'textarea-min-height': '120px',
  'page-max-width': '1200px',
  'page-gutter': '16px',
  'page-gutter-wide': '24px',
  'motion-duration': '120ms',
  'font-ui': 'Arial, Tahoma, sans-serif',
  'line-height-body': '1.6',
  'shadow-x': '4px',
  'shadow-brutal-value': 'var(--shadow-x) 4px 0 0 #000000',
  'shadow-pressed-value': '0 0 0 0 #000000',
};

describe('theme tokens', () => {
  it('holds the documented token values', () => {
    expect(declarationsOf(':root')).toEqual(documentedTokens);
  });

  it('flips the hard shadow when the page reads right to left', () => {
    // The build rewrites `:dir(rtl)` into a list of languages; the attribute
    // selector follows the page's direction itself.
    expect(declarationsOf(":root[dir='rtl']")).toEqual({ 'shadow-x': '-4px' });
    expect(theme).not.toMatch(/:dir\([^)]*\)\s*\{/);
  });

  it('gives Arabic text its taller line height', () => {
    expect(declarationsOf(':root:lang(ar)')).toEqual({
      'line-height-body': '1.75',
    });
  });

  it('removes the default palette and names every color token', () => {
    expect(theme).toContain('--color-*: initial;');
    const mapped = declarationsOf('@theme inline');
    for (const [name, value] of Object.entries(documentedTokens)) {
      if (/^#[0-9a-f]{6}$/.test(value)) {
        expect(mapped[`color-${name}`]).toBe(`var(--${name})`);
      }
    }
  });
});

describe('authored styles', () => {
  const sources = Object.entries(authored);

  it('reads the theme file and the modules', () => {
    expect(Object.keys(authored)).toContain('./app.css');
    expect(authored['./app.css']).toBe(theme);
    expect(theme.length).toBeGreaterThan(0);
  });

  it.each(sources)('%s uses neutral colors only', (_, source) => {
    for (const [hex] of source.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
      const digits =
        hex.length === 4 ? [...hex.slice(1)] : hex.slice(1).match(/../g);
      expect(new Set(digits).size, hex).toBe(1);
    }
    expect(source).not.toMatch(/\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/);
  });

  it.each(sources)('%s has no dark theme and no remote font', (_, source) => {
    expect(source).not.toMatch(/\bdark:|\.dark\b|prefers-color-scheme/);
    expect(source).not.toMatch(/@font-face|fontsource|fonts\.googleapis/);
  });

  it.each(sources.filter(([path]) => path.endsWith('.tsx')))(
    '%s takes color, shape and side from tokens and logical positions',
    (_, source) => {
      expect(source).not.toMatch(/\b(?:bg|text|border)-(?:black|white)\b/);
      expect(source).not.toMatch(/-\[#/);
      expect(source).not.toMatch(/\brounded-/);
      expect(source).not.toMatch(
        /(?<![\w-])-?(?:ml|mr|pl|pr|left|right|border-l|border-r)-[\w[(]|\btext-(?:left|right)\b/,
      );
    },
  );
});
