import type React from "react";

const SITE_NAME = "Aqua Finder";
const DESCRIPTION = "Search and discover the CLI tools in aqua-registry.";

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{SITE_NAME}</title>
        <meta name="description" content={DESCRIPTION} />
        {/* Every route is served the same HTML (vercel.json rewrites to index.html), so these are
            site-wide. og:url is omitted on purpose: a fixed value would point every shared link's
            card at the home page, and without it link previews use the URL that was shared. */}
        <meta property="og:title" content={SITE_NAME} />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:type" content="website" />
        <meta property="og:description" content={DESCRIPTION} />
      </head>
      <body>{children}</body>
    </html>
  );
}
