import abuelaInteriorJson from './maps/abuela_interior.json';
import casaInteriorJson from './maps/casa_interior.json';
import enginyeriaInteriorJson from './maps/enginyeria_interior.json';
import overworldJson from './maps/overworld.json';
import safInteriorJson from './maps/saf_interior.json';
import type { MapData } from '../engine/types';

/**
 * Registro central de mapas (exterior + 4 interiores).
 */
export const MAPS: Record<string, MapData> = {
  overworld: overworldJson as MapData,
  casa_interior: casaInteriorJson as MapData,
  abuela_interior: abuelaInteriorJson as MapData,
  saf_interior: safInteriorJson as MapData,
  enginyeria_interior: enginyeriaInteriorJson as MapData,
};

export const INITIAL_MAP_ID = 'overworld';
