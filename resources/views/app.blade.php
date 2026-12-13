<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="csrf-token" content="{{ csrf_token() }}" />

    <title>@yield('title', 'StayNest — Vacation rentals across the United States')</title>
    <meta
      name="description"
      content="@yield('description', 'Find handpicked homes, cabins, villas and beach houses across the United States. Book direct with transparent pricing.')"
    />
    <meta property="og:title" content="StayNest — Vacation rentals across the United States" />
    <meta property="og:description" content="Handpicked homes, cabins, villas and beach houses across the US." />
    <meta property="og:type" content="website" />

    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />

    @vite(['resources/css/app.css', 'resources/js/app.ts'])
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
