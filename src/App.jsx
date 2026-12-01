import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import parkingsData from './data/parkings.json';
import landmarksData from './data/landmarks.json';
import { useLeafletMap, TASHKENT_CENTER } from './hooks/useLeafletMap';
import {
  haversineDistanceMeters,
  findNearestParkings,
  findBestAvailableParking,
} from './utils/geo';
import TopSearchBar from './components/TopSearchBar';
import ParkingBottomSheet from './components/ParkingBottomSheet';
import MapLegendOrToast from './components/MapLegendOrToast';

export default function App() {
  const mapContainerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [selectedParking, setSelectedParking] = useState(null);
  const [destination, setDestination] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [nearestParkingIds, setNearestParkingIds] = useState([]);
  const [isLocating, setIsLocating] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleSelectParking = useCallback((parking) => {
    setSelectedParking(parking);
  }, []);

  const handleMapClick = useCallback(() => {
    setSelectedParking(null);
  }, []);

  const { flyTo, fitBounds } = useLeafletMap({
    containerRef: mapContainerRef,
    parkings: parkingsData,
    selectedParkingId: selectedParking?.id || null,
    nearestParkingIds,
    destination,
    userLocation,
    onSelectParking: handleSelectParking,
    onMapClick: handleMapClick,
  });

  const handleSelectParkingFromSearch = useCallback(
    (parking) => {
      setNearestParkingIds([]);
      setSelectedParking(parking);
      flyTo(parking.lat, parking.lng, 16);
    },
    [flyTo]
  );

  const handleSelectPlace = useCallback(
    (place) => {
      setDestination(place);
      setSelectedParking(null);
      setNearestParkingIds([]);
      flyTo(place.lat, place.lng, 15);
    },
    [flyTo]
  );

  const handleClearDestination = useCallback(() => {
    setDestination(null);
    setNearestParkingIds([]);
  }, []);

  const handleFindNearestFromDestination = useCallback(() => {
    if (!destination) return;
    const closestThree = findNearestParkings(
      destination.lat,
      destination.lng,
      parkingsData,
      3
    );
    if (closestThree.length === 0) return;

    setNearestParkingIds(closestThree.map((p) => p.id));
    setSelectedParking(closestThree[0]);
    fitBounds([destination, ...closestThree]);
  }, [destination, fitBounds]);

  const handleLocateUser = useCallback(() => {
    if (!navigator.geolocation) {
      showToast('Геолокация не поддерживается браузером. Показан центр Ташкента.');
      flyTo(TASHKENT_CENTER[0], TASHKENT_CENTER[1], 13);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(coords);

        const bestParking = findBestAvailableParking(
          coords.lat,
          coords.lng,
          parkingsData
        );

        if (bestParking) {
          setNearestParkingIds([bestParking.id]);
          setSelectedParking(bestParking);
          flyTo(bestParking.lat, bestParking.lng, 15);
        } else {
          flyTo(coords.lat, coords.lng, 14);
        }
      },
      () => {
        setIsLocating(false);
        showToast(
          'Доступ к геолокации отклонён. Показан центр Ташкента.'
        );
        flyTo(TASHKENT_CENTER[0], TASHKENT_CENTER[1], 13);
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 30000,
      }
    );
  }, [flyTo, showToast]);

  // Calculate distance from destination or userLocation to selectedParking
  const selectedDistanceMeters = useMemo(() => {
    if (!selectedParking) return null;
    const origin = destination || userLocation;
    if (!origin) return null;
    return haversineDistanceMeters(
      origin.lat,
      origin.lng,
      selectedParking.lat,
      selectedParking.lng
    );
  }, [selectedParking, destination, userLocation]);

  return (
    <main className="app-shell">
      <div
        ref={mapContainerRef}
        className="map-container"
        aria-label="Интерактивная карта парковок Ташкента"
      />

      <TopSearchBar
        parkings={parkingsData}
        landmarks={landmarksData}
        destination={destination}
        isLocating={isLocating}
        onSelectParking={handleSelectParkingFromSearch}
        onSelectPlace={handleSelectPlace}
        onFindNearestFromDestination={handleFindNearestFromDestination}
        onLocateUser={handleLocateUser}
        onClearDestination={handleClearDestination}
      />

      <MapLegendOrToast toastMessage={toastMessage} />

      <ParkingBottomSheet
        parking={selectedParking}
        distanceMeters={selectedDistanceMeters}
        onClose={() => setSelectedParking(null)}
      />
    </main>
  );
}
