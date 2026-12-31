import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** Every built script and stylesheet under `directory`, as one text. */
async function builtText(directory: string, type: RegExp): Promise<string> {
  const root = fileURLToPath(new URL(`../${directory}`, import.meta.url));
  const names = await readdir(root, { recursive: true });
  const texts = await Promise.all(
    names
      .filter((name) => type.test(name))
      .map((name) => readFile(`${root}/${name}`, 'utf8')),
  );
  return texts.join('\n');
}

/** Utility classes and texts that only the design review and tests use. */
const reviewClasses = [
  '.h-36',
  '.wrap-anywhere',
  '.min-w-40',
  '.mt-3',
  // Named only by a component's own test.
  '.overflow-hidden',
];
const reviewTexts = [
  'BK-0042-02',
  'Compositions/Book card',
  'Components/Button',
  'لا يوجد غلاف',
];

/** `frontend:test:e2e` builds the application and the stories first. */
describe('the application build', () => {
  it('holds no stylesheet rule made only for the design review', async () => {
    const stories = await builtText('storybook-static', /\.css$/);
    const application = await builtText('build', /\.css$/);

    for (const name of reviewClasses) {
      // Present in the stories, so its absence below means something.
      expect(stories).toContain(`${name}{`);
      expect(application).not.toContain(`${name}{`);
    }
    // The theme itself is still there.
    expect(application).toContain('--background:');
  });

  it('holds no story, composition or Storybook file', async () => {
    const stories = await builtText('storybook-static', /\.js$/);
    const application = await builtText('build', /\.(js|css|json)$/);

    for (const text of reviewTexts) {
      expect(stories).toContain(text);
      expect(application).not.toContain(text);
    }
    expect(application).not.toMatch(/storybook|design-review/i);
  });
});
