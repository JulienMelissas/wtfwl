import { Link } from "react-router";

import { WeatherFooter } from "~/components/WeatherFooter";
import { useWeather } from "~/routes/weather";

export default function Current() {
  const { current } = useWeather();

  return (
    <>
      <h1>It's {Math.round(current.temperature)} fucking degrees and {current.summary}</h1>
      <WeatherFooter>
        <p className="small"><Link to="forecast">Show me the future.</Link></p>
      </WeatherFooter>
    </>
  );
}
