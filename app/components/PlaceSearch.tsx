import { useEffect, useState, type KeyboardEvent } from "react";

import type { PlaceResponse, PlacesResponse } from "~/types";

const TYPING_PAUSE_MS = 300;

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export const PlaceSearch = ({ onSelect }: { onSelect: (place: PlaceResponse) => void }) => {
  // One per search, see parseSession in app/server/places.ts
  const [session] = useState(() => crypto.randomUUID());
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<PlacesResponse["places"]>([]);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setPlaces([]);
      setMessage("");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q, session });
        const { places } = await getJson<PlacesResponse>(`/v1/places?${params}`, controller.signal);
        setPlaces(places);
        setActive(0);
        setMessage(places.length ? "" : "Never fucking heard of it.");
      } catch {
        if (controller.signal.aborted) return;
        setPlaces([]);
        setMessage("Search is fucked right now.");
      }
    }, TYPING_PAUSE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, session]);

  const select = async (id: string) => {
    try {
      onSelect(await getJson<PlaceResponse>(`/v1/places/${id}?${new URLSearchParams({ session })}`));
    } catch {
      setMessage("Search is fucked right now.");
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !places.length) return;
    event.preventDefault();
    setActive((active + step + places.length) % places.length);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (places[active]) select(places[active].id);
      }}
    >
      <input
        aria-activedescendant={places.length ? `place-${active}` : undefined}
        aria-autocomplete="list"
        aria-controls="places"
        aria-expanded={places.length > 0}
        aria-label="Where are you?"
        autoComplete="off"
        autoFocus
        id="place-input"
        maxLength={100}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Somewhere, USA"
        role="combobox"
        value={query}
      />
      {places.length > 0 && (
        <div className="places">
          <ul id="places" role="listbox" aria-label="Places">
            {places.map(({ id, name, detail }, index) => (
              <li
                aria-selected={index === active}
                id={`place-${index}`}
                key={id}
                onClick={() => select(id)}
                onMouseEnter={() => setActive(index)}
                role="option"
              >
                {name} <small className="muted">{detail}</small>
              </li>
            ))}
          </ul>
          {/* Google requires this credit inside the list */}
          <small className="muted places-credit" translate="no">Google Maps</small>
        </div>
      )}
      <p className="small" role="status">{message}</p>
    </form>
  );
};
