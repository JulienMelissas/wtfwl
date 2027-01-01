import { Link } from "react-router";

import { WeatherFooter } from "~/components/WeatherFooter";
import { useWeather } from "~/routes/weather";

export default function Forecast() {
  const { week } = useWeather();

  return (
    <>
      <h1>Here's your fucking forecast:</h1>
      <p>{week.summary}</p>
      <WeatherFooter>
        <p className="small"><Link to="../play-by-play">I want a fucking play-by-play.</Link></p>
        <p className="small"><Link to="..">The Future Sucks.</Link></p>
      </WeatherFooter>
    </>
  );
}
