import axios from 'axios';

import { murdockHttpBaseUrl } from './constants';

const authorizeUrl = 'https://github.com/login/oauth/authorize';
const userUrl = 'https://api.github.com/user';
const stateKey = 'githubLoginState';

/**
 * Open the login page of GitHub, which then comes back to the current page with
 * a code and the given state in its address.
 */
export const startGithubLogin = () => {
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    const state = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem(stateKey, state);
    const params = new URLSearchParams({
        client_id: import.meta.env.REACT_APP_MURDOCK_GITHUP_APP_CLIENT_ID,
        redirect_uri: window.location.href,
        scope: 'read:user',
        state: state,
    });
    window.location.assign(`${authorizeUrl}?${params}`);
};

/**
 * Take the code out of the address of the page when GitHub comes back from the
 * login page.
 *
 * @returns {string|null} the code, or null if there is no login to complete
 */
export const takeGithubLoginCode = () => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('code') && !params.has('error')) {
        return null;
    }

    const code = params.get('code');
    const state = params.get('state');
    const expectedState = sessionStorage.getItem(stateKey);
    sessionStorage.removeItem(stateKey);
    ['code', 'state', 'error', 'error_description', 'error_uri'].forEach(name => params.delete(name));
    const search = params.size ? `?${params}` : '';
    window.history.replaceState(null, '', `${window.location.pathname}${search}`);

    return (expectedState && state === expectedState) ? code : null;
};

/**
 * Get the token of the user from Murdock and the profile of the user from GitHub.
 *
 * @param {string} code
 * @returns {Promise<{login: string, avatarUrl: string, token: string, expiresAt: number}>}
 */
export const fetchGithubUser = async (code) => {
    const { data: { token } } = await axios.get(`${murdockHttpBaseUrl}/github/authenticate/${code}`);
    const { data: profile } = await axios.get(userUrl, { headers: { Authorization: `token ${token}` } });
    return {
        login: profile.login,
        avatarUrl: profile.avatar_url,
        token: token,
        expiresAt: Infinity,
    };
};
