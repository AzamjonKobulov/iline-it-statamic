import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const appUrl = env.APP_URL || 'http://127.0.0.1:8080';

    return {
        plugins: [
            laravel({
                input: ['resources/css/site.css', 'resources/js/site.js'],
                refresh: true,
            }),
            tailwindcss(),
        ],
        server: {
            // CSS @font-face and url(/assets/...) must reach Laravel, not Vite's port
            proxy: {
                '/assets': appUrl,
            },
            watch: {
                ignored: ['**/storage/framework/views/**'],
            },
        },
    };
});
