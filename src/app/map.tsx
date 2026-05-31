import { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Alert, TouchableOpacity, Text, Linking } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import MapView, { Polyline, Marker } from 'react-native-maps';
import polyline from '@mapbox/polyline';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { generateMultipleLoopRoutes } from '@/utils/loopAlgorithm';
import { RouteResponse } from '@/utils/googleMapsApi';

export default function MapScreen() {
  const { lat, lng, distance, routeType } = useLocalSearchParams();
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const insets = useSafeAreaInsets();

  const startLat = parseFloat(lat as string);
  const startLng = parseFloat(lng as string);
  const targetDistance = parseFloat(distance as string);
  const type = (routeType as 'loop' | 'destination') || 'loop';

  async function generate() {
    setLoading(true);
    const generatedRoutes = await generateMultipleLoopRoutes({ lat: startLat, lng: startLng }, targetDistance, type);
    if (generatedRoutes && generatedRoutes.length > 0) {
      setRoutes(generatedRoutes);
      setSelectedIndex(0);
    } else {
      Alert.alert('Error', 'Could not generate any routes.');
    }
    setLoading(false);
  }

  useEffect(() => {
    generate();
  }, [startLat, startLng, targetDistance, type]);

  const handleStartNavigating = () => {
    if (!routes.length) return;
    
    const route = routes[selectedIndex];
    const decoded = polyline.decode(route.polyline);
    const coords = decoded.map((point: [number, number]) => ({
      latitude: point[0],
      longitude: point[1],
    }));

    const origin = `${startLat},${startLng}`;
    const destination = `${coords[coords.length - 1].latitude},${coords[coords.length - 1].longitude}`;
    
    let waypointsStr = '';
    if (type === 'loop') {
      const wpCount = Math.min(coords.length - 2, 3);
      if (wpCount > 0) {
        const step = Math.floor(coords.length / (wpCount + 1));
        const waypoints = [];
        for (let i = 1; i <= wpCount; i++) {
          waypoints.push(`${coords[i * step].latitude},${coords[i * step].longitude}`);
        }
        waypointsStr = `&waypoints=${waypoints.join('|')}`;
      }
    }

    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}${waypointsStr}&travelmode=walking`;
    Linking.openURL(url);
  };

  const handleNext = () => setSelectedIndex((prev) => (prev + 1) % routes.length);
  const handlePrev = () => setSelectedIndex((prev) => (prev - 1 + routes.length) % routes.length);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00FF7F" />
        <Text style={styles.loadingText}>Generating optimal routes...</Text>
      </View>
    );
  }

  if (!routes.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to generate routes.</Text>
        <TouchableOpacity style={[styles.startButton, { marginTop: 20, paddingHorizontal: 24 }]} onPress={generate}>
          <Text style={styles.startButtonText}>TRY AGAIN</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const selectedRoute = routes[selectedIndex];
  const decoded = polyline.decode(selectedRoute.polyline);
  const coordinates = decoded.map((point: [number, number]) => ({
    latitude: point[0],
    longitude: point[1],
  }));

  const actualMiles = (selectedRoute.distanceMeters / 1609.34).toFixed(2);

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: startLat,
          longitude: startLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Polyline coordinates={coordinates} strokeColor="#00FF7F" strokeWidth={6} />
        <Marker coordinate={{ latitude: startLat, longitude: startLng }} pinColor="#00FF7F" title="Start" />
        {type === 'destination' && (
          <Marker 
            coordinate={coordinates[coordinates.length - 1]} 
            pinColor="#FF4444" 
            title="Destination" 
          />
        )}
      </MapView>

      <TouchableOpacity 
        style={[styles.topRightRegenerate, { top: Math.max(insets.top - 4, 8) }]} 
        onPress={generate}
      >
        <Ionicons name="refresh" size={16} color="#00FF7F" />
        <Text style={styles.topRightRegenerateText}>REGENERATE</Text>
      </TouchableOpacity>

      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.carouselHeader}>
            <TouchableOpacity onPress={handlePrev} style={styles.navButton}>
              <Text style={styles.navButtonText}>{"<"}</Text>
            </TouchableOpacity>
            
            <View style={styles.routeInfo}>
              <Text style={styles.routeTitle}>Route {selectedIndex + 1} of {routes.length}</Text>
              <Text style={styles.routeDistance}>{actualMiles} miles</Text>
            </View>

            <TouchableOpacity onPress={handleNext} style={styles.navButton}>
              <Text style={styles.navButtonText}>{">"}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.startButton} onPress={handleStartNavigating}>
            <Text style={styles.startButtonText}>START NAVIGATING</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121212',
  },
  loadingText: {
    marginTop: 16,
    color: '#00FF7F',
    fontSize: 18,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF4444',
    fontSize: 18,
    fontWeight: '600',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  topRightRegenerate: {
    position: 'absolute',
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E1E1E',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  topRightRegenerateText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  overlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
  },
  card: {
    backgroundColor: '#1E1E1E',
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  carouselHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  navButton: {
    padding: 12,
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    width: 48,
    alignItems: 'center',
  },
  navButtonText: {
    color: '#00FF7F',
    fontSize: 20,
    fontWeight: '900',
  },
  routeInfo: {
    alignItems: 'center',
  },
  routeTitle: {
    color: '#AAAAAA',
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  routeDistance: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  startButton: {
    backgroundColor: '#00FF7F',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#121212',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
