import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Check, MapPinOff } from 'lucide-react';
import type { CitizenReport, EquipmentResource, FieldWorker, IncidentCluster, WaterSource } from '../types';
import { cn, focusRing } from '../lib/cn';
import { Button, EmptyState, SegmentedControl } from './ui';
import { clusterMarker, reportMarker, resourceMarker, sourceMarker, workerMarker } from './mapMarkers';

interface InteractiveMapProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  reports?: CitizenReport[];
  workers?: FieldWorker[];
  resources?: EquipmentResource[];
  selectedSourceId?: string;
  selectedClusterId?: string;
  onSelectSource?: (source: WaterSource) => void;
  onSelectCluster?: (cluster: IncidentCluster) => void;
  onSelectReport?: (report: CitizenReport) => void;
  onSelectWorker?: (worker: FieldWorker) => void;
  clusterRadiusMeters?: number;
  onRadiusChange?: (radius: number) => void;
  mapClassName?: string;
}

type TileStyle = 'osm' | 'esri_gray' | 'osm_topo';

const TILE_PROVIDERS: Record<TileStyle, { url: string; subdomains: string; attribution: string; maxZoom: number }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  esri_gray: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    subdomains: '',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 16,
  },
  osm_topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Style &copy; OpenTopoMap',
    maxZoom: 17,
  },
};

type LayerKey = 'sources' | 'clusters' | 'reports' | 'personnel' | 'resources';

const LEGEND = [
  { label: 'Critical', color: 'var(--color-risk-critical)' },
  { label: 'High', color: 'var(--color-risk-high)' },
  { label: 'Medium', color: 'var(--color-risk-medium)' },
  { label: 'Safe / closed', color: 'var(--color-success)' },
  { label: 'Inspector', color: 'var(--color-primary)' },
];

function resolveColor(value: string): string {
  const match = value.match(/^var\((--[\w-]+)\)$/);
  if (!match) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim() || value;
}

