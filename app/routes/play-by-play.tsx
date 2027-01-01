import { Link } from "react-router";

import { WeatherFooter } from "~/components/WeatherFooter";
import { useWeather } from "~/routes/weather";

/** The date is already the location's own, so UTC keeps the visitor's time zone out of it. */
const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

export default function PlayByPlay() {
  const { days } = useWeather();

  return (
    <>
      <h1>Here, just have it</h1>
      {days.map(({ date, summary, high, low }) => (
        <p key={date}>
          {weekday(date)}: {summary}<br/>
          <small>High: {Math.round(high)}° | Low: {Math.round(low)}°</small>
        </p>
      ))}
      <WeatherFooter>
        <p className="small"><Link to="../forecast">Details Suck.</Link></p>
      </WeatherFooter>
    </>
  );
}
