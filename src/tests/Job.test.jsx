import { http, HttpResponse } from 'msw';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Murdock from '../Murdock';
import { storeUserToStorage } from '../userStorage';
import { branchJob, failedJob, failure, job, queuedJob, result, runningJob, stats } from './jobs';
import { githubJson, githubRepoUrl, server } from './server';
import { sendMessage } from './websocket';

let requests = [];

const serveJob = (path, data, results = {}) => server.use(
    http.get(new RegExp(`/job/${path}$`), () => {
        requests.push(path);
        return HttpResponse.json(data);
    }),
    http.get('/results/:uid/output.txt', () => HttpResponse.text('job output')),
    http.get('/results/:uid/:file', ({ params }) => HttpResponse.json(results[params.file] ?? [])),
);

const openPage = (path) => {
    window.history.replaceState(null, '', path);
    render(<Murdock />);
};

const panel = (name) => document.getElementById(name);

beforeEach(() => {
    requests = [];
});

test('a job is displayed with its builds', async () => {
    serveJob(job.uid, job, {
        'builds.json': [{ application: result.application, build_success: 3, build_failures: 0 }],
        'stats.json': stats,
    });
    openPage(`/details/${job.uid}`);
    const title = await screen.findByRole('link', { name: 'PR #12: cpu/test: add a driver' });
    expect(title).toHaveAttribute('href', job.prinfo.url);
    expect(screen.getByText('Area: cpu')).toBeInTheDocument();
    expect(screen.getByText('12m 34s')).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Murdock - PR #12 - 0123456 - Passed'));
    await waitFor(() => expect(panel('builds')).toHaveClass('active'));
    const application = within(panel('builds')).getByRole('link');
    expect(application).toHaveAttribute('href', `/details/${job.uid}/builds/examples:basic:hello-world`);
    expect(application).toHaveTextContent('examples/basic/hello-world3 success');
});

