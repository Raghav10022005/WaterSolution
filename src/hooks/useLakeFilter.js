import { useState } from 'react';
import { ALL_WATER_BODIES, CITIES_DATA } from '../data/waterBodies';

// Only Maharashtra for now - add more states here later
export const STATES = ['Maharashtra'];
export const ALL_CITIES = 'ALL';

const CITY_NAMES = Object.keys(CITIES_DATA);

export const cityOptions = [
  { value: ALL_CITIES, label: 'All Cities' },
  ...CITY_NAMES.map((c) => ({ value: c, label: c })),
];

export const cityOfLake = (lake) =>
  lake ? CITY_NAMES.find((c) => CITIES_DATA[c].some((l) => l.id === lake.id)) : undefined;

/**
 * State / City filter shared by every page that shows <MapSidebar />.
 * `filterProps` can be spread straight onto the sidebar.
 */
export default function useLakeFilter(initialLake = null) {
  const [stateName, setStateName] = useState(STATES[0]);
  const [city, setCity] = useState(cityOfLake(initialLake) || ALL_CITIES);

  const lakes = city === ALL_CITIES ? ALL_WATER_BODIES : CITIES_DATA[city] || [];

  return {
    setCity,
    filterProps: {
      states: STATES,
      stateValue: stateName,
      onStateChange: setStateName,
      cityOptions,
      cityValue: city,
      onCityChange: setCity,
      lakes,
    },
  };
}