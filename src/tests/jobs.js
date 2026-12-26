const commit = {
    sha: '0123456789abcdef0123456789abcdef01234567',
    message: 'cpu/test: add a driver\n\nIt fixes #42 and #43.',
    author: 'contributor',
};

export const job = {
    uid: '1111111aaaaaaa',
    state: 'passed',
    commit: commit,
    prinfo: {
        title: 'cpu/test: add a driver',
        number: 12,
        url: 'https://github.com/RIOT-OS/RIOT/pull/12',
        labels: ['Area: cpu', 'CI: ready for build'],
        state: 'open',
        is_merged: false,
    },
    creation_time: 1700000000,
    runtime: 754.2,
    status: { status: 'finished' },
    output: 'job output',
    output_text_url: '/results/1111111aaaaaaa/output.txt',
    trigger: 'pr (labeled)',
    triggered_by: 'maintainer',
    fasttracked: false,
    env: { CI_PULL_NR: '12', CI_BUILD_TREE: 'abcdef' },
    artifacts: ['output.txt'],
};

export const failedJob = { ...job, uid: '2222222bbbbbbb', state: 'errored' };

export const branchJob = { ...job, uid: '3333333ccccccc', prinfo: undefined, ref: 'refs/heads/main' };

export const runningJob = {
    ...job,
    uid: '4444444ddddddd',
    state: 'running',
    output: 'line 1\n',
    output_text_url: undefined,
    artifacts: undefined,
    status: { status: 'collecting jobs' },
};

export const queuedJob = { ...runningJob, uid: '5555555eeeeeee', state: 'queued', output: '', status: { status: '' } };

export const result = {
    application: 'examples/basic/hello-world',
    target: 'native64',
    toolchain: 'gnu',
    worker: 'worker-1',
    runtime: 12.345,
    status: true,
};

export const failure = { ...result, application: 'tests/unittests', target: 'nrf52840dk', status: false };

export const stats = {
    total_jobs: 2,
    total_builds: 2,
    total_tests: 0,
    total_time: 24.69,
    workers: [
        { name: 'worker-1', runtime_avg: 12.3, runtime_min: 10.1, runtime_max: 14.5, total_cpu_time: 24.6, jobs_passed: 1, jobs_failed: 1, jobs_count: 2 },
        { name: 'worker-2', runtime_avg: 1, runtime_min: 1, runtime_max: 1, total_cpu_time: 1, jobs_passed: 1, jobs_failed: 0, jobs_count: 1 },
    ],
};
