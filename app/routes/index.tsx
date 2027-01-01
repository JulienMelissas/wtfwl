import { useEffect, useRef, useState } from "react";
import { useNavigate, useNavigation } from "react-router";

import { PlaceSearch } from "~/components/PlaceSearch";
import type { PlaceResponse } from "~/types";

export default function Index() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [finding, setFinding] = useState<"idle" | "busy" | "failed">("idle");
  const [searching, setSearching] = useState(false);

  // Two decimals is about 1 km, which is plenty for weather
  const goTo = ({ latitude, longitude }: PlaceResponse) =>
    navigate(`/${latitude.toFixed(2)}/${longitude.toFixed(2)}`);

  // Finding someone can't be cancelled, so this makes it ignore the answer
  const attempt = useRef(0);
  useEffect(() => () => void attempt.current++, []);

  const findMe = () => {
    if (!navigator.geolocation) return setFinding("failed");
    setFinding("busy");
    const current = ++attempt.current;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { if (attempt.current === current) goTo(coords); },
      () => { if (attempt.current === current) setFinding("failed"); }
    );
  };

  const search = () => {
    attempt.current++;
    if (finding === "busy") setFinding("idle");
    setSearching(true);
  };

  if (navigation.state !== "idle") return <p>Fetching the weather...</p>;

  return (
    <>
      <h1>What The Fuck is the Weather Like?</h1>
      <p>
        {finding === "idle" && <button onClick={findMe}>Find Me.</button>}
        {finding === "busy" && "Being creepy..."}
        {finding === "failed" && "Not allowed to find you :("}
      </p>
      {searching
        ? <PlaceSearch onSelect={(place) => { attempt.current++; goTo(place); }} />
        : <button onClick={search}>Fuck you very much,<br/>I'll find myself.</button>}
    </>
  );
}
