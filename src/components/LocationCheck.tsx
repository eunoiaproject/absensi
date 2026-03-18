import React, { useState, useEffect } from "react";
import {
  MapPin,
  Navigation,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { getDistance } from "../utils/geo";

interface LocationCheckProps {
  office: { latitude: number; longitude: number; radius: number; name: string };
  onLocationVerified: (verified: boolean, distance: number) => void;
}

export const LocationCheck: React.FC<LocationCheckProps> = ({
  office,
  onLocationVerified,
}) => {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        const dist = getDistance(
          latitude,
          longitude,
          office.latitude,
          office.longitude,
        );
        setDistance(dist);
        onLocationVerified(dist <= office.radius, dist);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
      { enableHighAccuracy: true },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [office, onLocationVerified]);

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/10">
        <Loader2 className="animate-spin text-emerald-400" size={20} />
        <span className="text-sm text-white/60 font-medium tracking-tight">
          Detecting location...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 bg-rose-500/10 rounded-xl border border-rose-500/20">
        <AlertCircle className="text-rose-400" size={20} />
        <span className="text-sm text-rose-400 font-medium tracking-tight">
          GPS Error: {error}
        </span>
      </div>
    );
  }

  const isWithinRange = distance !== null && distance <= office.radius;

  return (
    <div
      className={`flex flex-col gap-3 p-4 rounded-xl border transition-all ${
        isWithinRange
          ? "bg-emerald-500/10 border-emerald-500/20"
          : "bg-rose-500/10 border-rose-500/20"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin
            className={isWithinRange ? "text-emerald-400" : "text-rose-400"}
            size={18}
          />
          <span className="text-sm font-semibold text-white">
            {office.name}
          </span>
        </div>
        {isWithinRange ? (
          <CheckCircle2 className="text-emerald-400" size={18} />
        ) : (
          <AlertCircle className="text-rose-400" size={18} />
        )}
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-white/40">Distance: {distance?.toFixed(1)}m</span>
        <span className="text-white/40">Allowed: {office.radius}m</span>
      </div>

      {!isWithinRange && (
        <p className="text-[10px] text-rose-400/80 font-medium uppercase tracking-widest">
          Out of office range. Attendance will fail.
        </p>
      )}
    </div>
  );
};
