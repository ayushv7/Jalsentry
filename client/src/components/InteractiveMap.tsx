import React, { useEffect, useRef } from 'react';
import { WaterSource, IncidentCluster } from '../types';
import L from 'leaflet';

interface InteractiveMapProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  selectedSourceId?: string;
  selectedClusterId?: string;
  onSelectSource?: (source: WaterSource) => void;
  onSelectCluster?: (cluster: IncidentCluster) => void;
  height?: string;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  sources,
  clusters,
  selectedSourceId,
  selectedClusterId,
  onSelectSource,
  onSelectCluster,
  height = '420px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center: Bagru, Jaipur / North India
      const map = L.map(mapContainerRef.current, {
        center: [26.9124, 75.7873],
        zoom: 12,
        zoomControl: true,
      });

      // Dark Matter CartoDB tiles
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
      layersGroupRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      // Keep map alive during tab transitions
    };
  }, []);

  // Update map markers when data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const bounds = L.latLngBounds([]);

    // 1. Draw Active Incident Clusters (ST_DWithin buffer circles)
    clusters.forEach((cluster) => {
      if (cluster.status === 'verified_closed') return;

      const lat = cluster.center.latitude;
      const lng = cluster.center.longitude;
      bounds.extend([lat, lng]);

      // ST_DWithin radius circle (150m)
      const circleColor = cluster.riskLevel === 'CRITICAL' ? '#ef4444' : '#f59e0b';
      const circle = L.circle([lat, lng], {
        radius: 150, // 150 meters ST_DWithin detection zone
        color: circleColor,
        weight: 1.5,
        fillColor: circleColor,
        fillOpacity: 0.18,
        dashArray: '4, 4',
      });

      circle.bindTooltip(`ST_DWithin Cluster: ${cluster.id} (${cluster.reportsCount} reports)`, {
        sticky: true,
        className: 'bg-slate-900 text-white text-xs px-2 py-1 rounded border border-slate-700',
      });

      circle.addTo(group);

      // Pulsing cluster icon
      const clusterHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group">
          <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full ${
            cluster.riskLevel === 'CRITICAL' ? 'bg-red-400 opacity-60' : 'bg-amber-400 opacity-60'
          }"></span>
          <div class="relative flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs text-white shadow-lg ${
            cluster.riskLevel === 'CRITICAL' ? 'bg-red-600 ring-2 ring-red-300' : 'bg-amber-600 ring-2 ring-amber-300'
          }">
            ${cluster.reportsCount}
          </div>
        </div>
      `;

      const clusterIcon = L.divIcon({
        html: clusterHtml,
        className: 'custom-cluster-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const clusterMarker = L.marker([lat, lng], { icon: clusterIcon });
      clusterMarker.on('click', () => {
        onSelectCluster?.(cluster);
      });

      clusterMarker.bindPopup(`
        <div class="p-1">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs font-mono font-bold text-sky-400">${cluster.id}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${
              cluster.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
            }">${cluster.riskLevel} (${cluster.riskScore}/100)</span>
          </div>
          <p class="font-semibold text-sm text-slate-100">${cluster.sourceName}</p>
          <p class="text-xs text-slate-400 mt-1">Clustered Reports: <strong>${cluster.reportsCount} complaints</strong></p>
          <p class="text-xs text-slate-400">Target SLA: <strong>${cluster.slaHours}h</strong></p>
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
      let markerBg = 'bg-emerald-600';
      let ringColor = 'ring-emerald-400';
      if (source.status === 'contaminated') {
        markerBg = 'bg-rose-600';
        ringColor = 'ring-rose-400';
      } else if (source.status === 'under_inspection') {
        markerBg = 'bg-amber-500';
        ringColor = 'ring-amber-300';
      }

      const iconHtml = `
        <div class="relative cursor-pointer transition-transform hover:scale-110 ${isSelected ? 'scale-125 z-50' : ''}">
          <div class="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-md ring-2 ${ringColor} ${markerBg}">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
        </div>
      `;

      const sourceIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-source-icon',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([lat, lng], { icon: sourceIcon });

      marker.on('click', () => {
        onSelectSource?.(source);
      });

      marker.bindPopup(`
        <div class="p-1">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs font-mono font-bold text-sky-400">${source.id}</span>
            <span class="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
              source.status === 'safe'
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                : source.status === 'contaminated'
                ? 'bg-red-950 text-red-300 border border-red-700'
                : 'bg-amber-950 text-amber-300 border border-amber-700'
            }">${source.status.replace('_', ' ')}</span>
          </div>
          <h4 class="font-bold text-sm text-slate-100">${source.name}</h4>
          <p class="text-xs text-slate-400 mt-1">${source.location.address}</p>
          <div class="mt-2 text-xs text-slate-300 flex items-center justify-between border-t border-slate-700 pt-1">
            <span>Type: <strong class="capitalize">${source.type.replace('_', ' ')}</strong></span>
            <span>Pop: <strong>${source.populationServed}</strong></span>
          </div>
        </div>
      `);

      marker.addTo(group);
    });

    if (bounds.isValid() && sources.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [sources, clusters, selectedSourceId, selectedClusterId]);

  return (
    <div
      ref={mapContainerRef}
      style={{ height }}
      className="w-full rounded-xl overflow-hidden border border-slate-800 shadow-xl relative z-0"
    />
  );
};

