import { http, HttpResponse } from 'msw';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Murdock from '../Murdock';
import { storeUserToStorage } from '../userStorage';
import { branchJob, failedJob, job, queuedJob, runningJob } from './jobs';
import { githubJson, githubRepoUrl, server } from './server';
import { sendMessage } from './websocket';

const allStates = 'queued running passed errored stopped';
let requests = [];

const serveJobs = (jobs) => server.use(http.get('/jobs', ({ request }) => {
    requests.push(Object.fromEntries(new URL(request.url).searchParams));
    return HttpResponse.json(jobs);
}));

// The list is displayed twice, for the small and for the large screens
const largeTable = async () => within((await screen.findAllByRole('table'))[1]);

const openList = async (path = '/') => {
    window.history.replaceState(null, '', path);
    render(<Murdock />);
    return largeTable();
};

const login = () => {
    storeUserToStorage({ login: 'maintainer', avatarUrl: 'avatar.png', token: 'secret', expiresAt: Infinity });
    server.use(http.get(githubRepoUrl, () => githubJson({ permissions: { push: true } })));
};

beforeEach(() => {
    requests = [];
    serveJobs([job]);
});

test('the jobs are displayed with their state', async () => {
    serveJobs([queuedJob, runningJob, job, failedJob, branchJob]);
    const table = await openList();
    const rows = table.getAllByRole('row').slice(1);
    expect(rows.map(row => within(row).getAllByRole('cell').at(-1).textContent)).toEqual(['Queued', 'Running', 'Success', 'Failed', 'Success']);
    expect(rows[2]).toHaveTextContent('1111111PR #12: cpu/test: add a driver');
    expect(rows[2]).toHaveTextContent('12m 34s');
    expect(rows[4]).toHaveTextContent('main @ cpu/test: add a driver');
    expect(within(rows[2]).getByRole('link', { name: '1111111' })).toHaveAttribute('href', '/details/1111111aaaaaaa');
    await waitFor(() => expect(document.title).toBe('Murdock - Dashboard'));
    expect(requests[0]).toEqual({ limit: '1', states: allStates });
});

test('the jobs are filtered by type', async () => {
    await openList();
    await userEvent.click(screen.getByLabelText('PRs'));
    await waitFor(() => expect(requests.at(-1)).toEqual({ limit: '1', states: allStates, is_pr: 'true', prstates: 'open closed' }));
    expect(window.location.search).toBe('?type=pr');
    await userEvent.click(screen.getByLabelText('Closed'));
    await waitFor(() => expect(requests.at(-1).prstates).toBe('open'));
    expect(window.location.search).toBe('?type=pr&prstates=open');
    await userEvent.click(screen.getByLabelText('Branches'));
    await waitFor(() => expect(requests.at(-1)).toEqual({ limit: '1', states: allStates, is_branch: 'true' }));
    expect(window.location.search).toBe('?type=branch');
});

test('the jobs are filtered by state', async () => {
    await openList();
    await userEvent.click(screen.getByTitle('Hide errored jobs'));
    await waitFor(() => expect(requests.at(-1).states).toBe('queued running passed stopped'));
    expect(window.location.search).toBe('?states=queued+running+passed+stopped');
});

test('the jobs are searched by commit', async () => {
    await openList();
    await userEvent.type(screen.getByPlaceholderText('Commit SHA'), 'abcdef{Enter}');
    await waitFor(() => expect(requests.at(-1).sha).toBe('abcdef'));
    expect(window.location.search).toBe('?sha=abcdef');
});

test('the filters are read in the address', async () => {
    await openList('/?type=branch&branch=main&states=passed+errored');
    expect(requests.at(-1)).toEqual({ limit: '1', states: 'passed errored', is_branch: 'true', branch: 'main' });
    expect(screen.getByPlaceholderText('Branch name')).toHaveValue('main');
});

test('more jobs are displayed on demand', async () => {
    await openList();
    await userEvent.click(screen.getByText('Show more'));
    await waitFor(() => expect(requests.at(-1).limit).toBe('2'));
    expect(window.location.search).toBe('?limit=2');
});

test('the list follows the messages of Murdock', async () => {
    serveJobs([runningJob]);
    const table = await openList();
    expect(table.getByText('collecting jobs...')).toBeInTheDocument();
    sendMessage({ cmd: 'status', uid: runningJob.uid, status: { total: 10, passed: 4, failed: 1, eta: 30 } });
    expect(await table.findByText(/\(50%\)/)).toBeInTheDocument();
    expect(table.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');

    serveJobs([job]);
    sendMessage({ cmd: 'reload' });
    expect(await table.findByText('Success')).toBeInTheDocument();
});

test.each([
    ['a finished job is restarted', job, 'Restart', 'POST', 'Job 9999999 (PR #12) started'],
    ['a running job is aborted', runningJob, 'Abort', 'DELETE', 'Stopping job 4444444 (PR #12)'],
    ['a queued job is canceled', queuedJob, 'Cancel', 'DELETE', 'Cancelling job 5555555 (PR #12)'],
])('%s by a maintainer', async (_, selectedJob, action, method, message) => {
    const actions = [];
    const answer = ({ request }) => {
        actions.push([request.method, new URL(request.url).pathname, request.headers.get('Authorization')]);
        return HttpResponse.json({ ...selectedJob, uid: '9999999fffffff' });
    };
    server.use(http.post('/job/:uid', answer), http.delete('/job/:uid', answer));
    serveJobs([selectedJob]);
    login();
    const table = await openList();
    await userEvent.click(await table.findByRole('button', { name: action }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(actions).toEqual([[method, `/job/${selectedJob.uid}`, 'secret']]);
});

test('the other users cannot control the jobs', async () => {
    const table = await openList();
    expect(table.queryByRole('button', { name: 'Restart' })).toBeNull();
});
