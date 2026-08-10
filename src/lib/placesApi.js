const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;

// Groups a search (multiple keystrokes) plus the final details lookup into
// one billing "session" - this is what keeps normal personal usage inside
// Google's free per-session tier instead of the paid per-request tier. Call
// newSessionToken() again once a search concludes (selected or abandoned).
export function newSessionToken() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export async function searchPlaces(query, sessionToken) {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
    trimmed
  )}&key=${API_KEY}&sessiontoken=${sessionToken}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(data.error_message || `Places search failed (${data.status})`);
  }
  return (data.predictions || []).map((p) => ({
    placeId: p.place_id,
    description: p.description,
  }));
}

export async function getPlaceDetails(placeId, sessionToken) {
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,geometry,formatted_address&key=${API_KEY}&sessiontoken=${sessionToken}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== "OK") {
    throw new Error(data.error_message || `Couldn't load place details (${data.status})`);
  }
  const { result } = data;
  const { lat, lng } = result.geometry.location;
  return {
    name: result.name,
    address: result.formatted_address,
    mapsLink: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${placeId}`,
  };
}
