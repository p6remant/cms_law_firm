import type { LucideIcon } from 'lucide-react';
import {
  accordionGroupIcon,
  accordionIcon,
  buttonIcon,
  checkboxIcon,
  dividerIcon,
  formIcon,
  iconBlockIcon,
  imageBoxIcon,
  inputIcon,
  labelIcon,
  layoutTwoColumnsFiftyFiftyIcon,
  linkIcon,
  mapIcon,
  navbarIcon,
  radioIcon,
  sectionIcon,
  selectIcon,
  spacerIcon,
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
      { name: 'FormCheckboxBlock', label: 'Checkbox', icon: checkboxIcon },
      { name: 'FormRadioBlock', label: 'Radio', icon: radioIcon },
    ],
  },
  {
    id: 'extra',
    label: 'Extra',
    items: [
      { name: 'NavbarBlock', label: 'Navbar', icon: navbarIcon },
      { name: 'AccordionBlock', label: 'Accordion', icon: accordionIcon },
      { name: 'AccordionGroupBlock', label: 'Accordion Group', icon: accordionGroupIcon },
    ],
  },
  {
    id: 'layout',
    label: 'Layout',
    items: [{ name: 'Columns', label: 'Columns', icon: layoutTwoColumnsFiftyFiftyIcon }],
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
