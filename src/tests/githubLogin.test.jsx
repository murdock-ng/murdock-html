import { http, HttpResponse } from 'msw';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Murdock from '../Murdock';
import { startGithubLogin, takeGithubLoginCode } from '../githubLogin';
import { getUserFromStorage } from '../userStorage';
import { githubJson, githubRepoUrl, server } from './server';

describe('address of the page', () => {
    const openPage = (path) => window.history.replaceState(null, '', path);

    const startLogin = () => {
        const assign = vi.fn();
        vi.stubGlobal('location', { href: window.location.href, assign: assign });
        startGithubLogin();
        vi.unstubAllGlobals();
        return new URL(assign.mock.lastCall[0]);
    };

    test('GitHub comes back to the current page after the login', () => {
        openPage('/details/123?type=pr');
        const url = startLogin();
        expect(`${url.origin}${url.pathname}`).toBe('https://github.com/login/oauth/authorize');
        expect(Object.fromEntries(url.searchParams)).toEqual({
            client_id: import.meta.env.REACT_APP_MURDOCK_GITHUP_APP_CLIENT_ID,
            redirect_uri: 'http://localhost:3000/details/123?type=pr',
            scope: 'read:user',
            state: expect.stringMatching(/^[0-9a-f]{32}$/),
        });
    });

    test('the code is taken once', () => {
        const state = startLogin().searchParams.get('state');
        openPage(`/details/123?type=pr&code=abc&state=${state}`);
        expect(takeGithubLoginCode()).toBe('abc');
        expect(window.location.href).toBe('http://localhost:3000/details/123?type=pr');
        openPage(`/details/123?type=pr&code=abc&state=${state}`);
        expect(takeGithubLoginCode()).toBeNull();
    });

    test.each([
        ['another state', '?code=abc&state=other'],
        ['no state', '?code=abc'],
        ['a refused login', '?error=access_denied&error_description=refused&state=other'],
    ])('there is no code with %s', (_, search) => {
        startLogin();
        openPage(`/${search}`);
        expect(takeGithubLoginCode()).toBeNull();
        expect(window.location.href).toBe('http://localhost:3000/');
    });

    test('the other parameters are kept', () => {
        openPage('/?type=pr&states=passed+errored');
        expect(takeGithubLoginCode()).toBeNull();
        expect(window.location.search).toBe('?type=pr&states=passed+errored');
    });
});

describe('user of the application', () => {
    const loginButton = { name: 'Login with GitHub' };

    test('the user is logged in with the code', async () => {
        const tokens = [];
        const answer = (data) => ({ request }) => {
            tokens.push(request.headers.get('Authorization'));
            return githubJson(data);
        };
        server.use(
            http.get('/github/authenticate/abc', () => HttpResponse.json({ token: 'secret' })),
            http.get('https://api.github.com/user', answer({ login: 'someone', avatar_url: 'https://example.org/avatar.png' })),
            http.get(githubRepoUrl, answer({ permissions: { push: true } })),
        );
        render(<Murdock loginCode="abc" />);
        const avatar = await screen.findByAltText('GitHub Avatar');
        expect(avatar).toHaveAttribute('title', 'someone');
        expect(avatar).toHaveAttribute('src', 'https://example.org/avatar.png');
        expect(await screen.findByText('Maintainer')).toBeInTheDocument();
        expect(tokens).toEqual(['token secret', 'token secret']);
        expect(getUserFromStorage()).toMatchObject({ login: 'someone', token: 'secret' });

        await userEvent.click(screen.getByText('Logout'));
        expect(await screen.findByRole('button', loginButton)).toBeInTheDocument();
        expect(getUserFromStorage().login).toBe('anonymous');
    });

    test('the login button stays when the login fails', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        server.use(http.get('/github/authenticate/abc', () => new HttpResponse(null, { status: 500 })));
        render(<Murdock loginCode="abc" />);
        await waitFor(() => expect(error).toHaveBeenCalled());
        expect(screen.getByRole('button', loginButton)).toBeInTheDocument();
        expect(getUserFromStorage().login).toBe('anonymous');
    });

    test('no request is sent to GitHub for the anonymous users', async () => {
        const requests = [];
        server.events.on('request:start', ({ request }) => requests.push(request.url));
        render(<Murdock />);
        expect(await screen.findByRole('button', loginButton)).toBeInTheDocument();
        await screen.findByText('No job matching');
        expect(requests.filter(url => url.includes('github'))).toEqual([]);
        server.events.removeAllListeners();
    });
});
