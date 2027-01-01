import { useState } from "react";
import { useNavigate, useNavigation } from "react-router";

import { PlaceSearch } from "~/components/PlaceSearch";
import type { PlaceResponse } from "~/types";

export default function Index() {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [finding, setFinding] = useState<"idle" | "busy" | "failed">("idle");
  const [searching, setSearching] = useState(false);

  // Three decimals is about 100 m, the same as the server rounds to
  const goTo = ({ latitude, longitude }: PlaceResponse) =>
    navigate(`/${latitude.toFixed(3)}/${longitude.toFixed(3)}`);

  const findMe = () => {
    if (!navigator.geolocation) return setFinding("failed");
    setFinding("busy");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => goTo(coords),
      () => setFinding("failed")
    );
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
        ? <PlaceSearch onSelect={goTo} />
        : <button onClick={() => setSearching(true)}>Fuck you very much,<br/>I'll find myself.</button>}
    </>
  );
}
