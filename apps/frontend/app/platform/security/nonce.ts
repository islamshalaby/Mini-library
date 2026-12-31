import { createContext } from 'react-router';

/**
 * The one-time value of the content policy (TD-075) for the request being
 * rendered. It is `null` where no policy is sent, as in development. The default
 * cannot be `undefined`: React Router then throws when nothing has set it.
 */
export const cspNonceContext = createContext<string | null>(null);