const isValidPoint = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng);

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  sources,
  clusters,
  reports = [],
  workers = [],
  resources = [],
  selectedSourceId,
  selectedClusterId,
  onSelectSource,
  onSelectCluster,
  onSelectReport,
  onSelectWorker,
  clusterRadiusMeters = 150,
  onRadiusChange,
  mapClassName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const dataRef = useRef({ sources, clusters, reports, onSelectSource, onSelectCluster, onSelectReport });
  dataRef.current = { sources, clusters, reports, onSelectSource, onSelectCluster, onSelectReport };

  const [tileStyle, setTileStyle] = useState<TileStyle>('osm');
  const [tilesFailed, setTilesFailed] = useState(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    sources: true,
    clusters: true,
    reports: true,
    personnel: true,
    resources: false,
  });

  const attachTiles = (map: L.Map, style: TileStyle) => {
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const provider = TILE_PROVIDERS[style];
    let loadedAny = false;
    const tiles = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains,
      maxZoom: provider.maxZoom,
    });
    tiles.on('tileload', () => {
      loadedAny = true;
      setTilesFailed(false);
    });
    tiles.on('tileerror', () => {
      if (!loadedAny) setTilesFailed(true);
    });
    tiles.addTo(map);
    tileLayerRef.current = tiles;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { center: [26.9124, 75.7873], zoom: 12, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    attachTiles(map, 'osm');

    map.on('popupopen', (e) => {
      const el = e.popup.getElement();
      if (!el) return;
      el.querySelector('[data-action="inspect-source"]')?.addEventListener('click', (ev) => {
        const id = (ev.currentTarget as HTMLElement).getAttribute('data-source-id');
        const found = dataRef.current.sources.find((s) => s.id === id);
        if (found) dataRef.current.onSelectSource?.(found);
      });
      el.querySelector('[data-action="inspect-cluster"]')?.addEventListener('click', (ev) => {
        const id = (ev.currentTarget as HTMLElement).getAttribute('data-cluster-id');
        const found = dataRef.current.clusters.find((c) => c.id === id);
        if (found) dataRef.current.onSelectCluster?.(found);
      });
    });

    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  const handleStyleChange = (style: TileStyle) => {
    setTileStyle(style);
    if (mapRef.current) attachTiles(mapRef.current, style);
  };

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const bounds = L.latLngBounds([]);

    if (layers.clusters) {
      clusters.forEach((cluster) => {
        const { latitude: lat, longitude: lng } = cluster.center;
        if (!isValidPoint(lat, lng)) return;
        bounds.extend([lat, lng]);
        const selected = selectedClusterId === cluster.id;
        const { icon, popup, color: colorVar } = clusterMarker(cluster, selected);
        const color = resolveColor(colorVar);
        L.circle([lat, lng], {
          radius: clusterRadiusMeters,
          color,
          weight: selected ? 2.5 : 1.5,
          fillColor: color,
          fillOpacity: selected ? 0.18 : 0.08,
          dashArray: cluster.status === 'verified_closed' ? undefined : '3, 4',
        }).addTo(group);
        L.marker([lat, lng], { icon, title: `${cluster.id} ${cluster.sourceName}` })
          .on('click', () => onSelectCluster?.(cluster))
          .bindPopup(popup)
          .addTo(group);
      });
    }

    if (layers.sources) {
      sources.forEach((source) => {
        const { latitude: lat, longitude: lng } = source.location;
        if (!isValidPoint(lat, lng)) return;
        bounds.extend([lat, lng]);
        const { icon, popup } = sourceMarker(source, selectedSourceId === source.id);
        L.marker([lat, lng], { icon, title: source.name })
          .on('click', () => onSelectSource?.(source))
          .bindPopup(popup)
          .addTo(group);
      });
    }

    if (layers.reports) {
      reports.forEach((report) => {
        const lat = report.location?.latitude;
        const lng = report.location?.longitude;
        if (!isValidPoint(lat, lng)) return;
        bounds.extend([lat, lng as number]);
        const { icon, popup } = reportMarker(report, false);
        L.marker([lat, lng as number], { icon, title: report.id })
          .on('click', () => onSelectReport?.(report))
          .bindPopup(popup)
          .addTo(group);
      });
    }

    if (layers.personnel) {
      workers.forEach((worker) => {
        const lat = worker.location?.latitude;
        const lng = worker.location?.longitude;
        if (!isValidPoint(lat, lng)) return;
        bounds.extend([lat, lng as number]);
        const { icon, popup } = workerMarker(worker, false);
        L.marker([lat, lng as number], { icon, title: worker.name })
          .on('click', () => onSelectWorker?.(worker))
          .bindPopup(popup)
          .addTo(group);
      });
    }

    if (layers.resources) {
      resources.forEach((resource) => {
        const lat = resource.location?.latitude;
        const lng = resource.location?.longitude;
        if (!isValidPoint(lat, lng)) return;
        bounds.extend([lat, lng as number]);
        const { icon, popup } = resourceMarker(resource);
        L.marker([lat, lng as number], { icon, title: resource.name }).bindPopup(popup).addTo(group);
      });
    }

    const activeCluster = selectedClusterId ? clusters.find((c) => c.id === selectedClusterId) : undefined;
    if (activeCluster?.assignedWorkerId) {
      const worker = workers.find((w) => w.id === activeCluster.assignedWorkerId);
      if (worker?.location) {
        L.polyline(
          [
            [worker.location.latitude, worker.location.longitude],
            [activeCluster.center.latitude, activeCluster.center.longitude],
          ],
          { color: resolveColor('var(--color-primary)'), weight: 2.5, dashArray: '5, 8', opacity: 0.8 }
        )
          .bindTooltip(`Dispatch route: ${worker.name} → ${activeCluster.sourceName}`, { sticky: true })
          .addTo(group);
      }
    }

    if (activeCluster) {
      map.flyTo([activeCluster.center.latitude, activeCluster.center.longitude], 13, { duration: 0.8 });
    } else if (selectedSourceId) {
      const source = sources.find((s) => s.id === selectedSourceId);
      if (source) map.flyTo([source.location.latitude, source.location.longitude], 14, { duration: 0.8 });
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }
  }, [sources, clusters, reports, workers, resources, selectedSourceId, selectedClusterId, layers, clusterRadiusMeters]);

  const layerToggles: { key: LayerKey; label: string }[] = [
    { key: 'sources', label: `Sources (${sources.length})` },
    { key: 'clusters', label: `Clusters (${clusters.length})` },
    { key: 'reports', label: `Complaints (${reports.length})` },
    { key: 'personnel', label: 'Inspectors' },
    { key: 'resources', label: 'Depots' },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl
          size="sm"
          label="Base map"
          value={tileStyle}
          onChange={handleStyleChange}
          options={[
            { value: 'osm', label: 'Streets' },
            { value: 'esri_gray', label: 'Minimal' },
            { value: 'osm_topo', label: 'Terrain' },
          ]}
        />
        <SegmentedControl
          size="sm"
          label="Cluster buffer radius"
          value={String(clusterRadiusMeters)}
          onChange={(v) => onRadiusChange?.(Number(v))}
          options={[50, 100, 150, 250].map((r) => ({ value: String(r), label: `${r} m` }))}
        />
      </div>

      <div className="flex max-w-full gap-2 overflow-x-auto scrollbar-none" role="group" aria-label="Map layers">
        {layerToggles.map(({ key, label }) => {
          const on = layers[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-xs font-medium transition-colors',
                focusRing,
                on ? 'border-primary bg-primary-subtle text-primary' : 'border-border-strong bg-surface text-muted hover:text-fg'
              )}
            >
              {on && <Check className="h-3 w-3" aria-hidden="true" />}
              {label}
            </button>
          );
        })}
      </div>

      <div
        className={cn('relative min-h-0 overflow-hidden rounded-xl border border-border', mapClassName ?? 'h-[360px]')}
        style={{ isolation: 'isolate' }}
      >
        <div ref={containerRef} className="h-full w-full" />
        {tilesFailed && (
          <div className="absolute inset-0 z-[700] flex items-center justify-center bg-surface-muted p-4">
            <EmptyState
              icon={MapPinOff}
              title="Map tiles could not load"
              description="Check your connection or try a different base map. Incident data is still listed alongside."
              action={
                <Button size="sm" onClick={() => handleStyleChange(tileStyle === 'osm' ? 'esri_gray' : 'osm')}>
                  Try another base map
                </Button>
              }
            />
          </div>
        )}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Map legend">
        {LEGEND.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
};
