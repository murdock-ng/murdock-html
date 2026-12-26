import reactHooks from 'eslint-plugin-react-hooks';

const browserGlobals = [
    'URL', 'URLSearchParams', 'console', 'document', 'localStorage', 'sessionStorage', 'setTimeout', 'window',
];
const testGlobals = [
    'CloseEvent', 'DOMParser', 'Event', 'MessageEvent',
    'afterAll', 'afterEach', 'beforeAll', 'beforeEach', 'describe', 'expect', 'test', 'vi',
];
const readonly = names => Object.fromEntries(names.map(name => [name, 'readonly']));

export default [
    { ignores: ['build/', 'coverage/', 'public/'] },
    {
        files: ['**/*.{js,jsx,mjs}'],
        languageOptions: {
            parserOptions: { ecmaFeatures: { jsx: true } },
            globals: readonly(browserGlobals),
        },
        plugins: { 'react-hooks': reactHooks },
        rules: {
            'eqeqeq': 'error',
            'no-undef': 'error',
            'no-unused-vars': ['error', { args: 'none' }],
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'error',
        },
    },
    {
        files: ['src/tests/**'],
        languageOptions: { globals: readonly(testGlobals) },
    },
];
