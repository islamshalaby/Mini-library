import { CSPProvider } from '@base-ui/react/csp-provider';
import { startTransition, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HydratedRouter } from 'react-router/dom';

// The browser hides the attribute of a nonce and keeps the value as a property.
const nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce;

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <CSPProvider nonce={nonce}>
        <HydratedRouter />
      </CSPProvider>
    </StrictMode>,
  );
});
