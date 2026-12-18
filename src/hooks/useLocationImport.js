import { useCallback, useState } from 'react';
import { MAX_IMPORT_POINTS, extractPoints } from '../utils/locationImport';

/**
 * Holds the points imported from a JSON file.
 * Create it once (in App) and pass it to every page, so imported points
 * survive switching between the satellite map and the 2D page.
 */
export default function useLocationImport() {
  const [points, setPoints] = useState([]);
  const [info, setInfo] = useState(null); // { fileName, skipped, truncated }
  const [error, setError] = useState('');

  // Resolves with the imported points, or null if the file was rejected.
  const importFile = useCallback(async (file) => {
    if (!file) return null;
    setError('');

    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      setError('Not a valid JSON file.');
      return null;
    }

    const { points: found, skipped } = extractPoints(data);
    if (found.length === 0) {
      setError('No valid latitude / longitude values found in this file.');
      return null;
    }
    const truncated = found.length > MAX_IMPORT_POINTS;
    const used = truncated ? found.slice(0, MAX_IMPORT_POINTS) : found;

    setPoints(used);
    setInfo({ fileName: file.name, skipped, truncated });
    return used;
  }, []);

  const clear = useCallback(() => {
    setPoints([]);
    setInfo(null);
    setError('');
  }, []);

  return { points, info, error, importFile, clear };
}