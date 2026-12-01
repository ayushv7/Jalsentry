import React, { useEffect, useRef, useState } from 'react';
import { WaterSource, IncidentCluster, FieldWorker, EquipmentResource, CitizenReport } from '../types';
import L from 'leaflet';
import { Layers, MapPin, Users, Wrench, Shield, CheckCircle, Navigation, Radio, AlertOctagon, HelpCircle } from 'lucide-react';

interface InteractiveMapProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  reports?: CitizenReport[];
  workers?: FieldWorker[];
  resources?: EquipmentResource[];
  selectedSourceId?: string;
  selectedClusterId?: string;
  selectedReportId?: string;
  selectedWorkerId?: string;
  onSelectSource?: (source: WaterSource) => void;
  onSelectCluster?: (cluster: IncidentCluster) => void;
  onSelectReport?: (report: CitizenReport) => void;
  onSelectWorker?: (worker: FieldWorker) => void;
  height?: string;
  clusterRadiusMeters?: number;
  onRadiusChange?: (radius: number) => void;
}

// 100% Free Open-Source Zero-API-Key Tile Providers (No watermarks)
const TILE_PROVIDERS = {
  osm: {
    name: 'OpenStreetMap Standard',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  esri_gray: {
    name: 'Canvas Minimal (Esri)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    subdomains: '',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    maxZoom: 16,
  },
  osm_topo: {
    name: 'OpenTopoMap',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap',
    maxZoom: 17,
  },
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  sources,
  clusters,
  reports = [],
  workers = [],
  resources = [],
  selectedSourceId,
  selectedClusterId,
  selectedReportId,
  selectedWorkerId,
  onSelectSource,
  onSelectCluster,
  onSelectReport,
  onSelectWorker,
  height = '480px',
  clusterRadiusMeters = 150,
  onRadiusChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);
  const routeGroupRef = useRef<L.LayerGroup | null>(null);

  const [currentStyle, setCurrentStyle] = useState<'osm' | 'esri_gray' | 'osm_topo'>('osm');
  const [showSources, setShowSources] = useState<boolean>(true);
  const [showClusters, setShowClusters] = useState<boolean>(true);
  const [showReports, setShowReports] = useState<boolean>(true);
  const [showPersonnel, setShowPersonnel] = useState<boolean>(true);
  const [showResources, setShowResources] = useState<boolean>(false);
  const [activeRadius, setActiveRadius] = useState<number>(clusterRadiusMeters);

  // Sync internal radius state with prop
  useEffect(() => {
    if (clusterRadiusMeters !== activeRadius) {
      setActiveRadius(clusterRadiusMeters);
    }
  }, [clusterRadiusMeters]);

  // Initialize Map safely with cleanup
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if ((mapContainerRef.current as any)._leaflet_id) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Default center: Bagru / Rajasthan coordinates
    const map = L.map(mapContainerRef.current, {
      center: [26.9124, 75.7873],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const provider = TILE_PROVIDERS[currentStyle];
    const tileLayer = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains,
      maxZoom: provider.maxZoom,
    }).addTo(map);

    tileLayerRef.current = tileLayer;
    layersGroupRef.current = L.layerGroup().addTo(map);
    routeGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Attach global popup event listener to cleanly route action buttons inside popups
    map.on('popupopen', (e) => {
      const popupEl = e.popup.getElement();
      if (!popupEl) return;

      const srcBtn = popupEl.querySelector('[data-action="inspect-source"]');
      if (srcBtn) {
        srcBtn.addEventListener('click', () => {
          const id = srcBtn.getAttribute('data-source-id');
          const found = sources.find((s) => s.id === id);
          if (found) onSelectSource?.(found);
        });
      }

      const clustBtn = popupEl.querySelector('[data-action="inspect-cluster"]');
      if (clustBtn) {
        clustBtn.addEventListener('click', () => {
          const id = clustBtn.getAttribute('data-cluster-id');
          const found = clusters.find((c) => c.id === id);
          if (found) onSelectCluster?.(found);
        });
      }

      const repBtn = popupEl.querySelector('[data-action="inspect-report"]');
      if (repBtn) {
        repBtn.addEventListener('click', () => {
          const id = repBtn.getAttribute('data-report-id');
          const found = reports.find((r) => r.id === id);
          if (found) onSelectReport?.(found);
        });
      }
    });

    const t1 = setTimeout(() => map.invalidateSize(), 80);
    const t2 = setTimeout(() => map.invalidateSize(), 300);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle tile switch
  const handleStyleChange = (styleKey: 'osm' | 'esri_gray' | 'osm_topo') => {
    setCurrentStyle(styleKey);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const provider = TILE_PROVIDERS[styleKey];
    tileLayerRef.current = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains,
      maxZoom: provider.maxZoom,
    }).addTo(map);
  };

  const handleRadiusSwitch = (r: number) => {
    setActiveRadius(r);
    onRadiusChange?.(r);
  };

  // Re-draw map layers and markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    const routeGroup = routeGroupRef.current;
    if (!map || !group || !routeGroup) return;

    group.clearLayers();
    routeGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    // ─────────────────────────────────────────────────────────────────────────
    // 1. INCIDENT CLUSTERS LAYER (PostGIS ST_DWithin Buffer)
    // ─────────────────────────────────────────────────────────────────────────
    if (showClusters) {
      clusters.forEach((cluster) => {
        const lat = cluster.center.latitude;
        const lng = cluster.center.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

        bounds.extend([lat, lng]);

        const isCritical = cluster.riskLevel === 'CRITICAL';
        const isClosed = cluster.status === 'verified_closed';
        const isSelected = selectedClusterId === cluster.id;
        const circleColor = isClosed ? '#16845B' : isCritical ? '#C53B42' : '#B7791F';

        // PostGIS ST_DWithin Buffer Circle
        const circle = L.circle([lat, lng], {
          radius: activeRadius,
          color: circleColor,
          weight: isSelected ? 2.5 : 1.5,
          fillColor: circleColor,
          fillOpacity: isSelected ? 0.18 : 0.08,
          dashArray: isClosed ? undefined : '3, 4',
        });

        circle.bindTooltip(`PostGIS Buffer (${activeRadius}m): ${cluster.id} • ${cluster.reportsCount} complaints`, {
          sticky: true,
          className: 'bg-white text-[#17191F] text-[10px] font-mono px-2 py-1 rounded shadow-xs border border-[#E6E8ED]',
        });
        circle.addTo(group);

        // Marker indicator
        const clusterHtml = `
          <div class="relative flex items-center justify-center cursor-pointer transition-transform ${isSelected ? 'scale-125' : 'hover:scale-110'}">
            <div class="flex items-center justify-center w-7 h-7 rounded-full font-mono font-bold text-[11px] text-white shadow-md border-2 border-white ${
              isClosed ? 'bg-[#16845B]' : isCritical ? 'bg-[#C53B42]' : 'bg-[#B7791F]'
            }">
              ${cluster.reportsCount}
            </div>
            ${isSelected ? '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#3157D5] rounded-full border border-white"></span>' : ''}
          </div>
        `;

        const clusterIcon = L.divIcon({
          html: clusterHtml,
          className: 'clean-cluster-icon',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const clusterMarker = L.marker([lat, lng], { icon: clusterIcon });
        clusterMarker.on('click', () => onSelectCluster?.(cluster));

        clusterMarker.bindPopup(`
          <div class="p-1 font-sans text-[#17191F] max-w-[240px]">
            <div class="flex items-center justify-between gap-2 mb-1.5 font-mono">
              <span class="text-xs font-bold text-[#3157D5]">${cluster.id}</span>
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                isClosed
                  ? 'bg-[#EBF7F2] text-[#16845B]'
                  : isCritical
                  ? 'bg-[#FDE8E9] text-[#C53B42]'
                  : 'bg-[#FEF7EC] text-[#B7791F]'
              }">${cluster.riskLevel} (${cluster.riskScore})</span>
            </div>
            <p class="font-bold text-xs text-[#17191F] leading-tight">${cluster.sourceName}</p>
            <div class="mt-2 text-[11px] text-[#687080] border-t border-[#E6E8ED]/60 pt-1.5 space-y-0.5">
              <div>Assigned: <strong class="text-[#17191F]">${cluster.assignedWorkerName || 'Unassigned'}</strong></div>
              <div>Status: <span class="capitalize font-semibold text-[#3157D5]">${cluster.status.replace('_', ' ')}</span></div>
              <div>Target SLA: <strong class="text-[#17191F]">${cluster.slaHours}h</strong></div>
              <div class="text-[10px] text-[#8C93A0]">Radius: ${activeRadius}m PostGIS buffer</div>
            </div>
            <button
              data-action="inspect-cluster"
              data-cluster-id="${cluster.id}"
              class="mt-2.5 w-full btn-secondary h-7 text-[10px] font-semibold text-center flex items-center justify-center"
            >
              Inspect Incident Triage &rarr;
            </button>
          </div>
        `);

        clusterMarker.addTo(group);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. WATER SOURCES LAYER (Registered Physical Assets)
    // ─────────────────────────────────────────────────────────────────────────
    if (showSources) {
      sources.forEach((source) => {
        const lat = source.location.latitude;
        const lng = source.location.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

        bounds.extend([lat, lng]);

        const isSelected = selectedSourceId === source.id;
        let markerBg = 'bg-[#16845B]';
        let statusBadge = 'Safe';
        if (source.status === 'contaminated') {
          markerBg = 'bg-[#C53B42]';
          statusBadge = 'Contaminated';
        } else if (source.status === 'under_inspection') {
          markerBg = 'bg-[#B7791F]';
          statusBadge = 'Under Inspection';
        } else if (source.status === 'maintenance') {
          markerBg = 'bg-[#687080]';
          statusBadge = 'Maintenance';
        }

        const iconHtml = `
          <div class="relative cursor-pointer transition-transform ${isSelected ? 'scale-125 z-40 ring-4 ring-[#3157D5]/40 rounded-full' : 'hover:scale-110'}">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm ${markerBg}">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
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
        marker.on('click', () => onSelectSource?.(source));

        const ftk = source.lastFTKResult;
        const ftkSummary = ftk
          ? `pH: ${ftk.ph} • Turb: ${ftk.turbidity} NTU • Cl: ${ftk.residualChlorine} mg/L`
          : 'Pending lab testing';

        marker.bindPopup(`
          <div class="p-1 font-sans text-[#17191F] max-w-[240px]">
            <div class="flex items-center justify-between gap-2 mb-1 font-mono">
              <span class="text-xs font-bold text-[#3157D5]">${source.id}</span>
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                source.status === 'safe'
                  ? 'bg-[#EBF7F2] text-[#16845B]'
                  : source.status === 'contaminated'
                  ? 'bg-[#FDE8E9] text-[#C53B42]'
                  : 'bg-[#FEF7EC] text-[#B7791F]'
              }">${statusBadge}</span>
            </div>
            <h4 class="font-bold text-xs text-[#17191F] leading-tight">${source.name}</h4>
            <p class="text-[11px] text-[#687080] mt-0.5">${source.location.address}</p>

            <div class="mt-2 text-[10px] text-[#687080] border-t border-[#E6E8ED]/60 pt-1.5 space-y-0.5">
              <div class="flex justify-between">
                <span class="capitalize">Type: <strong>${source.type.replace('_', ' ')}</strong></span>
                <span>Pop: <strong>${source.populationServed.toLocaleString()}</strong></span>
              </div>
              <div class="font-mono text-[9px] text-[#3157D5] mt-1">${ftkSummary}</div>
              <div class="text-[9px] text-[#8C93A0] font-mono mt-0.5">
                Coords: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E
              </div>
            </div>

            <button
              data-action="inspect-source"
              data-source-id="${source.id}"
              class="mt-2.5 w-full btn-primary h-7 text-[10px] font-semibold text-center flex items-center justify-center"
            >
              View Full Source Record &rarr;
            </button>
          </div>
        `);

        marker.addTo(group);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. CITIZEN-REPORTED COMPLAINTS LAYER (Requirement 2)
    // ─────────────────────────────────────────────────────────────────────────
    if (showReports && reports.length > 0) {
      reports.forEach((report) => {
        const lat = report.location?.latitude;
        const lng = report.location?.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

        bounds.extend([lat, lng]);

        const isSelected = selectedReportId === report.id;
        const isClosed = report.status === 'verified_closed' || report.status === 'repaired';
        const isProgress = report.status === 'investigating';
        const isAssigned = report.status === 'assigned' || report.status === 'prioritized';
        const isUnverified = report.status === 'submitted' || report.status === 'identified';

        let pinBg = 'bg-[#687080]';
        let statusText = 'Unverified Report';
        if (isClosed) {
          pinBg = 'bg-[#16845B]';
          statusText = 'Resolved';
        } else if (isProgress) {
          pinBg = 'bg-[#3157D5]';
          statusText = 'Inspection In Progress';
        } else if (isAssigned) {
          pinBg = 'bg-[#B7791F]';
          statusText = 'Awaiting Inspection';
        }

        const repHtml = `
          <div class="relative cursor-pointer transition-transform ${isSelected ? 'scale-125 z-30' : 'hover:scale-110'}">
            <div class="w-4 h-4 rounded-full flex items-center justify-center text-white border-2 border-white shadow-xs ${pinBg}">
              <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
            </div>
            ${report.isPotentialDuplicate ? '<span class="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#B7791F] border border-white"></span>' : ''}
          </div>
        `;

        const repIcon = L.divIcon({
          html: repHtml,
          className: 'clean-report-icon',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        const marker = L.marker([lat, lng], { icon: repIcon });
        marker.on('click', () => onSelectReport?.(report));

        marker.bindPopup(`
          <div class="p-1 font-sans text-[#17191F] max-w-[220px]">
            <div class="flex items-center justify-between gap-2 mb-1 font-mono">
              <span class="text-xs font-bold text-[#3157D5]">${report.id}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                isClosed
                  ? 'bg-[#EBF7F2] text-[#16845B]'
                  : isProgress
                  ? 'bg-[#F4F6FC] text-[#3157D5]'
                  : isAssigned
                  ? 'bg-[#FEF7EC] text-[#B7791F]'
                  : 'bg-[#F1F3F7] text-[#687080]'
              }">${statusText}</span>
            </div>
            <p class="font-bold text-xs text-[#17191F] line-clamp-2">${report.description}</p>
            <div class="mt-2 text-[10px] text-[#687080] border-t border-[#E6E8ED]/60 pt-1 space-y-0.5">
              <div>Reporter: <strong class="text-[#17191F]">${report.reporterName}</strong></div>
              <div>Matched Source: <strong class="text-[#3157D5]">${report.sourceId || 'Unregistered Point'}</strong></div>
              <div>Date: ${new Date(report.reportedAt).toLocaleDateString()}</div>
              ${report.isPotentialDuplicate ? '<div class="text-[#B7791F] font-semibold">⚠️ Flagged as potential duplicate submission</div>' : ''}
            </div>
          </div>
        `);

        marker.addTo(group);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. FIELD PERSONNEL (Inspection Units) LAYER (Requirement 5)
    // ─────────────────────────────────────────────────────────────────────────
    if (showPersonnel) {
      workers.forEach((worker) => {
        if (!worker.location) return;
        const lat = worker.location.latitude;
        const lng = worker.location.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

        bounds.extend([lat, lng]);

        const isSelected = selectedWorkerId === worker.id;
        const isAvailable = worker.activeTasksCount === 0;

        const workerHtml = `
          <div class="relative cursor-pointer transition-transform ${isSelected ? 'scale-125 z-50' : 'hover:scale-110'}">
            <div class="w-6 h-6 rounded-lg flex items-center justify-center text-white border-2 border-white shadow-md ${
              isAvailable ? 'bg-[#3157D5]' : 'bg-[#B7791F]'
            }">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <span class="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full border border-white ${
              isAvailable ? 'bg-[#16845B]' : 'bg-[#B7791F]'
            }"></span>
          </div>
        `;

        const workerIcon = L.divIcon({
          html: workerHtml,
          className: 'clean-worker-icon',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([lat, lng], { icon: workerIcon });
        marker.on('click', () => onSelectWorker?.(worker));

        marker.bindPopup(`
          <div class="p-1 font-sans text-[#17191F] max-w-[220px]">
            <div class="flex items-center justify-between gap-2 mb-1 font-mono">
              <span class="text-xs font-bold text-[#3157D5]">${worker.id}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                isAvailable ? 'bg-[#EBF7F2] text-[#16845B]' : 'bg-[#FEF7EC] text-[#B7791F]'
              }">${worker.status}</span>
            </div>
            <h4 class="font-bold text-xs text-[#17191F]">${worker.name}</h4>
            <p class="text-[11px] text-[#687080]">${worker.role}</p>
            <div class="mt-2 text-[10px] text-[#687080] border-t border-[#E6E8ED]/60 pt-1 space-y-0.5">
              <div>Phone: <strong class="text-[#17191F] font-mono">${worker.phone}</strong></div>
              <div>Active Tasks: <strong class="text-[#3157D5]">${worker.activeTasksCount}</strong> (${worker.resolvedTasksCount} completed)</div>
              <div>Base: ${worker.panchayat}</div>
            </div>
          </div>
        `);

        marker.addTo(group);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. EQUIPMENT & RESOURCE DEPOTS LAYER
    // ─────────────────────────────────────────────────────────────────────────
    if (showResources) {
      resources.forEach((resource) => {
        if (!resource.location) return;
        const lat = resource.location.latitude;
        const lng = resource.location.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;

        bounds.extend([lat, lng]);

        const isAvailable = resource.status === 'available';

        const resHtml = `
          <div class="relative cursor-pointer hover:scale-110 transition-transform">
            <div class="w-5 h-5 rounded-md flex items-center justify-center text-white border border-white shadow-sm ${
              isAvailable ? 'bg-[#16845B]' : 'bg-[#687080]'
            }">
              <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
              </svg>
            </div>
          </div>
        `;

        const resIcon = L.divIcon({
          html: resHtml,
          className: 'clean-resource-icon',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker([lat, lng], { icon: resIcon });
        marker.bindPopup(`
          <div class="p-1 font-sans text-[#17191F] max-w-[220px]">
            <div class="flex items-center justify-between gap-2 mb-1 font-mono">
              <span class="text-xs font-bold text-[#3157D5]">${resource.id}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                isAvailable ? 'bg-[#EBF7F2] text-[#16845B]' : 'bg-[#F1F3F7] text-[#687080]'
              }">${resource.status}</span>
            </div>
            <h4 class="font-bold text-xs text-[#17191F]">${resource.name}</h4>
            <p class="text-[11px] text-[#687080] mt-0.5">Depot: ${resource.location.depotName}</p>
          </div>
        `);

        marker.addTo(group);
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 6. REAL DISPATCH ROUTE (Requirement 5)
    // ─────────────────────────────────────────────────────────────────────────
    if (selectedClusterId) {
      const activeCluster = clusters.find((c) => c.id === selectedClusterId);
      if (activeCluster && activeCluster.assignedWorkerId) {
        const assignedWorker = workers.find((w) => w.id === activeCluster.assignedWorkerId);
        if (assignedWorker && assignedWorker.location) {
          const lat1 = assignedWorker.location.latitude;
          const lon1 = assignedWorker.location.longitude;
          const lat2 = activeCluster.center.latitude;
          const lon2 = activeCluster.center.longitude;

          const polyline = L.polyline(
            [
              [lat1, lon1],
              [lat2, lon2],
            ],
            {
              color: '#3157D5',
              weight: 2.5,
              dashArray: '5, 8',
              opacity: 0.8,
            }
          );

          polyline.bindTooltip(`Dispatch Route: ${assignedWorker.name} -> ${activeCluster.sourceName}`, {
            sticky: true,
            className: 'bg-white text-[#17191F] text-[11px] font-mono px-2 py-1 rounded shadow-sm',
          });

          polyline.addTo(routeGroup);
        }
      }
    }

    // Center map on selected entity
    if (selectedClusterId) {
      const activeCluster = clusters.find((c) => c.id === selectedClusterId);
      if (activeCluster) {
        map.flyTo([activeCluster.center.latitude, activeCluster.center.longitude], 13, { duration: 0.8 });
      }
    } else if (selectedSourceId) {
      const activeSource = sources.find((s) => s.id === selectedSourceId);
      if (activeSource) {
        map.flyTo([activeSource.location.latitude, activeSource.location.longitude], 14, { duration: 0.8 });
      }
    } else if (bounds.isValid() && (sources.length > 0 || clusters.length > 0)) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }
  }, [
    sources,
    clusters,
    reports,
    workers,
    resources,
    selectedSourceId,
    selectedClusterId,
    selectedReportId,
    selectedWorkerId,
    showSources,
    showClusters,
    showReports,
    showPersonnel,
    showResources,
    activeRadius,
  ]);

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden shadow-xs bg-[#F8F9FB]"
      style={{ isolation: 'isolate' }}
    >
      {/* Map Control Bar Overlay (Tiles, Radius & Layer Toggles) */}
      <div className="absolute top-3 right-3 z-[400] flex flex-wrap items-center gap-1.5 bg-white/95 backdrop-blur-md shadow-sm rounded-xl p-1.5 text-[10px] font-mono text-[#687080] border border-[#E6E8ED]/70">
        {/* Tile Provider Toggles */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#E6E8ED]/60">
          <Layers className="w-3.5 h-3.5 text-[#3157D5]" />
          <button
            onClick={() => handleStyleChange('osm')}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              currentStyle === 'osm' ? 'bg-[#3157D5] text-white font-semibold shadow-xs' : 'hover:text-[#17191F]'
            }`}
          >
            OSM
          </button>
          <button
            onClick={() => handleStyleChange('esri_gray')}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              currentStyle === 'esri_gray' ? 'bg-[#3157D5] text-white font-semibold shadow-xs' : 'hover:text-[#17191F]'
            }`}
          >
            Minimal
          </button>
          <button
            onClick={() => handleStyleChange('osm_topo')}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              currentStyle === 'osm_topo' ? 'bg-[#3157D5] text-white font-semibold shadow-xs' : 'hover:text-[#17191F]'
            }`}
          >
            Topo
          </button>
        </div>

        {/* ST_DWithin Radius Selector (Requirement 3) */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#E6E8ED]/60">
          <Radio className="w-3.5 h-3.5 text-[#B7791F]" />
          <span className="text-[9px] text-[#8C93A0] uppercase font-sans">Buffer:</span>
          {[50, 100, 150, 250].map((r) => (
            <button
              key={r}
              onClick={() => handleRadiusSwitch(r)}
              className={`px-1.5 py-0.5 rounded-md transition-all ${
                activeRadius === r
                  ? 'bg-[#FEF7EC] text-[#B7791F] font-bold shadow-2xs'
                  : 'hover:text-[#17191F]'
              }`}
            >
              {r}m
            </button>
          ))}
        </div>

        {/* Layer Visibility Toggles */}
        <div className="flex items-center gap-1 pl-0.5">
          <button
            onClick={() => setShowSources(!showSources)}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              showSources ? 'bg-[#EBF7F2] text-[#16845B] font-semibold' : 'text-[#8C93A0] line-through'
            }`}
            title="Registered Water Sources"
          >
            Sources ({sources.length})
          </button>
          <button
            onClick={() => setShowClusters(!showClusters)}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              showClusters ? 'bg-[#FEF7EC] text-[#B7791F] font-semibold' : 'text-[#8C93A0] line-through'
            }`}
            title="PostGIS ST_DWithin Incident Clusters"
          >
            Clusters ({clusters.length})
          </button>
          <button
            onClick={() => setShowReports(!showReports)}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              showReports ? 'bg-[#F1F3F7] text-[#17191F] font-semibold' : 'text-[#8C93A0] line-through'
            }`}
            title="Individual Citizen Complaints"
          >
            Complaints ({reports.length})
          </button>
          <button
            onClick={() => setShowPersonnel(!showPersonnel)}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              showPersonnel ? 'bg-[#F4F6FC] text-[#3157D5] font-semibold' : 'text-[#8C93A0] line-through'
            }`}
            title="Field Inspection Personnel"
          >
            Inspectors
          </button>
          <button
            onClick={() => setShowResources(!showResources)}
            className={`px-2 py-0.5 rounded-lg transition-all ${
              showResources ? 'bg-[#F1F3F7] text-[#17191F] font-semibold' : 'text-[#8C93A0] line-through'
            }`}
            title="Emergency Equipment Depots"
          >
            Depots
          </button>
        </div>
      </div>

      <div ref={mapContainerRef} style={{ height }} className="w-full bg-[#F8F9FB]" />
    </div>
  );
};
