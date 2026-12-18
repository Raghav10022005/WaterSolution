// Analysis layers shown as tabs on the 2D water-body page.
// Add a new layer here and it appears as a tab automatically
// (then add its drawing to components/LakeSchematic.jsx).

export const LAYERS = [
  {
    id: 'ndwi',
    tab: 'NDWI',
    title: 'Water mask (NDWI)',
    mapLabel: 'Water mask (NDWI) · (B3 − B8) / (B3 + B8)',
    description:
      'Pixels above the lake-specific threshold are treated as water. All other indices are computed on these pixels only.',
    legendTitle: 'NDWI · cut-off tuned per lake',
    legendMin: '−1 land',
    legendMax: '+1 water',
    gradient: 'linear-gradient(90deg, #9a4a1f 0%, #d9d3c7 50%, #3348d4 100%)',
  },
  {
    id: 'ndci',
    tab: 'NDCI · algae',
    title: 'Chlorophyll / algae (NDCI)',
    mapLabel: 'Algae index (NDCI) · (B5 − B4) / (B5 + B4)',
    description:
      'Red-edge ratio computed on water pixels. Higher values point to chlorophyll-a build-up, an early sign of algal bloom.',
    legendTitle: 'NDCI · algae intensity',
    legendMin: '0 clear',
    legendMax: '+1 bloom',
    gradient: 'linear-gradient(90deg, #1d4ed8 0%, #22c55e 55%, #facc15 100%)',
  },
  {
    id: 'ndti',
    tab: 'NDTI · turbidity',
    title: 'Turbidity (NDTI)',
    mapLabel: 'Turbidity (NDTI) · (B4 − B3) / (B4 + B3)',
    description:
      'Highlights suspended sediment in the water. Darker, browner areas are more turbid, usually near inlets and shorelines.',
    legendTitle: 'NDTI · turbidity',
    legendMin: 'clear',
    legendMax: 'turbid',
    gradient: 'linear-gradient(90deg, #5aa0d6 0%, #b9a377 55%, #7a4b22 100%)',
  },
  {
    id: 'encroachment',
    tab: 'Encroachment',
    title: 'Encroachment check',
    mapLabel: 'Encroachment · boundary + buffer vs built-up change',
    description:
      'Compares the lake boundary and its buffer zone against new built-up pixels. Flags show where to check first; field teams confirm.',
    legendTitle: 'Encroachment · unverified flags',
    legendMin: 'boundary',
    legendMax: 'flag',
    gradient: 'linear-gradient(90deg, #ffffff 0%, #fbbf24 55%, #f43f5e 100%)',
  },
  {
    id: 'sar',
    tab: 'SAR spread',
    title: 'SAR water spread',
    mapLabel: 'Sentinel-1 GRD · VV backscatter · water extent',
    description:
      'Radar sees through cloud, so the water extent can be tracked on every pass, including monsoon days when optical images are blocked.',
    legendTitle: 'SAR · VV backscatter (dB)',
    legendMin: 'dark = water',
    legendMax: 'bright = land',
    gradient: 'linear-gradient(90deg, #0b0f14 0%, #6b7280 55%, #e5e7eb 100%)',
  },
];

export const WORKFLOW_STEPS = [
  { text: 'Select water body · boundary + buffer', state: 'done' },
  { text: 'Collect · Sentinel-2 MS, Sentinel-1 SAR', state: 'done' },
  { text: 'Clean · cloud mask, speckle filter, Otsu', state: 'done' },
  { text: 'Detect · indices, Dynamic World, Isolation Forest', state: 'done' },
  { text: 'Verify on ground · MPCB samples pending', state: 'pending' },
  { text: 'Report and act', state: 'todo' },
];