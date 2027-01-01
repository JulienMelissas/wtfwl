import type { ReactNode } from "react";
import { Link } from "react-router";

/** The links under every weather screen. Children are the ones specific to it. */
export const WeatherFooter = ({ children }: { children: ReactNode }) => (
  <footer>
    {children}
    <p className="small"><Link to="/">I moved.</Link></p>
  </footer>
);
