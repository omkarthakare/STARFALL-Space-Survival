import type { CollectibleType } from '../../types/game';

export const COLLECTIBLE_CONFIG: Record<
  CollectibleType,
  { color: string; emissive: string; label: string }
> = {
  credits: { color: '#facc15', emissive: '#eab308', label: '+CR' },
  health: { color: '#22c55e', emissive: '#16a34a', label: '+HP' },
  shield: { color: '#38bdf8', emissive: '#0284c7', label: '+SHD' },
  weapon_upgrade: { color: '#f97316', emissive: '#ea580c', label: '+WPN' },
  xp: { color: '#a855f7', emissive: '#9333ea', label: '+XP' },
};
