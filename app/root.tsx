import { Link, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData } from "react-router";
import type { ReactNode } from "react";

import "normalize.css";
import "~/assets/styles.css";

import { UnitsSwitch } from "~/components/UnitsSwitch";
import type { loader as weatherLoader } from "~/routes/weather";

export const links = () => [
  { rel: "icon", href: "/favicon.ico" },
  { rel: "manifest", href: "/manifest.json" },
];

export const meta = () => [{ title: "What The Fuck Is The Weather Like?" }];

export function Layout({ children }: { children: ReactNode }) {
  const weather = useRouteLoaderData<typeof weatherLoader>("routes/weather");
  const source = weather?.attribution ?? { name: "Pirate Weather", url: "https://pirateweather.net/" };

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="theme-color" content="#000000" />
        <Meta />
        <Links />
      </head>
      <body>
        <div className="super-wrap">
          <div className="wrap">{children}</div>
          <div className="info">
            {weather && <UnitsSwitch units={weather.units} />}
            Weather by <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a><br/>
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
