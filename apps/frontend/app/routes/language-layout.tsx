import { Outlet } from 'react-router';

import { Frame } from './frame';

/**
 * Puts the frame around every page. It has no error boundary of its own: a
 * failing frame must reach the root, which draws a page without it.
 */
export default function LanguageLayout() {
  return (
    <Frame>
      <Outlet />
    </Frame>
  );
}
