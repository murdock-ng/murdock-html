import { act } from '@testing-library/react';

const sockets = new Set();

/** Client side of a websocket whose server is the test */
export class FakeWebSocket {
    constructor(url) {
        this.url = url;
        this.readyState = 0;
        sockets.add(this);
        setTimeout(() => act(() => {
            this.readyState = 1;
            this.onopen?.(new Event('open'));
        }));
    }

    close() {
        this.readyState = 3;
        sockets.delete(this);
        this.onclose?.(new CloseEvent('close'));
    }
}

/** Send a message to the application, like Murdock does to all its clients */
export const sendMessage = (message) => act(() => {
    sockets.forEach(socket => socket.onmessage(new MessageEvent('message', { data: JSON.stringify(message) })));
});
