"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type LatLng = { lat: number; lng: number };

// Maputo / Marracuene
const DEFAULT_CENTER: [number, number] = [-25.85, 32.6];
const DEFAULT_ZOOM = 11;

// Pino preto em SVG: evita os ficheiros de icone padrao do Leaflet (que quebram com bundlers).
const pinIcon = L.divIcon({
  className: "kzn-pin",
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M16 0C7.2 0 0 7 0 15.6 0 27 16 42 16 42s16-15 16-26.4C32 7 24.8 0 16 0z" fill="#0A0A0A"/>
    <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
  </svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
});

function ClickToPlace({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

function FlyTo({ target }: { target: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
  }, [target, map]);
  return null;
}

export default function LocationPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng | null) => void }) {
  const [flyTarget, setFlyTarget] = useState<LatLng | null>(null);
  const [gpsState, setGpsState] = useState<"idle" | "loading">("idle");
  const [message, setMessage] = useState<string>();
  const markerRef = useRef<L.Marker>(null);

  const dragHandlers = useMemo(
    () => ({
      dragend() {
        const m = markerRef.current;
        if (m) onChange({ lat: m.getLatLng().lat, lng: m.getLatLng().lng });
      },
    }),
    [onChange],
  );

  function locateMe() {
    setMessage(undefined);
    if (!("geolocation" in navigator)) return setMessage("O seu navegador não suporta localização GPS.");
    setGpsState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onChange(p);
        setFlyTarget(p);
        setGpsState("idle");
      },
      (err) => {
        setGpsState("idle");
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? "Permissão de localização negada. Marque o local no mapa."
            : "Não foi possível obter a sua localização. Marque o local no mapa.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={locateMe}
          disabled={gpsState === "loading"}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-ice disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            <circle cx="12" cy="12" r="8" />
          </svg>
          {gpsState === "loading" ? "A obter localização..." : "Usar minha localização atual (GPS)"}
        </button>
        {value && (
          <button type="button" onClick={() => onChange(null)} className="text-xs font-medium text-muted underline hover:text-ink">
            Remover pino
          </button>
        )}
      </div>

      <div className="kzn-map overflow-hidden rounded-lg border border-zinc-300">
        <MapContainer center={DEFAULT_CENTER} zoom={DEFAULT_ZOOM} scrollWheelZoom={false} style={{ height: 340, width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <ClickToPlace onPick={onChange} />
          <FlyTo target={flyTarget} />
          {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} draggable eventHandlers={dragHandlers} ref={markerRef} />}
        </MapContainer>
      </div>

      <p className="text-xs text-muted" aria-live="polite">
        {message ??
          (value
            ? `Local marcado (${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}). Arraste o pino para ajustar.`
            : "Toque no mapa para marcar o local exato da entrega, ou use o GPS.")}
      </p>
    </div>
  );
}
