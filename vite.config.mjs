import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    // The names of the variables, the build and the static directories are used
    // by the Docker deployment of Murdock
    envPrefix: 'REACT_APP_',
    build: {
        outDir: 'build',
        assetsDir: 'static',
    },
    css: {
        preprocessorOptions: {
            // Bootstrap 5 relies on features that Sass deprecates
            scss: { quietDeps: true, silenceDeprecations: ['import'] },
        },
    },
    server: {
        port: 3000,
        open: true,
    },
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: 'src/tests/setup.js',
    },
});
