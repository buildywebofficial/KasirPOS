import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const appName = import.meta.env.VITE_APP_NAME || 'BuildyPOS';

createInertiaApp({
    title: (title) => {
        // Nama toko/tenant: prioritas nama tenant (central), lalu store_name setting, lalu brand.
        const store = window.tenant_name || window.global_settings?.store_name || null;
        const base = store && store !== appName ? `${store} - ${appName}` : appName;
        const page = (title || '').trim();
        return page ? `${page} · ${base}` : base;
    },
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        window.global_settings = props.initialPage.props.global_settings;
        window.tenant_name = props.initialPage.props.tenant_name;
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
