import { getJson, list, number, text } from "../http";
import type { Provider } from "./provider";

// https://www.visualcrossing.com/resources/documentation/weather-api/timeline-weather-api/
export const visualCrossing: Provider = {
  attribution: { name: "Visual Crossing", url: "https://www.visualcrossing.com/" },

  async fetchForecast({ latitude, longitude, units }, apiKey) {
    const url = new URL(
      `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${latitude},${longitude}/next7days`
    );
    url.searchParams.set("unitGroup", units === "us" ? "us" : "metric");
    url.searchParams.set("include", "current,days");
    url.searchParams.set("contentType", "json");
    url.searchParams.set("key", apiKey);

    const data = await getJson(url);

    return {
      current: {
        temperature: number(data.currentConditions?.temp, "current temperature"),
        summary: text(data.currentConditions?.conditions, "current summary"),
      },
      week: { summary: text(data.description, "week summary") },
      days: list(data.days, "days").map((day) => ({
        date: text(day.datetime, "day date"),
        summary: text(day.description, "day summary"),
        high: number(day.tempmax, "day high"),
        low: number(day.tempmin, "day low"),
      })),
    };
  },
};
