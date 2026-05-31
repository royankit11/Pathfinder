import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { GooglePlacesAutocomplete, GooglePlacesAutocompleteRef } from 'react-native-google-places-autocomplete';

import { LatLng, reverseGeocode } from '@/utils/googleMapsApi';

const API_KEY = '';

export default function HomeScreen() {
  const [distance, setDistance] = useState('5');
  const [routeType, setRouteType] = useState<'loop' | 'destination'>('loop');
  const [loading, setLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LatLng | null>(null);
  
  const router = useRouter();
  const autocompleteRef = useRef<GooglePlacesAutocompleteRef>(null);

  const handleGenerate = async () => {
    Keyboard.dismiss();
    const distNum = parseFloat(distance);
    if (isNaN(distNum) || distNum <= 0) {
      Alert.alert('Please enter a valid distance in miles');
      return;
    }

    if (!selectedLocation) {
      Alert.alert('Please select a starting point or use your current location.');
      return;
    }

    setLoading(true);

    router.push({
      pathname: '/map',
      params: {
        lat: selectedLocation.lat,
        lng: selectedLocation.lng,
        distance: distNum,
        routeType: routeType,
      }
    });

    setLoading(false);
  };

  const handleUseCurrentLocation = async () => {
    Keyboard.dismiss();
    setLoading(true);
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLoading(false);
      Alert.alert('Permission to access location was denied.');
      return;
    }
    
    let loc = await Location.getCurrentPositionAsync({});
    const lat = loc.coords.latitude;
    const lng = loc.coords.longitude;
    
    setSelectedLocation({ lat, lng });

    const address = await reverseGeocode(lat, lng);
    if (address && autocompleteRef.current) {
      autocompleteRef.current.setAddressText(address);
    } else if (autocompleteRef.current) {
      autocompleteRef.current.setAddressText('Current Location');
    }
    
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Text style={styles.title}>PathFinder</Text>
            <Text style={styles.subtitle}>Discover the perfect route.</Text>
          </View>
          
          <View style={styles.card}>
            <Text style={styles.label}>Starting Point</Text>
            
            <View style={styles.autocompleteContainer}>
              <GooglePlacesAutocomplete
                ref={autocompleteRef}
                placeholder="Enter address"
                fetchDetails={true}
                onPress={(data, details = null) => {
                  if (details?.geometry?.location) {
                    setSelectedLocation({
                      lat: details.geometry.location.lat,
                      lng: details.geometry.location.lng
                    });
                  }
                }}
                query={{
                  key: API_KEY,
                  language: 'en',
                }}
                styles={{
                  container: { flex: 0 },
                  textInputContainer: styles.placesInputContainer,
                  textInput: styles.placesInput,
                  listView: styles.placesListView,
                  row: styles.placesRow,
                  description: styles.placesDescription,
                }}
                textInputProps={{
                  placeholderTextColor: '#666',
                  returnKeyType: 'search',
                }}
                enablePoweredByContainer={false}
                keyboardShouldPersistTaps="handled"
              />
            </View>
            
            <TouchableOpacity style={styles.locationButton} onPress={handleUseCurrentLocation}>
              <Text style={styles.locationButtonText}>📍 Use Current Location</Text>
            </TouchableOpacity>

            <Text style={[styles.label, { marginTop: 24 }]}>Route Type</Text>
            <View style={styles.toggleContainer}>
              <TouchableOpacity 
                style={[styles.toggleButton, routeType === 'loop' && styles.toggleButtonActive]} 
                onPress={() => setRouteType('loop')}
              >
                <Text style={[styles.toggleButtonText, routeType === 'loop' && styles.toggleButtonTextActive]}>Loop</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.toggleButton, routeType === 'destination' && styles.toggleButtonActive]} 
                onPress={() => setRouteType('destination')}
              >
                <Text style={[styles.toggleButtonText, routeType === 'destination' && styles.toggleButtonTextActive]}>Destination</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { marginTop: 24 }]}>Distance (miles)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              returnKeyType="done"
              value={distance}
              onChangeText={setDistance}
              onSubmitEditing={Keyboard.dismiss}
              placeholder="e.g. 5"
              placeholderTextColor="#666"
            />
            
            {loading ? (
              <ActivityIndicator size="large" color="#00FF7F" style={{ marginTop: 32 }} />
            ) : (
              <TouchableOpacity style={styles.generateButton} onPress={handleGenerate}>
                <Text style={styles.generateButtonText}>GENERATE ROUTES</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  inner: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 18,
    color: '#00FF7F',
    fontWeight: '600',
    marginTop: 8,
  },
  card: {
    backgroundColor: '#1E1E1E',
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
    zIndex: 1,
  },
  label: {
    color: '#AAAAAA',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#333333',
    padding: 16,
    borderRadius: 12,
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  autocompleteContainer: {
    zIndex: 999,
  },
  placesInputContainer: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  placesInput: {
    backgroundColor: '#2A2A2A',
    borderWidth: 1,
    borderColor: '#333333',
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
    height: 56,
  },
  placesListView: {
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#333',
    position: 'absolute',
    top: 56,
    width: '100%',
    zIndex: 1000,
  },
  placesRow: {
    backgroundColor: '#2A2A2A',
    padding: 13,
    height: 44,
    flexDirection: 'row',
  },
  placesDescription: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  locationButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  locationButtonText: {
    color: '#00FF7F',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleButtonActive: {
    backgroundColor: '#00FF7F',
  },
  toggleButtonText: {
    color: '#AAAAAA',
    fontSize: 16,
    fontWeight: '700',
  },
  toggleButtonTextActive: {
    color: '#121212',
  },
  generateButton: {
    backgroundColor: '#00FF7F',
    paddingVertical: 18,
    borderRadius: 12,
    marginTop: 32,
    alignItems: 'center',
  },
  generateButtonText: {
    color: '#121212',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