test.each([
    ['pr/12', job, 'PR #12: cpu/test: add a driver'],
    ['branch/main', branchJob, 'main @ cpu/test: add a driver'],
    ['branch/feature%2Ftest%231', { ...branchJob, ref: 'refs/heads/feature/test#1' }, 'feature/test#1 @ cpu/test: add a driver'],
    ['tag/v1.0', { ...branchJob, ref: 'refs/tags/v1.0' }, 'v1.0 @ cpu/test: add a driver'],
    [`commit/${job.commit.sha}`, job, 'PR #12: cpu/test: add a driver'],
])('the last job is displayed with the address %s', async (path, data, title) => {
    serveJob(path, data);
    openPage(`/details/${path}`);
    expect(await screen.findByRole('link', { name: title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Details' }));
    expect(window.location.pathname).toBe(`/details/${path}/details`);
    await waitFor(() => expect(panel('details')).toHaveClass('active'));
    expect(requests).toEqual([path]);
});

test('the tabs change the address and do not load the job again', async () => {
    serveJob(job.uid, job, { 'stats.json': stats });
    openPage(`/details/${job.uid}`);
    expect(await screen.findByText('job output')).toBeInTheDocument();
    const count = requests.length;
    for (const [name, content] of [['Details', 'CI_PULL_NR'], ['Artifacts', 'output.txt'], ['Stats', 'worker-1'], ['Output', 'job output']]) {
        await userEvent.click(await screen.findByRole('tab', { name: name }));
        const id = name.toLowerCase();
        expect(window.location.pathname).toBe(`/details/${job.uid}/${id}`);
        await waitFor(() => expect(panel(id)).toHaveClass('active'));
        expect(panel(id)).toHaveTextContent(content);
        expect(document.querySelectorAll('.tab-pane.active')).toHaveLength(1);
    }
    expect(requests).toHaveLength(count);
});

test('the workers are filtered in the stats', async () => {
    serveJob(job.uid, job, { 'stats.json': stats });
    openPage(`/details/${job.uid}/stats`);
    await userEvent.type(await screen.findByPlaceholderText('Filter workers'), 'worker-2');
    expect(screen.getByText('Workers (1)')).toBeInTheDocument();
    expect(screen.queryByText('worker-1')).toBeNull();
});

test('the failed builds are displayed with their output', async () => {
    serveJob(failedJob.uid, failedJob, {
        'builds.json': [{ application: failure.application, build_success: 0, build_failures: 1 }],
        'build_failures.json': [failure, { ...failure, target: 'samr21-xpro' }],
        'stats.json': stats,
    });
    server.use(http.get(`/results/${failedJob.uid}/output/builds/tests/unittests/:file`, ({ params }) => HttpResponse.text(`output of ${params.file}`)));
    openPage(`/details/${failedJob.uid}`);
    expect(await screen.findByText('Failed builds (2/2)')).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Murdock - PR #12 - 0123456 - Failed'));
    await userEvent.type(screen.getByPlaceholderText('Filter failed builds'), 'nrf52');
    expect(screen.queryByText('samr21-xpro:gnu')).toBeNull();
    await userEvent.click(screen.getByTitle('Show output'));
    expect(await screen.findByText('output of nrf52840dk:gnu.txt')).toBeInTheDocument();
    expect(screen.getByTitle('Hide output')).toBeInTheDocument();
});

test('a running job follows the messages of Murdock', async () => {
    serveJob(runningJob.uid, runningJob);
    openPage(`/details/${runningJob.uid}`);
    expect(await screen.findByText('collecting jobs')).toBeInTheDocument();
    sendMessage({ cmd: 'output', uid: runningJob.uid, line: 'line 2\n' });
    sendMessage({ cmd: 'output', uid: 'other', line: 'line of another job\n' });
    expect(await within(panel('output')).findByText(/line 2/)).toHaveTextContent('line 1 line 2');
    sendMessage({ cmd: 'status', uid: runningJob.uid, status: { total: 10, passed: 4, failed: 1, failed_builds: [failure] } });
    expect(await screen.findByText('fail: 1 pass: 4 done: 5/10')).toBeInTheDocument();
    expect(screen.getByText('Failed builds (1)')).toBeInTheDocument();

    serveJob(runningJob.uid, { ...job, uid: runningJob.uid });
    sendMessage({ cmd: 'reload' });
    expect(await screen.findByText('Success')).toBeInTheDocument();
});

test('the new job is opened after a restart', async () => {
    const newJob = { ...queuedJob, uid: '9999999fffffff' };
    serveJob(job.uid, job);
    serveJob(newJob.uid, newJob);
    server.use(
        http.post(`/job/${job.uid}`, () => HttpResponse.json(newJob)),
        http.get(githubRepoUrl, () => githubJson({ permissions: { push: true } })),
    );
    storeUserToStorage({ login: 'maintainer', avatarUrl: 'avatar.png', token: 'secret', expiresAt: Infinity });
    openPage(`/details/${job.uid}`);
    await userEvent.click(await screen.findByTitle('Restart'));
    expect(await screen.findByText('Queued')).toBeInTheDocument();
    expect(window.location.pathname).toBe(`/details/${newJob.uid}`);
    expect(screen.getByText('Job 9999999 (PR #12) started')).toBeInTheDocument();
});

test('the issues are links in the commit message', async () => {
    serveJob(job.uid, job);
    openPage(`/details/${job.uid}`);
    const link = await screen.findByRole('link', { name: '#42' });
    expect(link).toHaveAttribute('href', 'https://github.com/RIOT-OS/RIOT/issues/42');
    expect(link.closest('div')).toHaveTextContent('It fixes #42 and #43.');
});

test('the commit message is not used as HTML', async () => {
    const message = 'cpu/test: <b>fix</b> #42\n\nSee #42 <img src="x" />';
    serveJob(job.uid, { ...job, commit: { ...job.commit, message: message } });
    openPage(`/details/${job.uid}`);
    const links = await screen.findAllByRole('link', { name: '#42' });
    expect(links).toHaveLength(2);
    expect(links[0].parentElement).toHaveTextContent('cpu/test: <b>fix</b> #42');
    expect(links[1].parentElement).toHaveTextContent('See #42 <img src="x" />');
    expect(screen.queryByRole('img')).toBeNull();
});
