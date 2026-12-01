import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  LocateFixed,
  Loader2,
  MapPin,
  ParkingSquare,
  Compass,
} from 'lucide-react';
import { searchTashkentNominatim } from '../services/nominatimService';

function getOccupancyMeta(parking) {
  if (parking.freeSpots <= 0) {
    return { label: 'Занято', variant: 'full' };
  }
  const ratio = parking.freeSpots / Math.max(1, parking.totalSpots);
  if (ratio <= 0.25) {
    return { label: `${parking.freeSpots} мест`, variant: 'low' };
  }
  return { label: `${parking.freeSpots} мест`, variant: 'available' };
}

export default function TopSearchBar({
  parkings,
  landmarks,
  destination,
  isLocating,
  onSelectParking,
  onSelectPlace,
  onFindNearestFromDestination,
  onLocateUser,
  onClearDestination,
}) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [isSearchingRemote, setIsSearchingRemote] = useState(false);

  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Cleanup timers and in-flight requests on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        landmarks: landmarks.slice(0, 4),
        parkings: [],
      };
    }

    const matchedLandmarks = landmarks
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.district.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedParkings = parkings
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.address.toLowerCase().includes(q) ||
          item.district.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return {
      landmarks: matchedLandmarks,
      parkings: matchedParkings,
    };
  }, [query, landmarks, parkings]);

  const runNominatimQuery = async (searchText) => {
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setRemoteResults([]);
      setIsSearchingRemote(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsSearchingRemote(true);

    try {
      const results = await searchTashkentNominatim(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setRemoteResults(results);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setRemoteResults([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSearchingRemote(false);
      }
    }
  };

  // 900ms debounce for Nominatim queries
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setRemoteResults([]);
      setIsSearchingRemote(false);
      return undefined;
    }

    debounceTimerRef.current = setTimeout(() => {
      runNominatimQuery(trimmed);
    }, 900);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      setIsOpen(true);
      runNominatimQuery(query);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setRemoteResults([]);
    setIsOpen(false);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    onClearDestination();
  };

  const handlePickPlace = (place) => {
    setQuery(place.name);
    setIsOpen(false);
    onSelectPlace(place);
  };

  const handlePickParking = (parking) => {
    setQuery(parking.name);
    setIsOpen(false);
    onSelectParking(parking);
  };

  const hasAnyResults =
    localMatches.landmarks.length > 0 ||
    localMatches.parkings.length > 0 ||
    remoteResults.length > 0;

  return (
    <div className="top-bar-wrapper" ref={containerRef}>
      <div className="top-bar-row">
        <div className="search-box">
          <div className="search-input-wrap">
            <Search size={18} className="search-input-icon" aria-hidden="true" />
            <input
              id="parking-search-input"
              name="search"
              type="text"
              className="search-input"
              value={query}
              placeholder="Поиск места или парковки в Ташкенте..."
              aria-label="Поиск места или парковки в Ташкенте"
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              onKeyDown={handleKeyDown}
            />
            {(query || destination) && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={handleClear}
                aria-label="Очистить поиск"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {isOpen && (
            <div className="search-dropdown" role="listbox">
              {localMatches.landmarks.length > 0 && (
                <>
                  <div className="search-dropdown__section">
                    {query.trim() ? 'Ориентиры Ташкента' : 'Популярные места'}
                  </div>
                  {localMatches.landmarks.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="search-item"
                      onClick={() => handlePickPlace(item)}
                    >
                      <span className="search-item__icon search-item__icon--landmark">
                        <MapPin size={16} />
                      </span>
                      <div className="search-item__body">
                        <div className="search-item__title">{item.name}</div>
                        <div className="search-item__sub">
                          {item.category} · {item.district}
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}

              {localMatches.parkings.length > 0 && (
                <>
                  <div className="search-dropdown__section">Парковки</div>
                  {localMatches.parkings.map((parking) => {
                    const meta = getOccupancyMeta(parking);
                    return (
                      <button
                        key={parking.id}
                        type="button"
                        className="search-item"
                        onClick={() => handlePickParking(parking)}
                      >
                        <span className="search-item__icon search-item__icon--parking">
                          <ParkingSquare size={16} />
                        </span>
                        <div className="search-item__body">
                          <div className="search-item__title">{parking.name}</div>
                          <div className="search-item__sub">{parking.address}</div>
                        </div>
                        <span
                          className={`search-item__meta search-item__meta--${meta.variant}`}
                        >
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {(isSearchingRemote || remoteResults.length > 0) && (
                <>
                  <div className="search-dropdown__section">
                    Адреса OpenStreetMap
                  </div>
                  {isSearchingRemote && remoteResults.length === 0 ? (
                    <div className="search-empty">Поиск по карте Ташкента...</div>
                  ) : (
                    remoteResults.map((place) => (
                      <button
                        key={place.id}
                        type="button"
                        className="search-item"
                        onClick={() => handlePickPlace(place)}
                      >
                        <span className="search-item__icon">
                          <MapPin size={16} />
                        </span>
                        <div className="search-item__body">
                          <div className="search-item__title">{place.name}</div>
                          <div className="search-item__sub">{place.subtitle}</div>
                        </div>
                      </button>
                    ))
                  )}
                </>
              )}

              {!hasAnyResults && !isSearchingRemote && query.trim().length > 0 && (
                <div className="search-empty">
                  Ничего не найдено. Попробуйте «Чорсу», «Magic City» или улицу.
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="geo-square-btn"
          onClick={onLocateUser}
          disabled={isLocating}
          aria-label="Ближайшая свободная парковка по геолокации"
          title="Найти ближайшую парковку рядом со мной"
        >
          {isLocating ? (
            <Loader2 size={20} className="spin" />
          ) : (
            <LocateFixed size={20} />
          )}
        </button>
      </div>

      {destination && (
        <div className="nearest-cta-wrap">
          <button
            type="button"
            className="nearest-cta-btn"
            onClick={onFindNearestFromDestination}
          >
            <Compass size={16} />
            <span>Найти ближайшие парковки</span>
          </button>
        </div>
      )}
    </div>
  );
}
