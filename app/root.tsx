import { Link, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData } from "react-router";
import type { ReactNode } from "react";

import "normalize.css";
import "~/assets/styles.css";

import { UnitsSwitch } from "~/components/UnitsSwitch";
import type { loader as weatherLoader } from "~/routes/weather";

export const links = () => [
  // For browsers that can't use the SVG, which changes color in dark mode
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.json" },
];

const TITLE = "What The Fuck Is The Weather Like?";
const DESCRIPTION = "Tells you what the fucking weather is like: right now, this week, and day by day.";

export const meta = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { name: "apple-mobile-web-app-title", content: "WTFW" },
  { property: "og:type", content: "website" },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  // Has to be a full URL
  { property: "og:image", content: "https://whatthefuckistheweatherlike.com/share.png" },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  { property: "og:image:alt", content: "WTF is the weather like?" },
  { name: "twitter:card", content: "summary_large_image" },
];

export function Layout({ children }: { children: ReactNode }) {
  const weather = useRouteLoaderData<typeof weatherLoader>("routes/weather");

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#121212" />
        <meta name="theme-color" content="#000000" />
        <Meta />
        <Links />
      </head>
      <body>
        <div className="super-wrap">
          <div className="wrap">{children}</div>
          <div className="info">
            {weather && <UnitsSwitch units={weather.units} />}
            Weather by <a href="https://pirateweather.net/" target="_blank" rel="noreferrer">Pirate Weather</a><br/>
            This site was fucking made by <a href="https://twitter.com/JulienMelissas" target="_blank" rel="noreferrer">Julien</a><br/>
            This site was completely based off <br/><a href="http://www.whatthefuckshouldimakefordinner.com" target="_blank" rel="noreferrer">What The Fuck Should I Make For Dinner</a><br/>
            Check out the source on <a href="https://github.com/JulienMelissas/wtfwl" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary() {
  return (
    <>
      <h1>Something fucking broke.</h1>
      <Link to="/">Go home.</Link>
    </>
  );
}
