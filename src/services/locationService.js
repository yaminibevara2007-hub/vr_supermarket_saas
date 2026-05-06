/**
 * locationService.js
 * 
 * Handles browser Geolocation API and OpenStreetMap Nominatim 
 * Reverse Geocoding API interactions.
 */

const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org/reverse";

/**
 * Gets the user's current GPS coordinates.
 * Returns a promise that resolves to { lat, lon }.
 */
export async function getCoordinates() {
  if (typeof window === "undefined") return null;

  if (!navigator.geolocation) {
    throw new Error("GEOLOCATION_NOT_SUPPORTED");
  }

  // Security Check: Only works on HTTPS or localhost
  if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
    throw new Error("SECURE_CONTEXT_REQUIRED");
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error("PERMISSION_DENIED"));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error("POSITION_UNAVAILABLE"));
            break;
          case error.TIMEOUT:
            reject(new Error("TIMEOUT"));
            break;
          default:
            reject(new Error("UNKNOWN_ERROR"));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

/**
 * Converts latitude and longitude into a readable address using Nominatim.
 */
export async function fetchAddress(lat, lon) {
  try {
    const response = await fetch(
      `${NOMINATIM_BASE_URL}?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en",
          "User-Agent": "VR-Supermarket-App/1.0", // Required by Nominatim policy
        },
      }
    );

    if (!response.ok) {
      throw new Error("API_ERROR");
    }

    const data = await response.json();

    if (!data || !data.address) {
      throw new Error("ADDRESS_NOT_FOUND");
    }

    // Extract structured fields
    const addr = data.address;
    const structured = {
      fullAddress: data.display_name,
      city: addr.city || addr.town || addr.village || addr.suburb || "",
      state: addr.state || "",
      postcode: addr.postcode || "",
      country: addr.country || "",
      road: addr.road || "",
      neighbourhood: addr.neighbourhood || addr.residential || "",
    };

    return structured;
  } catch (error) {
    console.error("[LOCATION_SERVICE_ERROR]", error);
    throw error;
  }
}
