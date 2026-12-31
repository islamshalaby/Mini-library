/*
 * Functions that run inside the browser page. Each one is sent to the page on
 * its own, so none may use anything declared outside its body.
 */

/** Colors the project's styles put on the page that are not a shade of gray. */
export function coloredStyles(): string[] {
  const neutral = (color: string) => {
    const [name, body] = color.split('(');
    const parts = body.split(/[\s,/)]+/).filter(Boolean);
    if (name === 'rgb' || name === 'rgba') {
      return parts[0] === parts[1] && parts[1] === parts[2];
    }
    if (name === 'oklab') {
      return Math.abs(+parts[1]) < 0.002 && Math.abs(+parts[2]) < 0.002;
    }
    if (name === 'oklch') return +parts[1] < 0.002;
    return name === 'color' && parts[1] === parts[2] && parts[2] === parts[3];
  };
  const found: string[] = [];
  const elements = document.querySelectorAll(
    'html, body, #storybook-root *, [data-base-ui-portal] *',
  );
  for (const element of elements) {
    if (!element.checkVisibility()) continue;
    const style = getComputedStyle(element);
    const values = [
      style.color,
      style.backgroundColor,
      style.boxShadow,
      style.fill,
      style.stroke,
    ];
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      if (parseFloat(style[`border${side}Width`]) > 0) {
        values.push(style[`border${side}Color`]);
      }
    }
    if (style.outlineStyle !== 'none') values.push(style.outlineColor);
    if (element.matches('input')) {
      values.push(getComputedStyle(element, '::placeholder').color);
    }
    for (const value of values) {
      for (const [color] of value.matchAll(
        /(?:rgba?|oklab|oklch|lab|lch|hsla?|color)\([^)]*\)/g,
      )) {
        if (!neutral(color)) found.push(`${element.tagName} ${color}`);
      }
    }
  }
  return found;
}

