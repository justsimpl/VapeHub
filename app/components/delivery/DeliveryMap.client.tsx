'use client';

import { useMemo, useState, useEffect } from 'react';
import { Map, Marker } from 'pigeon-maps';
import { MapPin } from 'lucide-react';

interface DeliveryMapProps {
  pickupLat?: number;
  pickupLng?: number;
  pickupAddress?: string;
  dropoffLat?: number;
  dropoffLng?: number;
  dropoffAddress?: string;
  currentLat?: number;
  currentLng?: number;
  estimatedDuration?: number;
}

export function DeliveryMap({
  pickupLat = 32.7767,
  pickupLng = -96.7970,
  pickupAddress = 'Pickup Location',
  dropoffLat = 32.7890,
  dropoffLng = -96.7856,
  dropoffAddress = 'Delivery Location',
  currentLat = pickupLat,
  currentLng = pickupLng,
  estimatedDuration = 30,
}: DeliveryMapProps) {
  const [mapDimensions, setMapDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    // Get container dimensions
    const container = document.querySelector('[data-map-container]');
    if (container) {
      const rect = container.getBoundingClientRect();
      setMapDimensions({ width: rect.width, height: rect.height });
    }
  }, []);

  // Calculate center point between pickup and dropoff
  const center: [number, number] = useMemo(() => {
    const centerLat = (pickupLat + dropoffLat) / 2;
    const centerLng = (pickupLng + dropoffLng) / 2;
    return [centerLat, centerLng];
  }, [pickupLat, pickupLng, dropoffLat, dropoffLng]);

  // Generate Google Maps URL for directions
  const googleMapsUrl = `https://www.google.com/maps/dir/${pickupLat},${pickupLng}/${dropoffLat},${dropoffLng}`;

  return (
    <div className="w-full h-full bg-slate-900 rounded-lg overflow-hidden flex flex-col">
      {/* Pigeon Map Container */}
      <div className="flex-1 relative" data-map-container>
        {mapDimensions ? (
          <Map
            center={center}
            zoom={14}
            width={mapDimensions.width}
            height={mapDimensions.height}
            animate={true}
          >
            <Marker anchor={[pickupLat, pickupLng]} payload="pickup">
              <div className="flex flex-col items-center cursor-pointer">
                <div className="w-8 h-8 bg-green-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-white fill-current" />
                </div>
                <div className="bg-slate-800 text-white text-xs px-2 py-1 rounded mt-1 whitespace-nowrap border border-slate-700">
                  {pickupAddress}
                </div>
              </div>
            </Marker>

            <Marker anchor={[dropoffLat, dropoffLng]} payload="dropoff">
              <div className="flex flex-col items-center cursor-pointer">
                <div className="w-8 h-8 bg-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-white fill-current" />
                </div>
                <div className="bg-slate-800 text-white text-xs px-2 py-1 rounded mt-1 whitespace-nowrap border border-slate-700">
                  {dropoffAddress}
                </div>
              </div>
            </Marker>
          </Map>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
            <p className="text-slate-400">Initializing map...</p>
          </div>
        )}
      </div>

      {/* Info Footer */}
      <div className="bg-slate-800/50 border-t border-slate-700/50 px-6 py-4 space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <p className="text-xs text-slate-400">Pickup</p>
            </div>
            <p className="text-sm text-white">{pickupAddress}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <p className="text-xs text-slate-400">Dropoff</p>
            </div>
            <p className="text-sm text-white">{dropoffAddress}</p>
          </div>
        </div>

        {estimatedDuration && (
          <div className="bg-gradient-to-r from-purple-600/20 to-cyan-600/20 border border-cyan-500/30 rounded-lg p-2 text-center">
            <p className="text-xs text-slate-400">Estimated Duration</p>
            <p className="text-sm font-semibold text-cyan-400">{estimatedDuration} minutes</p>
          </div>
        )}

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white text-sm font-medium py-2 rounded-lg transition-all"
        >
          Open in Google Maps
        </a>
      </div>
    </div>
  );
}
