export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResponse {
  distanceMeters: number;
  polyline: string; // encoded polyline
}

const API_KEY = 'AIzaSyA5VxzDS-pi-noBZFsApHjE_qvH6qPDlso'; // Hardcoded for testing

export async function fetchWalkingRoute(waypoints: LatLng[]): Promise<RouteResponse | null> {
  if (!API_KEY) {
    console.warn('Google Maps API Key is missing. Using a mock response for now.');
    return {
      distanceMeters: waypoints.length * 1000,
      polyline: '',
    };
  }

  const origin = waypoints[0];
  const destination = waypoints[waypoints.length - 1];
  const intermediates = waypoints.slice(1, waypoints.length - 1).map((wp) => ({
    location: {
      latLng: {
        latitude: wp.lat,
        longitude: wp.lng,
      },
    },
  }));

  const requestBody = {
    origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
    destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
    intermediates,
    travelMode: 'WALK',
    routingPreference: 'ROUTING_PREFERENCE_UNSPECIFIED',
  };

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.polyline.encodedPolyline',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Google Maps API error: ${response.statusText}`);
    }

    const data = await response.json();
    if (data.routes && data.routes.length > 0) {
      return {
        distanceMeters: data.routes[0].distanceMeters,
        polyline: data.routes[0].polyline.encodedPolyline,
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching route:', error);
    return null;
  }
}

export async function geocodeAddress(address: string): Promise<LatLng | null> {
  try {
    const encodedAddress = encodeURIComponent(address);
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng,
      };
    }
    return null;
  } catch (error) {
    console.error('Error geocoding address:', error);
    return null;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      return data.results[0].formatted_address;
    }
    return null;
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return null;
  }
}