/** Visible text whose contrast with the surface behind it is under 4.5:1. */
export function faintText(): string[] {
  const channels = (color: string) =>
    (color.match(/[\d.]+/g) ?? []).map(Number);
  const luminance = (color: number[]) => {
    const [r, g, b] = color.slice(0, 3).map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const surface = (element: Element | null): number[] => {
    for (; element; element = element.parentElement) {
      const color = getComputedStyle(element).backgroundColor;
      const [, , , alpha = 1] = channels(color);
      if (alpha === 1) return channels(color);
    }
    return [255, 255, 255];
  };
  const found: string[] = [];
  const elements = document.querySelectorAll(
    '#storybook-root *, [data-base-ui-portal] *',
  );
  for (const element of elements) {
    const input = element instanceof HTMLInputElement ? element : null;
    const text = input
      ? input.value || input.placeholder
      : [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent?.trim())
          .join('');
    if (!text || !element.checkVisibility({ visibilityProperty: true })) {
      continue;
    }
    const style =
      input && !input.value
        ? getComputedStyle(input, '::placeholder')
        : getComputedStyle(element);
    const pair = [channels(style.color), surface(element)].map(luminance);
    const ratio = (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
    if (ratio < 4.5) found.push(`"${text}" ${ratio.toFixed(2)}:1`);
  }
  return found;
}

/** Content cut off, pushed off the screen or too small to touch. */
export function layoutProblems(): string[] {
  const found: string[] = [];
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width) {
    found.push(
      `page scrolls sideways: ${document.documentElement.scrollWidth}`,
    );
  }
  const elements = document.querySelectorAll<HTMLElement>(
    '#storybook-root *, [data-base-ui-portal] *',
  );
  for (const element of elements) {
    if (!element.checkVisibility({ visibilityProperty: true })) continue;
    const box = element.getBoundingClientRect();
    // Visually hidden helpers are a single pixel on purpose.
    if (box.width <= 1) continue;
    const name = `${element.tagName} "${element.textContent?.slice(0, 30)}"`;
    const scrolls = element.closest('[data-slot="table-container"]');
    if (!scrolls && (box.left < -0.5 || box.right > width + 0.5)) {
      found.push(`off the screen: ${name}`);
    }
    const style = getComputedStyle(element);
    const cuts = [style.overflowX, style.overflowY].some(
      (value) => value === 'hidden' || value === 'clip',
    );
    if (
      cuts &&
      element.tagName !== 'INPUT' &&
      (element.scrollWidth > element.clientWidth + 1 ||
        element.scrollHeight > element.clientHeight + 1)
    ) {
      found.push(`cut off: ${name}`);
    }
    if (
      element.matches('button, a, label, p, h2, th, td') &&
      element.clientWidth > 0 &&
      element.scrollWidth > element.clientWidth + 1
    ) {
      found.push(`text wider than its box: ${name}`);
    }
    if (
      element.matches('button, a, input') &&
      (box.width < 43.5 || box.height < 43.5)
    ) {
      found.push(`target ${box.width}x${box.height}: ${name}`);
    }
  }
  return found;
}

/**
 * Marks what the keyboard has to reach in the open dialog, or else in the
 * story: its controls, and tables that scroll. Returns how many there are.
 */
export function markStops(): number {
  const root =
    document.querySelector('[role="alertdialog"]') ??
    document.querySelector('#storybook-root')!;
  const tables = [
    ...root.querySelectorAll('[data-slot="table-container"]'),
  ].filter((box) => box.scrollWidth > box.clientWidth);
  const stops = [
    ...root.querySelectorAll(
      'button:not(:disabled), a[href], input:not(:disabled)',
    ),
    ...tables,
  ];
  for (const stop of stops) stop.setAttribute('data-stop', 'waiting');
  return stops.length;
}

/** Records that the focused element is one of the marked stops. */
export function reachStop(): boolean {
  const element = document.activeElement;
  if (!element?.hasAttribute('data-stop')) return false;
  element.setAttribute('data-stop', 'reached');
  return true;
}

export function unreachedStops(): string[] {
  return [...document.querySelectorAll('[data-stop="waiting"]')].map(
    (element) =>
      `never focused: ${element.tagName} "${element.textContent?.slice(0, 30)}"`,
  );
}

/** What is wrong with the focus frame of the element that has the focus. */
export function focusProblems(forced: boolean): string[] {
  const element = document.activeElement as HTMLElement;
  const name = `${element.tagName} "${element.textContent?.slice(0, 30)}"`;
  const found: string[] = [];
  const style = getComputedStyle(element);
  if (style.outlineStyle !== 'solid' || style.outlineWidth !== '3px') {
    found.push(`no frame: ${name}`);
  }
  // Forced colors replace both colors and drop the shadow that draws the gap.
  if (!forced) {
    // A black section turns the frame around: white on black, black gap.
    const inverted = element.closest('[data-surface="inverted"]');
    const [frame, gap] = inverted
      ? ['rgb(255, 255, 255)', 'rgb(0, 0, 0)']
      : ['rgb(0, 0, 0)', 'rgb(255, 255, 255)'];
    if (style.outlineColor !== frame) {
      found.push(`frame color ${style.outlineColor}: ${name}`);
    }
    if (!style.boxShadow.includes(`${gap} 0px 0px 0px 2px`)) {
      found.push(`no white gap ${style.boxShadow}: ${name}`);
    }
  }
  const box = element.getBoundingClientRect();
  const reach = 5;
  for (let parent = element.parentElement; parent;) {
    const { overflow, position } = getComputedStyle(parent);
    // The page's own overflow scrolls the window; it does not cut anything.
    const clips =
      overflow !== 'visible' &&
      parent !== document.documentElement &&
      parent !== document.body;
    if (clips) {
      const edge = parent.getBoundingClientRect();
      if (
        box.left - reach < edge.left ||
        box.right + reach > edge.right ||
        box.top - reach < edge.top ||
        box.bottom + reach > edge.bottom
      ) {
        found.push(`frame clipped by ${parent.tagName}: ${name}`);
      }
    }
    // Nothing above a fixed box, such as a dialog, can cut its content.
    parent = position === 'fixed' ? null : parent.parentElement;
  }
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  for (const [px, py] of [
    [x, box.top - 3.5],
    [x, box.bottom + 3.5],
    [box.left - 3.5, y],
    [box.right + 3.5, y],
    [x, y],
  ]) {
    const hit = document.elementFromPoint(px, py);
    if (hit && !hit.contains(element) && !element.contains(hit)) {
      found.push(`covered by ${hit.tagName}: ${name}`);
    }
  }
  return found;
}

/** Anything that still moves. */
export function movingElements(): string[] {
  return [
    ...document.querySelectorAll('#storybook-root *, [data-base-ui-portal] *'),
  ]
    .filter((element) => {
      const style = getComputedStyle(element);
      const eases =
        style.transitionProperty !== 'none' &&
        style.transitionDuration.split(', ').some((time) => time !== '0s');
      return eases || style.animationName !== 'none';
    })
    .map((element) => `${element.tagName} ${element.getAttribute('class')}`);
}
