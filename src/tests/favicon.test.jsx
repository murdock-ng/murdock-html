import fs from 'node:fs';

import { http, HttpResponse } from 'msw';
import { render, waitFor } from '@testing-library/react';

import Murdock from '../Murdock';
import { failedJob, job, queuedJob, runningJob } from './jobs';
import { server } from './server';

test.each([
    ['running', runningJob, '/favicon.ico'],
    ['queued', queuedJob, '/favicon.ico'],
    ['passed', job, '/passed.png'],
    ['errored', failedJob, '/failed.png'],
])('the icon of a %s job exists', async (_, data, path) => {
    const index = new DOMParser().parseFromString(fs.readFileSync('index.html', 'utf-8'), 'text/html');
    const favicon = index.getElementById('favicon');
    expect(fs.existsSync(`public${favicon.getAttribute('href')}`)).toBe(true);
    document.head.append(favicon);
    server.use(
        http.get(`/job/${data.uid}`, () => HttpResponse.json(data)),
        http.get('/results/*', () => HttpResponse.json([])),
    );
    window.history.replaceState(null, '', `/details/${data.uid}`);
    render(<Murdock />);
    await waitFor(() => expect(document.title).toMatch(/^Murdock - PR #12/));
    expect(favicon).toHaveAttribute('href', path);
    expect(fs.existsSync(`public${path}`)).toBe(true);
    favicon.remove();
    document.title = '';
});
