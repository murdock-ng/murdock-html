import '@testing-library/jest-dom/vitest';

import { server } from './server';
import { FakeWebSocket } from './websocket';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
    vi.stubGlobal('WebSocket', FakeWebSocket);
    window.history.replaceState(null, '', '/');
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    server.resetHandlers();
    localStorage.clear();
    sessionStorage.clear();
});
afterAll(() => server.close());
