import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
import { FEATURE_ICON_NAMES, getFeatureIcon } from '../utils/feature-utils.ts';
import type { FeatureIconName } from '../types.ts';

void describe('feature-utils', () => {
  void describe('FEATURE_ICON_NAMES and getFeatureIcon', () => {
    void it('maps all 9 curated FeatureIconName keys to their exact Lucide icon components', () => {
      const expectedMap: Record<FeatureIconName, LucideIcon> = {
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

      assert.deepStrictEqual([...FEATURE_ICON_NAMES], Object.keys(expectedMap));
      assert.strictEqual(FEATURE_ICON_NAMES.length, 9);

      for (const iconName of FEATURE_ICON_NAMES) {
        assert.strictEqual(getFeatureIcon(iconName), expectedMap[iconName]);
      }
    });

    void it('supports trimmed case-insensitive lookup and falls back to CheckCircle on invalid inputs', () => {
      assert.strictEqual(getFeatureIcon('  SHIELD  '), Shield);
      assert.strictEqual(getFeatureIcon('Bar-Chart'), BarChart);
      assert.strictEqual(getFeatureIcon(' check-circle '), CheckCircle);

      assert.strictEqual(getFeatureIcon('rocket'), CheckCircle);
      assert.strictEqual(getFeatureIcon(''), CheckCircle);
      assert.strictEqual(getFeatureIcon('   '), CheckCircle);
      assert.strictEqual(getFeatureIcon(null), CheckCircle);
      assert.strictEqual(getFeatureIcon(undefined), CheckCircle);
      assert.strictEqual(getFeatureIcon(42 as unknown as string), CheckCircle);
    });
  });
});
