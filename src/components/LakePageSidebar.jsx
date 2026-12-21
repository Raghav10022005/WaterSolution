import MapSidebar from './MapSidebar';
import useLakeFilter from '../hooks/useLakeFilter';
import useLocationImport from '../hooks/useLocationImport';
import { pointToLake } from '../utils/locationImport';

/**
 * The left sidebar used by the 2D and 3D water-body pages.
 * It is MapSidebar + the wiring both pages share (State/City filter, JSON import,
 * choosing a lake or an imported point). Anything passed as children is shown
 * under the list (the 3D page puts its "Layers" section there).
 */
export default function LakePageSidebar({
  lake,
  onSelectLake,
  onBack,
  viewMode,
  onViewModeChange,
  onResetToIndia,
  locationImport,
  children,
}) {
  const { filterProps } = useLakeFilter(lake);
  const ownImport = useLocationImport();
  const imp = locationImport || ownImport;

  return (
    <MapSidebar
      {...filterProps}
      onBack={onBack}
      backLabel="Back to Satellite Map"
      subtitle="Water-Body Analysis"
      viewMode={viewMode}
      onViewModeChange={onViewModeChange}
      selectedId={lake.id}
      onSelectLake={onSelectLake}
      importedPoints={imp.points}
      importInfo={imp.info}
      importError={imp.error}
      onImportFile={async (file) => {
        const used = await imp.importFile(file);
        // show the first imported point right here, like any other water body
        if (used) onSelectLake?.(pointToLake(used[0]));
      }}
      onClearImport={imp.clear}
      onSelectPoint={(pt) => onSelectLake?.(pointToLake(pt))}
      onReset={onResetToIndia}
    >
      {children}
    </MapSidebar>
  );
}