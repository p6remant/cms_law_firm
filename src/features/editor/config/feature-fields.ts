import type { FeatureIconName } from '@/features/editor/types';
import { FEATURE_ICON_NAMES } from '@/features/editor/utils/feature-utils';

const FEATURE_ICON_LABELS: Record<FeatureIconName, string> = {
  sparkles: 'Sparkles',
  shield: 'Shield',
  zap: 'Zap',
  layers: 'Layers',
  globe: 'Globe',
  lock: 'Lock',
  users: 'Users',
  'bar-chart': 'Bar Chart',
  'check-circle': 'Check Circle',
};

/** Icon options shared by every feature block that stores a curated icon key. */
export const FEATURE_ICON_OPTIONS: { label: string; value: FeatureIconName }[] =
  FEATURE_ICON_NAMES.map((icon) => ({
    label: FEATURE_ICON_LABELS[icon],
    value: icon,
  }));
