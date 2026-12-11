import type { CustomField } from '@puckeditor/core';
import { createRepeaterField } from '@/features/editor/config/repeater-field';
import type { FeatureIconName, FeatureItem } from '@/features/editor/types';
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

export const FEATURE_ICON_OPTIONS: { label: string; value: FeatureIconName }[] =
  FEATURE_ICON_NAMES.map((icon) => ({
    label: FEATURE_ICON_LABELS[icon],
    value: icon,
  }));

/**
 * Rule of the feature card list: the inspector owns the repeatable data (add,
 * remove, reorder) while every surrounding text is edited inline.
 */
export const featureItemsField: CustomField<FeatureItem[]> = createRepeaterField<FeatureItem>({
  label: 'Feature Items',
  defaultItem: {
    icon: 'check-circle',
    title: 'New Feature',
    description: 'Describe how this capability supports clear execution.',
  },
  getSummary: (item) => item.title || 'Feature Item',
  addLabel: 'Add feature card',
  fields: [
    {
      type: 'select',
      key: 'icon',
      label: 'Icon',
      options: FEATURE_ICON_OPTIONS,
    },
    { type: 'text', key: 'title', label: 'Title' },
    { type: 'textarea', key: 'description', label: 'Description' },
  ],
});
