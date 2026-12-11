import {
  BarChart,
  CheckCircle,
  Globe,
  Layers,
  Lock,
  Shield,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { FeatureIconName } from '../types.ts';

/**
 * Icons available to the feature presets' icon pickers. Declared here so the
 * inspector field options and the renderer fallback read the same list.
 */
export const FEATURE_ICON_NAMES: readonly FeatureIconName[] = [
  'sparkles',
  'shield',
  'zap',
  'layers',
  'globe',
  'lock',
  'users',
  'bar-chart',
  'check-circle',
];

const FEATURE_ICON_MAP: Record<FeatureIconName, LucideIcon> = {
  sparkles: Sparkles,
  shield: Shield,
  zap: Zap,
  layers: Layers,
  globe: Globe,
  lock: Lock,
  users: Users,
  'bar-chart': BarChart,
  'check-circle': CheckCircle,
};

function normalizeFeatureIconName(icon?: string | null): FeatureIconName | undefined {
  if (typeof icon !== 'string') {
    return undefined;
  }

  switch (icon.trim().toLowerCase()) {
    case 'sparkles':
      return 'sparkles';
    case 'shield':
      return 'shield';
    case 'zap':
      return 'zap';
    case 'layers':
      return 'layers';
    case 'globe':
      return 'globe';
    case 'lock':
      return 'lock';
    case 'users':
      return 'users';
    case 'bar-chart':
      return 'bar-chart';
    case 'check-circle':
      return 'check-circle';
    default:
      return undefined;
  }
}

/**
 * Resolves a feature icon key to its Lucide component, falling back to CheckCircle.
 */
export function getFeatureIcon(icon?: FeatureIconName | (string & {}) | null): LucideIcon {
  const normalized = normalizeFeatureIconName(icon);
  return normalized ? FEATURE_ICON_MAP[normalized] : CheckCircle;
}
