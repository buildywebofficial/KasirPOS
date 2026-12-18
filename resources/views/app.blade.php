<!DOCTYPE html>
<html lang="id" translate="no" class="notranslate">getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="google" content="notranslate">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'BuildyPOS') }}</title>

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        <script>
            if (typeof window !== 'undefined' && typeof Ziggy !== 'undefined') {
                Ziggy.defaults = Ziggy.defaults || {};
                @if(tenant('id'))
                Ziggy.defaults.tenant = '{{ tenant('id') }}';
                @endif
            }
        </script>
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
