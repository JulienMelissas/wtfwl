import { getJson, list, number, text } from "../http";
import type { Provider } from "./provider";

/** Pirate Weather sends -999 when it has no value. */
function reading(value: unknown, field: string): number {
  if (value === -999) throw new Error(`Missing ${field}`);
  return number(value, field);
}

// https://docs.pirateweather.net/en/latest/API/ (same format as Dark Sky)
export const pirateWeather: Provider = {
  attribution: { name: "Pirate Weather", url: "https://pirateweather.net/" },

  async fetchForecast({ latitude, longitude, units }, apiKey) {
    const url = new URL(
      `https://api.pirateweather.net/forecast/${encodeURIComponent(apiKey)}/${latitude},${longitude}`
    );
    url.searchParams.set("units", units);
    url.searchParams.set("exclude", "minutely,hourly,alerts");

    const data = await getJson(url);
    // en-CA formats dates as YYYY-MM-DD.
    const localDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: text(data.timezone, "timezone"),
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    return {
      current: {
        temperature: reading(data.currently?.temperature, "current temperature"),
        summary: text(data.currently?.summary, "current summary"),
      },
      week: { summary: text(data.daily?.summary, "week summary") },
      days: list(data.daily?.data, "days").map((day) => ({
        date: localDate.format(number(day.time, "day time") * 1000),
        summary: text(day.summary, "day summary"),
        high: reading(day.temperatureHigh, "day high"),
        low: reading(day.temperatureLow, "day low"),
      })),
    };
  },
};
