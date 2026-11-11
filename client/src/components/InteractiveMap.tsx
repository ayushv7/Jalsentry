import React, { useEffect, useRef, useState } from 'react';
import { WaterSource, IncidentCluster } from '../types';
import L from 'leaflet';
import { Layers, MapPin } from 'lucide-react';

interface InteractiveMapProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  selectedSourceId?: string;
  selectedClusterId?: string;
  onSelectSource?: (source: WaterSource) => void;
  onSelectCluster?: (cluster: IncidentCluster) => void;
  height?: string;
}

// 100% Open-Source Zero-API-Key Tile Providers
const TILE_PROVIDERS = {
  osm: {
    name: 'OpenStreetMap (Standard)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  carto_minimal: {
    name: 'Clean Minimalist',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO',
    maxZoom: 19,
  },
  carto_dark: {
    name: 'Minimal Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO',
    maxZoom: 19,
  }
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  sources,
  clusters,
  selectedSourceId,
  selectedClusterId,
  onSelectSource,
  onSelectCluster,
  height = '440px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);
  const [currentStyle, setCurrentStyle] = useState<'osm' | 'carto_minimal' | 'carto_dark'>('osm');

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center: India - Bagru / North India
      const map = L.map(mapContainerRef.current, {
        center: [26.9124, 75.7873],
        zoom: 12,
        zoomControl: true,
      });

      // Default Open Source OpenStreetMap (Zero API key required)
      const provider = TILE_PROVIDERS.osm;
      tileLayerRef.current = L.tileLayer(provider.url, {
        attribution: provider.attribution,
        maxZoom: provider.maxZoom,
      }).addTo(map);

      mapInstanceRef.current = map;
      layersGroupRef.current = L.layerGroup().addTo(map);
    }
  }, []);

  // Handle tile style change
  const handleStyleChange = (styleKey: 'osm' | 'carto_minimal' | 'carto_dark') => {
    setCurrentStyle(styleKey);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const provider = TILE_PROVIDERS[styleKey];
    tileLayerRef.current = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);
  };

  // Update map markers when data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const bounds = L.latLngBounds([]);

    // 1. Draw Active Incident Clusters (PostGIS ST_DWithin 150m buffer)
    clusters.forEach((cluster) => {
      if (cluster.status === 'verified_closed') return;

      const lat = cluster.center.latitude;
      const lng = cluster.center.longitude;
      bounds.extend([lat, lng]);

      const isCritical = cluster.riskLevel === 'CRITICAL';
      const circleColor = isCritical ? '#e11d48' : '#d97706';

      // Minimalist ST_DWithin buffer zone
      const circle = L.circle([lat, lng], {
        radius: 150, // 150m PostGIS detection radius
        color: circleColor,
        weight: 1.5,
        fillColor: circleColor,
        fillOpacity: 0.12,
        dashArray: '3, 4',
      });

      circle.bindTooltip(`ST_DWithin Cluster: ${cluster.id} (${cluster.reportsCount} reports)`, {
        sticky: true,
        className: 'bg-slate-900 text-slate-100 text-[11px] font-mono px-2 py-1 rounded-md border border-slate-700 shadow-sm',
      });

      circle.addTo(group);

      // Clean, minimal cluster indicator
      const clusterHtml = `
        <div class="relative flex items-center justify-center cursor-pointer">
          <div class="flex items-center justify-center w-7 h-7 rounded-full font-mono font-bold text-[11px] text-white border ${
            isCritical ? 'bg-rose-600 border-rose-400' : 'bg-amber-600 border-amber-400'
          }">
            ${cluster.reportsCount}
          </div>
        </div>
      `;

      const clusterIcon = L.divIcon({
        html: clusterHtml,
        className: 'clean-cluster-icon',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const clusterMarker = L.marker([lat, lng], { icon: clusterIcon });
      clusterMarker.on('click', () => {
        onSelectCluster?.(cluster);
      });

      clusterMarker.bindPopup(`
        <div class="p-1 font-sans">
          <div class="flex items-center justify-between gap-2 mb-1.5 font-mono">
            <span class="text-xs font-bold text-sky-400">${cluster.id}</span>
            <span class="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded ${
              isCritical ? 'bg-rose-950 text-rose-300' : 'bg-amber-950 text-amber-300'
            }">${cluster.riskLevel} (${cluster.riskScore})</span>
          </div>
          <p class="font-semibold text-xs text-slate-100">${cluster.sourceName}</p>
          <div class="mt-2 text-[11px] text-slate-400 border-t border-slate-800 pt-1 space-y-0.5">
            <div>Reports: <strong class="text-slate-200">${cluster.reportsCount} clustered</strong></div>
            <div>Target SLA: <strong class="text-slate-200">${cluster.slaHours}h response</strong></div>
          </div>
        </div>
      `);

      clusterMarker.addTo(group);
    });

    // 2. Draw Water Sources
    sources.forEach((source) => {
      const lat = source.location.latitude;
      const lng = source.location.longitude;
      bounds.extend([lat, lng]);

      const isSelected = selectedSourceId === source.id;

      // Status color
      let markerBg = 'bg-emerald-600 border-emerald-400';
      if (source.status === 'contaminated') {
        markerBg = 'bg-rose-600 border-rose-400';
      } else if (source.status === 'under_inspection') {
        markerBg = 'bg-amber-500 border-amber-300';
      }

      const iconHtml = `
        <div class="relative cursor-pointer transition-transform ${isSelected ? 'scale-125 z-50' : 'hover:scale-110'}">
          <div class="w-6 h-6 rounded-full flex items-center justify-center text-white border ${markerBg}">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
        </div>
      `;

      const sourceIcon = L.divIcon({
        html: iconHtml,
        className: 'clean-source-icon',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([lat, lng], { icon: sourceIcon });

      marker.on('click', () => {
        onSelectSource?.(source);
      });

      marker.bindPopup(`
        <div class="p-1 font-sans">
          <div class="flex items-center justify-between gap-2 mb-1 font-mono">
            <span class="text-xs font-bold text-sky-400">${source.id}</span>
            <span class="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded ${
              source.status === 'safe'
                ? 'bg-emerald-950 text-emerald-300'
                : source.status === 'contaminated'
                ? 'bg-rose-950 text-rose-300'
                : 'bg-amber-950 text-amber-300'
            }">${source.status.replace('_', ' ')}</span>
          </div>
          <h4 class="font-bold text-xs text-slate-100">${source.name}</h4>
          <p class="text-[11px] text-slate-400 mt-0.5">${source.location.address}</p>
          <div class="mt-2 text-[11px] text-slate-300 border-t border-slate-800 pt-1 flex justify-between">
            <span class="capitalize text-slate-400">${source.type.replace('_', ' ')}</span>
            <span>Pop: <strong class="text-white">${source.populationServed}</strong></span>
          </div>
        </div>
      `);

      marker.addTo(group);
    });

    if (bounds.isValid() && sources.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }
  }, [sources, clusters, selectedSourceId, selectedClusterId]);

  return (
    // isolation: isolate scopes Leaflet's internal z-indices so they never bleed above page modals
    <div className="relative w-full rounded-lg overflow-hidden border border-[#1e2430]" style={{ isolation: 'isolate' }}>
      {/* Map Style Selector Overlay (Minimal & 100% Free Open-Source Tiles) */}
      <div className="absolute top-2.5 right-2.5 z-[400] bg-[#12161f]/95 border border-[#1e2430] rounded-md p-1 flex items-center gap-1">
        <span className="text-[10px] font-mono text-slate-400 pl-1 pr-1 flex items-center gap-1">
          <Layers className="w-3 h-3 text-sky-400" />
          <span>Tiles:</span>
        </span>
        <button
          onClick={() => handleStyleChange('osm')}
          className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
            currentStyle === 'osm'
              ? 'bg-sky-600 text-white font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          OSM Open
        </button>
        <button
          onClick={() => handleStyleChange('carto_minimal')}
          className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
            currentStyle === 'carto_minimal'
              ? 'bg-sky-600 text-white font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Light
        </button>
        <button
          onClick={() => handleStyleChange('carto_dark')}
          className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all ${
            currentStyle === 'carto_dark'
              ? 'bg-sky-600 text-white font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Dark
        </button>
      </div>

      <div ref={mapContainerRef} style={{ height }} className="w-full bg-[#0b0e14]" />
    </div>
  );
};
