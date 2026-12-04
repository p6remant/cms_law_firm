import type { LucideIcon } from 'lucide-react';
import {
  accordionGroupIcon,
  accordionIcon,
  buttonIcon,
  checkboxIcon,
  columnOneIcon,
  columnsThreeEqualIcon,
  columnsTwoEqualIcon,
  columnsTwoThirtySeventyIcon,
  dividerIcon,
  formIcon,
  headingIcon,
  iconBlockIcon,
  imageBoxIcon,
  imageIcon,
  inputIcon,
  labelIcon,
  layoutFiveColumnsIcon,
  layoutFourColumnsIcon,
  layoutOneColumnIcon,
  layoutThreeColumnsFiftyTwentyFiveTwentyFiveIcon,
  layoutThreeColumnsIcon,
  layoutThreeColumnsTwentyFiveFiftyTwentyFiveIcon,
  layoutThreeColumnsTwentyFiveTwentyFiveFiftyIcon,
  layoutTwoColumnsFiftyFiftyIcon,
  layoutTwoColumnsSeventyFiveTwentyFiveIcon,
  layoutTwoColumnsTwentyFiveSeventyFiveIcon,
  linkBoxIcon,
  linkIcon,
  mapIcon,
  navbarIcon,
  radioIcon,
  richTextIcon,
  sectionIcon,
  selectIcon,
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
      { name: 'GridPresetOneColumn', label: '1 Column', icon: columnOneIcon },
      { name: 'GridPresetTwoColumns', label: '2 Columns', icon: columnsTwoEqualIcon },
      { name: 'GridPresetThreeColumns', label: '3 Columns', icon: columnsThreeEqualIcon },
      {
        name: 'GridPresetTwoColumnsThirtySeventy',
        label: '2 Columns 3/7',
        icon: columnsTwoThirtySeventyIcon,
      },
      { name: 'SectionBlock', label: 'Section', icon: sectionIcon },
      { name: 'DividerBlock', label: 'Divider', icon: dividerIcon },
      { name: 'Heading', label: 'Heading', icon: headingIcon },
      { name: 'Text', label: 'Text', icon: textIcon },
      { name: 'RichText', label: 'Rich Text', icon: richTextIcon },
      { name: 'LinkBlock', label: 'Link', icon: linkIcon },
      { name: 'LinkBoxBlock', label: 'Link Box', icon: linkBoxIcon },
      { name: 'Button', label: 'Button', icon: buttonIcon },
      { name: 'ImageUpload', label: 'Image', icon: imageIcon },
      { name: 'ImageBoxBlock', label: 'Image Box', icon: imageBoxIcon },
      { name: 'VideoUpload', label: 'Video', icon: videoIcon },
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
      { name: 'FormButtonBlock', label: 'Button', icon: buttonIcon },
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
    items: [
      { name: 'GridPresetOneColumn', label: '1 Column', icon: layoutOneColumnIcon },
      {
        name: 'GridPresetTwoColumnsFiftyFifty',
        label: '2 Columns 50/50',
        icon: layoutTwoColumnsFiftyFiftyIcon,
      },
      {
        name: 'GridPresetTwoColumnsTwentyFiveSeventyFive',
        label: '2 Columns 25/75',
        icon: layoutTwoColumnsTwentyFiveSeventyFiveIcon,
      },
      {
        name: 'GridPresetTwoColumnsSeventyFiveTwentyFive',
        label: '2 Columns 75/25',
        icon: layoutTwoColumnsSeventyFiveTwentyFiveIcon,
      },
      { name: 'GridPresetThreeColumns', label: '3 Columns', icon: layoutThreeColumnsIcon },
      {
        name: 'GridPresetThreeColumnsFiftyTwentyFiveTwentyFive',
        label: '3 Columns 50/25/25',
        icon: layoutThreeColumnsFiftyTwentyFiveTwentyFiveIcon,
      },
      {
        name: 'GridPresetThreeColumnsTwentyFiveFiftyTwentyFive',
        label: '3 Columns 25/50/25',
        icon: layoutThreeColumnsTwentyFiveFiftyTwentyFiveIcon,
      },
      {
        name: 'GridPresetThreeColumnsTwentyFiveTwentyFiveFifty',
        label: '3 Columns 25/25/50',
        icon: layoutThreeColumnsTwentyFiveTwentyFiveFiftyIcon,
      },
      { name: 'GridPresetFourColumns', label: '4 Columns', icon: layoutFourColumnsIcon },
      { name: 'GridPresetFiveColumns', label: '5 Columns', icon: layoutFiveColumnsIcon },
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
