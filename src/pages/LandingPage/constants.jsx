import {
  CalendarClock,
  AlertTriangle,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import { PAST_REPORTS } from '../../data/pastReports';

export const NAV_SECTIONS = {
  about: {
    index: '01 / ABOUT',
    title: 'Purity in intelligence.',
    subtitle: 'Water-Body Intelligence (W1)',
    body: 'Pravaah.ai pairs Sentinel-2 multispectral and Sentinel-1 SAR satellite imagery into an early warning system for lakes, reservoirs, and rivers. Built for MPCB, Water Resources Department, BMC, PMC, and NMC.',
  },
  reports: {
    index: '02 / REPORTS',
    title: 'Evidence across every season.',
    subtitle: 'Dated Spectral & Area Logs',
    body: 'Dated NDWI, NDCI and NDTI trend reports, checked against MPCB field samples.',
    reports: PAST_REPORTS,
  },
  location: {
    index: '03 / LOCATION',
    title: 'Monitored waters.',
    subtitle: 'Active Basins (> 1 Hectare)',
    body: 'Currently tracking Ambazari Lake & Futala Lake (NMC, Nagpur), Khadakwasla Reservoir (PMC, Pune), and Powai Lake (BMC, Mumbai) with automated buffer-zone monitoring.',
  },
};

export const MODULES = [
  {
    id: 'weekly',
    num: '01',
    tag: 'SATELLITE INGEST',
    title: 'Weekly data update',
    metric: 'Sentinel-2 • S1 SAR',
    summary: 'Fresh multispectral & radar passes synced with automatic cloud-gap tracking.',
    details:
      'Monitors COPERNICUS/S2_SR_HARMONIZED and COPERNICUS/S1_GRD revisit windows. When monsoon cloud obscures optical imagery, the pipeline falls back to SAR for reliable water-spread estimation.',
    icon: CalendarClock,
    glow: 'text-cyan-300',
  },
  {
    id: 'alerts',
    num: '02',
    tag: 'EARLY WARNING',
    title: 'Alert & Warnings',
    metric: '3 Active Flags',
    summary: 'Unusual algae spikes, turbidity surges, and suspected encroachment.',
    details:
      'Powered by Isolation Forest anomaly detection on historical readings and pretrained Dynamic World deep-learning segmentation to catch water turning into built-up or bare land.',
    icon: AlertTriangle,
    glow: 'text-amber-300',
  },
  {
    id: 'select',
    num: '03',
    tag: 'BASIN EXPLORER',
    title: 'Select water body',
    metric: 'BMC • PMC • NMC',
    summary: 'Jump into any lake or reservoir to inspect boundaries and storage curves.',
    details:
      'Filter monitored water bodies by municipal jurisdiction and inspect seasonal area-elevation-capacity trends alongside official GIS boundary polygons.',
    icon: MapPin,
    glow: 'text-emerald-300',
  },
  {
    id: 'process',
    num: '04',
    tag: 'CV PIPELINE',
    title: 'Clean and Process',
    metric: 'NDWI • NDCI • NDTI',
    summary: 'Cloud masking, SAR speckle filtering, Otsu thresholding & cleanup.',
    details:
      'Masks clouds and shadows, cleans SAR speckle noise, applies morphological shoreline cleanup, and calculates normalized water quality indices strictly over verified water pixels.',
    icon: SlidersHorizontal,
    glow: 'text-teal-300',
  },
];

// Accurate lat/lon outline of India [longitude, latitude]
export const INDIA_LON_LAT = [
  [74.7, 37.0], [77.8, 35.5], [79.0, 32.8], [80.2, 30.2], [81.0, 28.8],
  [84.5, 27.4], [88.1, 27.8], [89.0, 26.7], [92.0, 27.8], [95.0, 29.0],
  [97.3, 28.1], [96.0, 26.5], [94.8, 25.2], [93.2, 22.2], [92.2, 23.0],
  [91.8, 25.2], [89.8, 25.8], [89.0, 22.0], [87.0, 21.4], [85.0, 19.8],
  [83.3, 17.7], [80.8, 16.0], [80.3, 13.1], [79.8, 10.3], [77.5, 8.1],
  [76.2, 9.9], [74.8, 12.9], [73.8, 15.5], [72.8, 19.1], [72.6, 21.2],
  [70.8, 20.7], [69.0, 22.2], [68.2, 23.7], [70.2, 24.6], [69.5, 26.9],
  [71.0, 27.9], [73.0, 29.9], [74.5, 31.6], [74.0, 34.4],
];

// Accurate GPS coordinates [longitude, latitude]
export const INDIA_MARKERS = [
  { label: 'Nagpur • NMC', lon: 79.09, lat: 21.15, color: '#22d3ee', dx: 10, dy: -4 },
  { label: 'Pune • PMC', lon: 73.86, lat: 18.52, color: '#34d399', dx: 10, dy: 12 },
  { label: 'Mumbai • BMC', lon: 72.88, lat: 19.08, color: '#fbbf24', dx: -88, dy: -2 },
];