import type { DecayState } from '../types';

export function stateFor(
  decay: number,
  isProtected: boolean,
  isDefault: boolean
): DecayState {
  if (isProtected || isDefault) return 'mausoleum';
  if (decay <= 19) return 'fresh';
  if (decay <= 49) return 'weathered';
  if (decay <= 74) return 'mossy';
  if (decay <= 94) return 'failing';
  return 'collapsed';
}
