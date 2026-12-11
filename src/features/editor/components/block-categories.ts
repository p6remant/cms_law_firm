import type { LucideIcon } from 'lucide-react';
import {
  accordionGroupIcon,
  buttonIcon,
  carouselIcon,
  columnOneIcon,
  dividerIcon,
  formIcon,
  iconBlockIcon,
  imageBoxIcon,
  inputIcon,
  labelIcon,
  layoutOneColumnIcon,
  linkIcon,
  mapIcon,
  marqueeIcon,
  navbarIcon,
  orbitIcon,
  progressBarIcon,
  sectionIcon,
  selectIcon,
  spacerIcon,
  tabsIcon,
  textareaIcon,
  textIcon,
  videoIcon,
} from '../../../assets/icon/name-icon/index.ts';
import type { CmsEditorComponentProps } from '@/features/editor/types';

type BlockCategory = {
  id: string;
  label: string;
  items: {
    name: keyof CmsEditorComponentProps;
    label: string;
    icon?: LucideIcon | string;
  }[];
};

/**
 * Basic building blocks for customizing a page. Section presets assembled from
 * blocks (Features Grid, Features Split, FAQ Centered, FAQ Split, Team, CTA
 * Banner, CTA Split) are inserted from the Design panel, alongside Hero, Stats,
 * Contact and Footer.
 *
 * Layout has three structural primitives: Row & Stack (a plain flex
 * container), Column (a collection of Box cells) and Grid (a 2D card grid).
 * Layouts from earlier revisions stay registered so old pages still render.
 */
export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  {
    id: 'basic',
    label: 'Basic',
    items: [
      { name: 'SectionBlock', label: 'Section', icon: sectionIcon },
      { name: 'DividerBlock', label: 'Divider', icon: dividerIcon },
      { name: 'Space', label: 'Spacer', icon: spacerIcon },
      { name: 'Text', label: 'Text', icon: textIcon },
      { name: 'LinkBlock', label: 'Link', icon: linkIcon },
      { name: 'NavLinksBlock', label: 'Nav Links', icon: linkIcon },
      { name: 'Button', label: 'Button', icon: buttonIcon },
      { name: 'ImageBoxBlock', label: 'Image Box', icon: imageBoxIcon },
      { name: 'VideoUpload', label: 'Video Box', icon: videoIcon },
      { name: 'Map', label: 'Map', icon: mapIcon },
      { name: 'IconBlock', label: 'Icon', icon: iconBlockIcon },
    ],
  },
  {
    id: 'forms',
    label: 'Forms',
    items: [
      { name: 'FormBlock', label: 'Form', icon: formIcon },
      { name: 'FormInputBlock', label: 'Input', icon: inputIcon },
      { name: 'FormTextareaBlock', label: 'Textarea', icon: textareaIcon },
      { name: 'FormSelectBlock', label: 'Select', icon: selectIcon },
      { name: 'FormButtonBlock', label: 'Submit button', icon: buttonIcon },
      { name: 'FormLabelBlock', label: 'Label', icon: labelIcon },
    ],
  },
  {
    id: 'extra',
    label: 'Extra',
    items: [
      { name: 'Navbar', label: 'Navbar', icon: navbarIcon },
      { name: 'AccordionGroupBlock', label: 'Accordion', icon: accordionGroupIcon },
      { name: 'FaqList', label: 'FAQ List', icon: accordionGroupIcon },
    ],
  },
  {
    id: 'widgets',
    label: 'Widgets',
    items: [
      { name: 'CarouselBlock', label: 'Carousel', icon: carouselIcon },
      { name: 'TabsBlock', label: 'Tabs', icon: tabsIcon },
      { name: 'MarqueeBlock', label: 'Marquee', icon: marqueeIcon },
      { name: 'ProgressBarBlock', label: 'Progress Bar', icon: progressBarIcon },
      { name: 'OrbitBlock', label: 'Orbit', icon: orbitIcon },
    ],
  },
  {
    id: 'layout',
    label: 'Layout',
    items: [
      { name: 'Flex', label: 'Row & Stack', icon: layoutOneColumnIcon },
      { name: 'ColumnGroupBlock', label: 'Column', icon: columnOneIcon },
    ],
  },
];

export function toggleBlockCategory(current: ReadonlySet<string>, categoryId: string): Set<string> {
  const next = new Set(current);
  if (next.has(categoryId)) {
    next.delete(categoryId);
  } else {
    next.add(categoryId);
  }
  return next;
}
