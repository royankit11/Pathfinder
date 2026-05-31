import { fetchWalkingRoute, LatLng, RouteResponse } from './googleMapsApi';

const EARTH_RADIUS = 6378137; // in meters
const MILE_IN_METERS = 1609.34;

function calculateDestinationLocation(start: LatLng, distanceMeters: number, bearingDegrees: number): LatLng {
  const lat1 = start.lat * (Math.PI / 180);
  const lng1 = start.lng * (Math.PI / 180);
  const brng = bearingDegrees * (Math.PI / 180);
  const dByR = distanceMeters / EARTH_RADIUS;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dByR) +
    Math.cos(lat1) * Math.sin(dByR) * Math.cos(brng)
  );

  const lng2 = lng1 + Math.atan2(
    Math.sin(brng) * Math.sin(dByR) * Math.cos(lat1),
    Math.cos(dByR) - Math.sin(lat1) * Math.sin(lat2)
  );

  return {
    lat: lat2 * (180 / Math.PI),
    lng: lng2 * (180 / Math.PI),
  };
}

function generateWaypoints(start: LatLng, radiusMeters: number, baseAngle: number, routeType: 'loop' | 'destination'): LatLng[] {
  if (routeType === 'destination') {
    // Just start and end points for a straight path
    const destination = calculateDestinationLocation(start, radiusMeters, baseAngle);
    return [start, destination];
  } else {
    // Generate 2 intermediate points to form a triangle loop (Start -> Point 1 -> Point 2 -> Start)
    const wp1 = calculateDestinationLocation(start, radiusMeters, baseAngle);
    const wp2 = calculateDestinationLocation(start, radiusMeters, baseAngle + 120);
    return [start, wp1, wp2, start];
  }
}

// Helper function to generate a single route
async function generateSingleRoute(start: LatLng, targetMeters: number, baseAngle: number, routeType: 'loop' | 'destination'): Promise<RouteResponse | null> {
  // If destination, radius should be close to target distance. If loop, roughly target / 3.
  let currentRadius = routeType === 'destination' ? targetMeters : (targetMeters / 3);
  let bestRoute: RouteResponse | null = null;
  let bestDiff = Infinity;
  const MAX_ITERATIONS = 3;
  const TOLERANCE = 0.15; // 15% tolerance

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const waypoints = generateWaypoints(start, currentRadius, baseAngle, routeType);
    const route = await fetchWalkingRoute(waypoints);

    if (!route) break;

    const diff = Math.abs(route.distanceMeters - targetMeters);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestRoute = route;
    }

    if (diff / targetMeters <= TOLERANCE) break;

    const ratio = targetMeters / route.distanceMeters;
    currentRadius = currentRadius * ratio;
  }
  return bestRoute;
}

export async function generateMultipleLoopRoutes(start: LatLng, targetMiles: number, routeType: 'loop' | 'destination'): Promise<RouteResponse[]> {
  const targetMeters = targetMiles * MILE_IN_METERS;
  
  // Add a random offset so regenerating gives different options
  const randomOffset = Math.random() * 90;
  const angles = [0, 90, 180, 270].map(a => a + randomOffset); 
  
  const promises = angles.map(angle => generateSingleRoute(start, targetMeters, angle, routeType));
  const results = await Promise.all(promises);
  
  // Filter out nulls and sort by how close they are to target distance
  const validRoutes = results.filter((r): r is RouteResponse => r !== null);
  
  validRoutes.sort((a, b) => {
    return Math.abs(a.distanceMeters - targetMeters) - Math.abs(b.distanceMeters - targetMeters);
  });
  
  return validRoutes;
}
