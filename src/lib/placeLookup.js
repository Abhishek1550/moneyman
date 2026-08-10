import { useEffect, useMemo, useState } from "react";
import { subscribeToPlaces } from "./places";

// Shared hook for resolving placeId to a display name/maps link - every
// screen that lists, filters, or summarizes expenses needs this since
// expenses store the ID, not a copied name/link.
export function usePlaceLookup(uid) {
  const [places, setPlaces] = useState([]);

  useEffect(() => subscribeToPlaces(uid, setPlaces), [uid]);

  const placeById = useMemo(() => Object.fromEntries(places.map((p) => [p.id, p])), [places]);

  return {
    places,
    placeName: (id) => placeById[id]?.name ?? "",
    placeMapsLink: (id) => placeById[id]?.mapsLink ?? "",
    findPlaceByName: (name) => {
      const key = name.trim().toLowerCase();
      return places.find((p) => p.nameLower === key) ?? null;
    },
  };
}
