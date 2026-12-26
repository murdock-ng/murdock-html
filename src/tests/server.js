import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const githubRepoUrl = `https://api.github.com/repos/${import.meta.env.REACT_APP_GITHUB_REPO}`;

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization',
};

export const githubJson = (data) => HttpResponse.json(data, { headers: corsHeaders });

export const server = setupServer(
    http.get('/jobs', () => HttpResponse.json([])),
    http.options('https://api.github.com/*', () => new HttpResponse(null, { headers: corsHeaders })),
    http.get(githubRepoUrl, () => githubJson({ permissions: { push: false } })),
);
