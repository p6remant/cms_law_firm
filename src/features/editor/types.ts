import { type Config, type Data, type Slot } from '@puckeditor/core';

export type SpacingValue =
  '0px' | '8px' | '16px' | '24px' | '32px' | '48px' | '64px' | '80px' | '96px';

export type PaddingBoxMode = 'all' | 'axis' | 'sides';

export type PaddingBoxValue = {
  mode: PaddingBoxMode;
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ResponsiveBreakpoint = 'tablet' | 'mobile';

export type ResponsiveBreakpointOverride = {
  hidden?: boolean;
  direction?: 'row' | 'column';
  columns?: 1 | 2 | 3 | 4 | 5;
  gap?: number;
  align?: TextAlign | 'start' | 'center' | 'end';
  justify?: 'start' | 'center' | 'end' | 'between';
  paddingBox?: PaddingBoxValue;
  widthPercent?: number;
};

export type ResponsiveProps = {
  tablet?: ResponsiveBreakpointOverride;
  mobile?: ResponsiveBreakpointOverride;
};

export type LayoutFieldProps = {
  padding?: SpacingValue;
  paddingBox?: PaddingBoxValue;
  widthPercent?: number;
  minHeightPx?: number;
  marginLeftPercent?: number;
  align?: TextAlign;
  /** Shrinks the block to its content instead of filling the column. Not resizable. */
  fitContent?: boolean;
  /**
   * Grows to share the parent flex row equally with its siblings. Used by Box
   * cells so a three-box column fills the row without percentage rounding.
   */
  grow?: boolean;
};

export type WithLayout<T> = T & {
  layout: LayoutFieldProps;
};

export type TextAlign = 'left' | 'center' | 'right';

export type FontWeightValue = 300 | 400 | 500 | 600 | 700 | 800;

/**
 * Shared Style-panel typography controls. Every text-bearing block accepts the
 * same six props so the inspector reads the same everywhere; `color` stays in
 * use on blocks whose toolbar already writes it.
 */
export type TypographyProps = {
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: FontWeightValue;
  /** Text colour override. `color` is honoured as a fallback. */
  textColor?: string;
  letterSpacingPx?: number;
  lineHeight?: number;
};

/** Shared Style-panel frame controls: background, border, radius and shadow. */
export type SurfaceProps = {
  surfaceColor?: string;
  surfaceBorderWidth?: number;
  surfaceBorderStyle?: 'solid' | 'dashed' | 'dotted' | 'double';
  surfaceBorderColor?: string;
  surfaceRadius?: number;
  surfaceShadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
};

/** Image and tint layers painted behind a container's content. */
export type BackgroundLayerProps = {
  backgroundImage?: string;
  /** 0–100. */
  backgroundImageOpacity?: number;
  backgroundPosition?: 'center' | 'top' | 'bottom';
  /** Any CSS colour or gradient. */
  overlayColor?: string;
  /** 0–100. */
  overlayOpacity?: number;
};

type BackgroundLayerKey = keyof BackgroundLayerProps;

export type HeroProps = WithLayout<{
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaLabel: string;
  align: TextAlign;
  theme: 'dark' | 'light';
}>;

export type FAQ1Props = SectionBlockProps;

export type FAQ2Props = SectionBlockProps;

export type LogoItem = {
  name: string;
};

export type LogosProps = WithLayout<{
  heading: string;
  logos: LogoItem[];
}>;

export type StatItem = {
  value: string;
  label: string;
  description?: string;
};

export type Stats1Props = WithLayout<{
  theme: 'dark' | 'light';
  items: StatItem[];
}>;

export type Stats2Props = WithLayout<{
  theme: 'dark' | 'light';
  items: StatItem[];
}>;

export type GridProps = WithLayout<{
  columns: 2 | 3 | 4;
  gap: number;
  items: Slot;
}>;

/**
 * A nestable vertical container. Unlike a Columns band cell, a Column owns its
 * own slot, so it can hold one or many blocks, accept another Column/Row, and
 * be targeted directly when dropping content.
 */
export type ColumnBlockProps = WithLayout<
  {
    items: Slot;
    gap: number;
    /** Cross-axis alignment inside the column (left/center/right). */
    horizontalAlign: ColumnsAlignItems;
    /** Main-axis alignment inside the column (top/center/bottom). */
    verticalAlign: ColumnsAlignItems;
    backgroundColor?: string;
    borderWidth?: number;
    borderColor?: string;
    borderRadius?: number;
    boxShadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    responsive?: ResponsiveProps;
  } & BackgroundLayerProps
>;

export type RowDistribution = 'auto' | 'zones';

export type RowProps = WithLayout<{
  items: Slot;
  direction: 'row' | 'column';
  justify: 'start' | 'center' | 'end' | 'between';
  alignItems: ColumnsAlignItems;
  gap: number;
  /** Legacy: kept so pages saved with Auto/Zones still type-check. */
  distribution?: RowDistribution;
  /** Legacy: the Row toolbar no longer exposes sticky. */
  sticky?: boolean;
  responsive?: ResponsiveProps;
}>;

export type GridBlockProps = WithLayout<{
  items: Slot;
  columns: 1 | 2 | 3 | 4 | 5;
  gap: number;
  responsive?: ResponsiveProps;
}>;

/**
 * A collection of Box cells. Boxes own their own alignment and width; the
 * collection owns direction, justify, cross-axis alignment and gap.
 */
export type ColumnGroupBlockProps = WithLayout<{
  items: Slot;
  direction: 'row' | 'column';
  justify: 'start' | 'center' | 'end' | 'between';
  alignItems: ColumnsAlignItems;
  gap: number;
  /** Row boxes take the full width below the `lg` breakpoint. */
  stackOnMobile?: boolean;
  responsive?: ResponsiveProps;
}>;

export type ColumnGroupWidthMode = 'equal' | 'custom';

export type NavLinkItem = {
  label: string;
  href: string;
  target?: '_self' | '_blank';
};

export type NavLinksBlockProps = WithLayout<{
  items: NavLinkItem[];
  direction: 'row' | 'column';
  gap: number;
  align: 'start' | 'center' | 'end';
  wrap: boolean;
  mobileMenu?: boolean;
  mobileCtaLabel?: string;
  mobileCtaHref?: string;
  mobileLogoUrl?: string;
  mobileLogoAlt?: string;
  mobileLogoHref?: string;
  mobileContacts?: { label: string; value: string }[];
  size: 'sm' | 'base' | 'lg';
  /** Link colour override; blank keeps the theme slate. */
  color?: string;
  /** Hover colour override; blank keeps the theme hover. */
  hoverColor?: string;
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  lineHeight?: number;
  /** Accessible name for the surrounding nav landmark. */
  ariaLabel?: string;
  responsive?: ResponsiveProps;
}>;

export type LogoBlockProps = WithLayout<{
  text: string;
  textColor?: string;
  imageUrl: string;
  alt: string;
  href: string;
  target: '_self' | '_blank';
  heightPx: number;
}>;

export type AccordionItem = {
  /** Optional leading index shown in the number colour, e.g. `01`. */
  number?: string;
  label: string;
  description: string;
};

export type AccordionIcon = 'chevron' | 'plus-minus' | 'arrow';

export type SectionPosition = 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
export type SectionShadow = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type SectionWidthMode = 'fill' | 'fit';

export type ColumnsCount = 1 | 2 | 3 | 4 | 5;

export type ColumnsAlignItems = 'start' | 'center' | 'end' | 'stretch' | 'between';

/**
 * One slot per row. Every row shares the same column count, widths, gap, and
 * alignment, so a 3 × 2 grid is three tracks across two bands. Rows are
 * explicit (default 1) and capped at {@link MAX_COLUMN_ROWS}.
 */
export const COLUMNS_ROW_SLOT_KEYS = [
  'row1',
  'row2',
  'row3',
  'row4',
  'row5',
  'row6',
  'row7',
  'row8',
  'row9',
  'row10',
  'row11',
  'row12',
] as const;

export type ColumnsRowSlotKey = (typeof COLUMNS_ROW_SLOT_KEYS)[number];

export type ColumnsRowSlots = {
  [Key in ColumnsRowSlotKey]?: Slot;
};

export type ColumnsProps = WithLayout<
  {
    columnCount: ColumnsCount;
    columnRatios?: number[];
    gap: number;
    alignItems: ColumnsAlignItems;
    /** Visible row bands. Every band uses the same column tracks. */
    rows: number;
  } & ColumnsRowSlots
>;

/**
 * Background presets for the Section block. Every value except `none` and
 * `custom` maps to an existing `@theme` colour token in `src/index.css`.
 */
export type SectionBackground =
  | 'none'
  | 'surface'
  | 'paper'
  | 'paper-alt'
  | 'line'
  | 'dark'
  | 'ink'
  | 'accent'
  | 'accent-dark'
  | 'custom';

/**
 * Section height is always a minimum, never a fixed box: content may grow the
 * section taller, but the stored value is never rewritten by the editor.
 */
export type SectionHeightMode = 'auto' | 'fill' | 'custom';

export type SectionBorderStyle = 'solid' | 'dashed' | 'dotted';

/** Which edge of the section paints the border. */
export type SectionBorderSide = 'all' | 'top' | 'right' | 'bottom' | 'left';

export type SectionContentAlign = 'start' | 'center' | 'end';

/**
 * `full` lets the section content span the whole band, `page` caps it to the
 * page content column (the same `.cms-page-container` other blocks use), and
 * `narrow` caps it to a 48rem reading column for centered copy.
 */
export type SectionContentWidth = 'full' | 'page' | 'narrow';

export type SectionBlockProps = WithLayout<SectionBlockBaseProps & BackgroundLayerProps>;

type SectionBlockBaseProps = {
  anchorId?: string;
  background?: SectionBackground;
  /** Only used when `background` is `custom`. */
  backgroundColor?: string;
  borderWidth?: number;
  borderStyle?: SectionBorderStyle;
  /** Edge that receives the border. Defaults to every side. */
  borderSides?: SectionBorderSide;
  borderColor?: string;
  borderRadius?: number;
  borderRadiusFull?: boolean;
  heightMode?: SectionHeightMode;
  /**
   * Horizontal alignment of the blocks inside the section. Left undefined keeps
   * the legacy behaviour where each block positions itself.
   */
  contentAlign?: SectionContentAlign;
  /** Caps the section content to the page column when set to `page`. */
  contentWidth?: SectionContentWidth;
  position?: SectionPosition;
  insetTop?: number;
  insetRight?: number;
  insetBottom?: number;
  insetLeft?: number;
  zIndex?: number;
  overflow?: 'visible' | 'hidden';
  boxShadow?: SectionShadow;
  widthMode?: SectionWidthMode;
  /**
   * Toggle from the canvas toolbar: the section keeps rendering in the editor
   * (so it stays editable) but is dropped from preview and the published page.
   */
  hiddenOnSite?: boolean;
  responsive?: ResponsiveProps;
  items: Slot;
};

export type DividerStyle = 'solid' | 'dashed' | 'dotted' | 'double';

export type DividerBlockProps = WithLayout<{
  style?: DividerStyle;
  thicknessPx?: number;
  /** Empty string falls back to `currentColor`, so the rule follows the theme. */
  color?: string;
  /** Space above the rule in px. */
  spaceAbovePx?: number;
  /** Space below the rule in px. */
  spaceBelowPx?: number;
}>;

export type LinkBlockProps = WithLayout<{
  content: string;
  href: string;
  target: '_self' | '_blank';
  /** Anchor destination. Mutually exclusive with `href` at the UI level. */
  anchorId: string;
  align: TextAlign;
  size: 'sm' | 'base' | 'lg';
  fontSizePx?: number;
  fontSizeRem?: string;
  color?: string;
  fontFamily?: string;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  lineHeight?: number;
  /** Legacy label from the pre-inline Link block. Read-only migration input. */
  label?: string;
}>;

export type ImageBoxBlockProps = WithLayout<
  {
    imageUrl: string;
    alt: string;
    /** 'auto' is Free form: width and height resize independently. */
    aspectRatio?: ImageAspectRatio;
    /** 0–100. */
    imageOpacity?: number;
  } & Pick<BackgroundLayerProps, 'overlayColor' | 'overlayOpacity'> &
    SurfaceProps
>;

export type IconBlockProps = WithLayout<
  {
    icon:
      | 'star'
      | 'shield'
      | 'check'
      | 'phone'
      | 'mail'
      | 'arrow'
      | 'scale'
      | 'map-pin'
      | 'clock'
      | 'quote';
    label: string;
    size: number;
  } & TypographyProps
>;

export type FormBlockProps = WithLayout<
  Omit<SectionBlockProps, 'layout' | 'anchorId' | 'items' | 'contentAlign' | BackgroundLayerKey> & {
    /** Vertical spacing between the form fields, in px. */
    gap?: number;
    items: Slot;
  }
>;

export type FormFieldType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';

export type FormSelectOption = {
  label: string;
  value: string;
};

/**
 * Label-side typography. The field primitives style their own label separately
 * from the control text so one block can use two type scales.
 */
export type FormLabelStyleProps = {
  labelFontFamily?: string;
  labelFontSizePx?: number;
  labelFontWeight?: FontWeightValue;
  labelColor?: string;
  labelLetterSpacingPx?: number;
  labelLineHeight?: number;
};

/** Optional helper copy under a field. */
export type FormDescriptionStyleProps = {
  descriptionColor?: string;
  descriptionFontSizePx?: number;
};

/**
 * Control-side styling for Input, Select and Textarea. `surface*` is the shared
 * frame (background, border, radius, shadow) and `focusRing*` is the two-layer
 * keyboard focus ring.
 */
export type FormFieldStyleProps = {
  fieldFontFamily?: string;
  fieldFontSizePx?: number;
  fieldFontWeight?: FontWeightValue;
  fieldColor?: string;
  fieldLetterSpacingPx?: number;
  fieldLineHeight?: number;
  placeholderColor?: string;
  surfaceColor?: string;
  surfaceBorderWidth?: number;
  surfaceBorderStyle?: SurfaceProps['surfaceBorderStyle'];
  surfaceBorderColor?: string;
  surfaceRadius?: number;
  surfaceShadow?: SurfaceProps['surfaceShadow'];
  focusRingWidth?: number;
  focusRingColor?: string;
  focusRingOffset?: number;
};

/** Content shared by the three form controls. */
export type FormFieldContentProps = {
  label: string;
  name: string;
  description: string;
  required: boolean;
};

export type FormInputBlockProps = WithLayout<
  FormFieldContentProps &
    FormLabelStyleProps &
    FormDescriptionStyleProps &
    FormFieldStyleProps &
    TypographyProps & {
      placeholder: string;
      type: FormFieldType;
    }
>;

export type FormTextareaBlockProps = WithLayout<
  FormFieldContentProps &
    FormLabelStyleProps &
    FormDescriptionStyleProps &
    FormFieldStyleProps &
    TypographyProps & {
      placeholder: string;
      rows: number;
    }
>;

export type FormSelectBlockProps = WithLayout<
  FormFieldContentProps &
    FormLabelStyleProps &
    FormDescriptionStyleProps &
    FormFieldStyleProps &
    TypographyProps & {
      placeholder: string;
      options: FormSelectOption[];
    }
>;

export type FormLabelBlockProps = WithLayout<
  {
    text: string;
    description: string;
    /** Visual marker only; the Label block owns no control. */
    required: boolean;
    align: TextAlign;
  } & FormLabelStyleProps &
    FormDescriptionStyleProps &
    TypographyProps
>;

export type FormCheckboxBlockProps = WithLayout<
  {
    label: string;
    name: string;
    checked: boolean;
  } & TypographyProps
>;

export type FormRadioBlockProps = WithLayout<
  {
    label: string;
    name: string;
    value: string;
    checked: boolean;
  } & TypographyProps
>;

export type NavbarBlockProps = {
  brand: string;
  links: string;
};

export type AccordionBlockProps = {
  title: string;
  content: string;
};

export type AccordionGroupBlockProps = WithLayout<{
  items: AccordionItem[];
  allowMultipleOpen: boolean;
  expandIcon: AccordionIcon;
  defaultOpenIndex: number;
  /** Question colour; blank keeps the default slate. */
  titleColor?: string;
  /** Answer colour; blank keeps the default muted slate. */
  bodyColor?: string;
  /** Expand icon colour; blank inherits the title colour. */
  iconColor?: string;
  /** Optional number colour for `item.number`; blank uses the icon colour. */
  numberColor?: string;
  /** Divider / outer border colour; blank keeps slate-200. */
  dividerColor?: string;
}>;

export type FlexProps = RowProps;

export type SpaceProps = WithLayout<{
  size: SpacingValue;
  direction: 'vertical' | 'horizontal';
  /** Exact size in px; wins over the preset `size` when set. */
  sizePx?: number;
}>;

export type HeadingProps = WithLayout<{
  title: string;
  level: 'h1' | 'h2' | 'h3';
  align: TextAlign;
  color?: string;
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  lineHeight?: number;
}>;

export type TextProps = WithLayout<{
  content: string;
  align: TextAlign;
  size: 'sm' | 'base' | 'lg';
  fontSizePx?: number;
  fontSizeRem?: string;
  displayMode?: 'block' | 'fit';
  color?: string;
  fontFamily?: string;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  lineHeight?: number;
  /** Caps the text width so long paragraphs stay readable. */
  maxWidthPx?: number;
  /** Eyebrow labels use uppercase without editing the stored copy. */
  textTransform?: 'none' | 'uppercase';
  /**
   * Named type scale. A preset renders through responsive classes instead of a
   * fixed pixel size: `section-title` is the 24/30/36px band heading,
   * `card-title` and `card-body` are the feature-card pair, and
   * `feature-row-title` / `feature-row-body` are the split-row pair.
   */
  sizePreset?:
    | 'none'
    | 'section-title'
    | 'card-title'
    | 'card-body'
    | 'feature-row-title'
    | 'feature-row-body'
    | 'eyebrow';
  /** Semantic element used for the text. Defaults to `div`. */
  as?: 'div' | 'p' | 'h1' | 'h2' | 'h3';
  /**
   * Renders the text as a pill: an inline bordered chip instead of a full-width
   * block. Used by preset badges, where the label should hug its copy.
   */
  chip?: boolean;
}>;

export type RichTextProps = WithLayout<{
  richtext: string;
  align?: TextAlign;
  size?: 'sm' | 'base' | 'lg';
  fontSizeRem?: string;
  displayMode?: 'block' | 'fit';
  color?: string;
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  lineHeight?: number;
}>;

export type ButtonVariant = 'solid' | 'outline' | 'link' | 'ghost';

export type ButtonColor = 'primary' | 'secondary' | 'danger' | 'warning' | 'light' | 'dark';

export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonRadius = 'none' | 'sm' | 'md' | 'lg' | 'pill';

export type ButtonIconPosition = 'start' | 'end';

export type ButtonIconName =
  | 'arrow-right'
  | 'arrow-left'
  | 'arrow-up-right'
  | 'chevron-right'
  | 'external-link'
  | 'check'
  | 'download'
  | 'mail'
  | 'phone'
  | 'calendar'
  | 'play'
  | 'star'
  | 'shield'
  | 'user';

export type ButtonAction = 'link' | 'anchor' | 'none';

/** Visual properties shared by the basic Button and the Form Submit button. */
export type ButtonStyleProps = {
  label: string;
  icon: ButtonIconName | '';
  iconPosition: ButtonIconPosition;
  variant: ButtonVariant;
  color: ButtonColor;
  size: ButtonSize;
  borderRadius: ButtonRadius;
  align: TextAlign;
  fontSizePx?: number;
  fontWeight?: FontWeightValue;
  letterSpacingPx?: number;
  /** Overrides the variant's text colour when set. */
  textColor?: string;
  /** Overrides the variant's fill when set. */
  backgroundColor?: string;
  /** Stretches the button to the full width of its parent. */
  fullWidth?: boolean;
};

export type ButtonProps = WithLayout<
  ButtonStyleProps & {
    action: ButtonAction;
    href: string;
    target: '_self' | '_blank';
    anchorId: string;
  }
>;

/**
 * The Form Submit button owns its submission configuration. It never carries a
 * link or anchor destination: clicking it submits the surrounding Form block.
 */
export type FormButtonBlockProps = WithLayout<
  ButtonStyleProps & {
    submitMode: FormSubmitMode;
    actionType: FormActionType;
    redirectUrl: string;
    successMessage: string;
    errorMessage: string;
  }
>;

export type MapLocationMode = 'coordinates' | 'link';
export type MapAspectRatio = 'auto' | '16/9' | '4/3' | '1/1';

export type MapProps = WithLayout<
  {
    locationMode: MapLocationMode;
    latitude: number | string;
    longitude: number | string;
    googleMapsUrl?: string;
    zoom: number;
    aspectRatio: MapAspectRatio;
  } & SurfaceProps
>;

export type FormSubmitMode = 'action' | 'redirect';
export type FormActionType = 'contact' | 'subscribe';

export type Contact1Props = WithLayout<{
  theme: 'dark' | 'light';
  eyebrow?: string;
  heading: string;
  description?: string;
  nameLabel?: string;
  emailLabel?: string;
  subjectLabel?: string;
  messageLabel?: string;
  submitLabel?: string;
  successMessage?: string;
  errorMessage?: string;
  submitMode?: FormSubmitMode;
  actionType?: FormActionType;
  redirectUrl?: string;
}>;

export type Contact2Props = WithLayout<{
  theme: 'dark' | 'light';
  badge?: string;
  heading: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
  nameLabel?: string;
  emailLabel?: string;
  messageLabel?: string;
  submitLabel?: string;
  successMessage?: string;
  errorMessage?: string;
}>;

export type SocialPlatform =
  'linkedin' | 'twitter' | 'facebook' | 'youtube' | 'instagram' | 'github' | 'pinterest';

export type SocialLinkItem = {
  platform: SocialPlatform;
  href: string;
  label?: string;
  id?: string;
  name?: string;
};

export type FooterLinkItem = {
  label: string;
  href: string;
  isExternal?: boolean;
  badge?: string;
};

export type FooterColumn = {
  title: string;
  links: FooterLinkItem[];
};

export type OfficeLocationItem = {
  city: string;
  address: string;
  phone: string;
  email?: string;
};

export type FooterSplitProps = WithLayout<{
  theme: 'dark' | 'light';
  statementQuote: string;
  statementAuthor?: string;
  firmName: string;
  tagline?: string;
  primaryEmail?: string;
  primaryPhone?: string;
  primaryAddress?: string;
  links?: FooterLinkItem[];
  socialLinks?: SocialLinkItem[];
  copyrightNotice?: string;
  legalDisclaimer?: string;
  showBackToTop?: boolean;
}>;

export type FooterSimpleProps = WithLayout<{
  theme: 'dark' | 'light';
  logoText?: string;
  brandName?: string;
  brandSubtitle?: string;
  logoUrl?: string;
  description?: string;
  socialLinks?: SocialLinkItem[];
  contactTitle?: string;
  address?: string;
  phone?: string;
  email?: string;
  linkColumns?: FooterColumn[];
  copyrightNotice?: string;
  bottomLinks?: FooterLinkItem[];
}>;

export type Footer2Props = WithLayout<{
  theme: 'dark' | 'light';
  logoText?: string;
  logoUrl?: string;
  brandLogo?: string;
  brandSubtitle?: string;
  description?: string;
  showNewsletter?: boolean;
  newsletterHeading?: string;
  newsletterDescription?: string;
  newsletterPlaceholder?: string;
  newsletterButtonText?: string;
  submitMode?: FormSubmitMode;
  actionType?: FormActionType;
  redirectUrl?: string;
  linkColumns?: FooterColumn[];
  contactTitle?: string;
  address?: string;
  phone?: string;
  email?: string;
  socialLinks?: SocialLinkItem[];
  copyrightNotice?: string;
  bottomLinks?: FooterLinkItem[];
  showBackToTop?: boolean;
}>;

export type CTAButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

export type CTA1Props = SectionBlockProps;

export type CTA2Props = SectionBlockProps;

export type ScrollDirection = 'left' | 'right';

export type NavItem = {
  label: string;
  href?: string;
};

export type HeaderProps = WithLayout<{
  brandName: string;
  logoUrl?: string;
  navItems: NavItem[];
  ctaLabel: string;
  ctaHref?: string;
  showCta: boolean;
  sticky: boolean;
  theme: 'light' | 'dark';
}>;

export type HeroSlideItem = {
  id?: string;
  badge?: string;
  title: string;
  description?: string;
  subtitle?: string;
  ctaLabel?: string;
  buttonText?: string;
  buttonHref?: string;
  bgImage?: string;
  image?: string;
};

export type HeroSliderProps = WithLayout<{
  slides: HeroSlideItem[];
  autoScroll: boolean;
  autoScrollInterval: number;
  scrollDirection: ScrollDirection;
  showArrows: boolean;
  showDots: boolean;
  align: TextAlign;
  theme: 'dark' | 'light';
  anchorId?: string;
  autoplayDurationMs?: number;
  styles?: {
    vars?: Record<string, string>;
    classes?: Record<string, string>;
  };
}>;

export type FloatingContactPlatform = 'whatsapp' | 'messenger' | 'viber';

export type FloatingContactItem = {
  /** Stable key for React lists; generated when missing. */
  id?: string;
  platform: FloatingContactPlatform;
  /** Used for WhatsApp / Viber deep links when `href` is empty. */
  phone?: string;
  /** Messenger page URL, or an optional deep-link override for any platform. */
  href?: string;
  label?: string;
  /**
   * Per-button hide: the item stays editable in the editor but is dropped from
   * preview and the published page (same semantics as section `hiddenOnSite`).
   */
  hiddenOnSite?: boolean;
};

/**
 * Fixed quick-contact FAB stack (WhatsApp, Messenger, Viber). Placement is
 * hoisted onto the block root; whole-stack visibility uses the canvas Eye
 * toggle like Section.
 */
export type FloatingContactProps = WithLayout<{
  items: FloatingContactItem[];
  position?: SectionPosition;
  insetTop?: number;
  insetRight?: number;
  insetBottom?: number;
  insetLeft?: number;
  zIndex?: number;
  widthMode?: SectionWidthMode;
  hiddenOnSite?: boolean;
  anchorId?: string;
}>;

export type TeamSectionProps = SectionBlockProps;

/**
 * One card of the Team carousel. The name, role and bio are nested Text blocks
 * so all card copy is edited inline; the photo is a media field on the card.
 */
export type TeamMemberProps = {
  imageUrl: string;
  alt: string;
  name: Slot;
  role: Slot;
  bio: Slot;
};

/**
 * Carousel shell of the Team preset. It owns the scroll track, the arrow
 * buttons and the dots; cards are `TeamMember` blocks.
 */
export type TeamRosterProps = {
  items: Slot;
};

export type ClientPartnerItem = {
  name: string;
  imageUrl?: string;
};

export type ClientPartnerProps = WithLayout<{
  title: string;
  items: ClientPartnerItem[];
  columns: 3 | 4;
  theme: 'light' | 'dark';
}>;

export type MediaType = 'video' | 'image' | 'pdf';

export type VideoAspectRatio = 'auto' | '16/9' | '4/3' | '21/9' | '1/1';

export type VideoAutoplay = 'off' | 'on' | 'in-view';

export type VideoBlockProps = WithLayout<
  {
    videoUrl: string;
    posterUrl?: string;
    autoplay: VideoAutoplay;
    loop: boolean;
    muted: boolean;
    showControls: boolean;
    aspectRatio: VideoAspectRatio;
  } & SurfaceProps
>;

export type ImageAspectRatio = 'auto' | '16/9' | '4/3' | '1/1' | '3/4';
export type ImageObjectFit = 'cover' | 'contain';

export type ImageMediaItem = {
  imageUrl: string;
  alt: string;
  caption?: string;
  category?: string;
};

export type ImageBlockProps = WithLayout<{
  eyebrow?: string;
  title: string;
  description?: string;
  items: ImageMediaItem[];
  columns: 1 | 2 | 3;
  aspectRatio: ImageAspectRatio;
  objectFit: ImageObjectFit;
  rounded?: boolean;
  showCaptions: boolean;
  enableLightbox: boolean;
  theme: 'light' | 'dark';
}>;

/*
export type PdfDisplayMode = 'viewer' | 'card';
export type PdfPreviewHeight = 'sm' | 'md' | 'lg';

export type PdfBlockProps = WithLayout<{
  eyebrow?: string;
  title: string;
  description?: string;
  pdfUrl: string;
  fileName: string;
  fileSize?: string;
  pageCount?: string;
  displayMode: PdfDisplayMode;
  previewHeight: PdfPreviewHeight;
  showDownloadButton: boolean;
  downloadButtonLabel: string;
  theme: 'light' | 'dark';
}>;
*/

export type FeatureIconName =
  | 'sparkles'
  | 'shield'
  | 'zap'
  | 'layers'
  | 'globe'
  | 'lock'
  | 'users'
  | 'bar-chart'
  | 'check-circle';

export type Feature1Props = SectionBlockProps;

/**
 * Card grid used by the Features Grid preset. It is a container block: every
 * card is a `FeatureCard` whose title and description are inline Text blocks.
 */
export type FeatureCardsProps = {
  items: Slot;
};

/**
 * One card of the Features Grid. The icon is card data; the title and
 * description are nested Text blocks so authors can edit them inline.
 */
export type FeatureCardProps = {
  icon?: FeatureIconName;
  items: Slot;
};

export type Feature2Props = SectionBlockProps;

/**
 * One row of the Features Split list. The icon is row data; the title and
 * description are nested Text blocks so authors can edit them inline.
 */
export type FeatureHighlightProps = {
  icon?: FeatureIconName;
  items: Slot;
};

/**
 * Row list used by the Features Split and CTA Split presets. It is a container
 * block: every row is a `FeatureHighlight` whose copy is inline Text blocks.
 *
 * `variant` is list-level because rows are inserted as blocks: a new row picks
 * up the list's row style instead of needing its own prop patched in.
 */
export type FeatureHighlightListProps = {
  items: Slot;
  /** `framed` is the split row; `inline` is the CTA checklist row. */
  variant?: 'framed' | 'inline';
};

/** Horizontal scroll track whose cards are any blocks (testimonials, cases). */
export type CarouselBlockProps = WithLayout<{
  items: Slot;
  perView: 1 | 2 | 3 | 4;
  gap: number;
  /** 0 disables autoplay. */
  autoplayMs: number;
  showArrows: boolean;
  showDots: boolean;
  /** Arrow and dot colour; blank keeps the neutral controls. */
  controlsColor?: string;
}>;

export const TAB_SLOT_KEYS = [
  'tab1',
  'tab2',
  'tab3',
  'tab4',
  'tab5',
  'tab6',
  'tab7',
  'tab8',
] as const;

export type TabSlotKey = (typeof TAB_SLOT_KEYS)[number];

export type TabItem = {
  label: string;
  description?: string;
};

/** One slot per tab, so every panel holds real blocks. */
export type TabsBlockProps = WithLayout<
  {
    tabs: TabItem[];
    orientation: 'horizontal' | 'vertical';
    /** Small heading above the tab list. */
    listHeading?: string;
    /** Heading of the box showing the active tab's description. */
    descriptionHeading?: string;
    /** Font of the tab labels. */
    fontFamily?: string;
    activeColor?: string;
    textColor?: string;
    lineColor?: string;
  } & { [Key in TabSlotKey]?: Slot }
>;

export type MarqueeItem = {
  /** Optional leading index shown ahead of the text, e.g. `01`. */
  number?: string;
  text: string;
};

export type MarqueeBlockProps = WithLayout<
  {
    items: MarqueeItem[];
    separator: string;
    /** Seconds for one full loop. */
    durationSeconds: number;
    textTransform?: 'none' | 'uppercase';
  } & TypographyProps
>;

export type ProgressBarBlockProps = WithLayout<
  {
    label: string;
    percent: number;
    showValue: boolean;
    heightPx: number;
    barColor?: string;
    trackColor?: string;
  } & TypographyProps
>;

export type OrbitItem = {
  number?: string;
  label: string;
  href?: string;
};

/** Practice hub: a centre link with rotating items placed on a ring. */
export type OrbitBlockProps = WithLayout<{
  centerEyebrow: string;
  centerLabel: string;
  centerHref: string;
  items: OrbitItem[];
  /** Items shown on the ring at once. */
  visibleCount: number;
  /** 0 keeps the ring still. */
  rotateIntervalMs: number;
  /** Font of the centre label and card titles. */
  fontFamily?: string;
  accentColor?: string;
  textColor?: string;
  surfaceColor?: string;
  lineColor?: string;
}>;

export type EditorComponentProps = {
  Header: SectionBlockProps;
  Hero: SectionBlockProps;
  /** Design path is a Section preset; template-shaped props still render via TemplateNodeView. */
  HeroSlider: SectionBlockProps;
  TeamSection: TeamSectionProps;
  TeamRoster: TeamRosterProps;
  TeamMember: TeamMemberProps;
  ClientPartnerSection: ClientPartnerProps;
  VideoUpload: VideoBlockProps;
  ImageUpload: ImageBlockProps;
  // PdfUpload: PdfBlockProps;
  // FeatureGrid: FeatureGridProps;
  // CTA: CTAProps;
  // FAQ: FAQProps;
  // Steps: StepsProps;
  // FeatureSplit: FeatureSplitProps;
  // Bento: BentoProps;
  Logos: SectionBlockProps;
  Grid: GridProps;
  Columns: ColumnsProps;
  ColumnBlock: ColumnBlockProps;
  ColumnGroupBlock: ColumnGroupBlockProps;
  GridBlock: GridBlockProps;
  NavLinksBlock: NavLinksBlockProps;
  LogoBlock: LogoBlockProps;
  SectionBlock: SectionBlockProps;
  /** Section preset assembled into a navbar. Same props and styling as Section. */
  Navbar: SectionBlockProps;
  DividerBlock: DividerBlockProps;
  LinkBlock: LinkBlockProps;
  ImageBoxBlock: ImageBoxBlockProps;
  IconBlock: IconBlockProps;
  FormBlock: FormBlockProps;
  FormInputBlock: FormInputBlockProps;
  FormTextareaBlock: FormTextareaBlockProps;
  FormSelectBlock: FormSelectBlockProps;
  FormButtonBlock: FormButtonBlockProps;
  FormLabelBlock: FormLabelBlockProps;
  FormCheckboxBlock: FormCheckboxBlockProps;
  FormRadioBlock: FormRadioBlockProps;
  NavbarBlock: NavbarBlockProps;
  AccordionBlock: AccordionBlockProps;
  AccordionGroupBlock: AccordionGroupBlockProps;
  Flex: FlexProps;
  Space: SpaceProps;
  Heading: HeadingProps;
  Text: TextProps;
  RichText: RichTextProps;
  Button: ButtonProps;
  Map: MapProps;
  FooterSimple: SectionBlockProps;
  Footer2: SectionBlockProps;
  CTA1: CTA1Props;
  CTA2: CTA2Props;
  FAQ1: FAQ1Props;
  FAQ2: FAQ2Props;
  Stats1: SectionBlockProps;
  Stats2: SectionBlockProps;
  Feature1: Feature1Props;
  FeatureCard: FeatureCardProps;
  FeatureCards: FeatureCardsProps;
  Feature2: Feature2Props;
  FeatureHighlight: FeatureHighlightProps;
  FeatureHighlightList: FeatureHighlightListProps;
  Contact1: SectionBlockProps;
  FloatingContact: FloatingContactProps;
  CarouselBlock: CarouselBlockProps;
  TabsBlock: TabsBlockProps;
  MarqueeBlock: MarqueeBlockProps;
  ProgressBarBlock: ProgressBarBlockProps;
  OrbitBlock: OrbitBlockProps;
};

export type TemplateNodeProps = {
  id?: string;
  className?: string;
  content?: Slot | unknown[];
  as?: string;
  anchorId?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaHidden?: boolean;
  style?: Record<string, string | number>;
  styles?: {
    vars?: Record<string, string>;
    classes?: Record<string, string>;
  };
};

export type TemplateNavigationLink = {
  id?: string;
  label: string;
  href: string;
};

export type TemplatePracticeArea = {
  id?: string;
  number?: string;
  label: string;
  href?: string;
};

export type TemplatePracticeDetail = {
  id?: string;
  anchorId?: string;
  number?: string;
  title: string;
  subtitle?: string;
  description?: string;
  secondaryDescription?: string;
  detailHeading?: string;
  metaLabel?: string;
  metaText?: string;
  sideMetaLabel?: string;
  sideMetaValue?: string;
  actionLabel?: string;
  actionHref?: string;
  bullets?: (string | { id?: string; text?: string; label?: string })[];
};

export type TemplateFAQCategory = {
  id: string;
  label: string;
  description?: string;
};

export type TemplateFAQItem = {
  id?: string;
  categoryId: string;
  title: string;
  body: string;
  metaLabel?: string;
  metaValue?: string;
};

export type TemplateTeamSocialLink = {
  platform: SocialPlatform;
  href: string;
};

export type TemplateTeamMember = {
  id?: string;
  name: string;
  role?: string;
  specialty?: string;
  subtitleTag?: string;
  image?: string;
  socials?: TemplateTeamSocialLink[];
};

export type TemplateSkillItem = {
  name: string;
  percent: number;
};

export type TemplateCaseStudyItem = {
  id?: string;
  title: string;
  image?: string;
  href?: string;
};

export type TemplateTestimonialItem = {
  id?: string;
  quote: string;
  author: string;
  role?: string;
};

export type TemplateArticleItem = {
  id?: string;
  title: string;
  date?: string;
  author?: string;
  image?: string;
  href?: string;
};

export type TemplateComponentProps = {
  NavHeader: TemplateNodeProps & {
    brandTitle?: string;
    brandSubtitle?: string;
    brandSecondarySubtitle?: string;
    brandLogo?: string;
    brandHref?: string;
    brandAriaLabel?: string;
    links?: TemplateNavigationLink[];
    trackedSectionIds?: string[];
    ctaLabel?: string;
    ctaHref?: string;
    mobileCtaLabel?: string;
    mobileFooterLine1?: string;
    mobileFooterLine2?: string;
  };
  Container: TemplateNodeProps;
  TextNode: TemplateNodeProps & { tag?: string; text?: string };
  LinkNode: TemplateNodeProps & {
    href?: string;
    text?: string;
    arrow?: string;
    arrowClassName?: string;
    external?: boolean;
    target?: string;
  };
  ImageNode: TemplateNodeProps & {
    src?: string;
    alt?: string;
    width?: number;
    height?: number;
    fill?: boolean;
    priority?: boolean;
    sizes?: string;
    imageClassName?: string;
    wrapperClassName?: string;
    overlayClassName?: string;
    overlayStyle?: Record<string, string | number>;
  };
  OrbitalShowcase: TemplateNodeProps & {
    centerTopLabel?: string;
    centerMainLabel?: string;
    centerHref?: string;
    mobileViewAllLabel?: string;
    initialStartIndex?: number;
    rotateIntervalMs?: number;
    items?: TemplatePracticeArea[];
    slots?: { positionClass?: string; floatDelay?: string; floatDuration?: string }[];
  };
  AccordionList: TemplateNodeProps & {
    defaultExpandedId?: string;
    expandLabel?: string;
    collapseLabel?: string;
    inlineSidePrefix?: string;
    items?: TemplatePracticeDetail[];
  };
  TabbedAccordion: TemplateNodeProps & {
    filterHeading?: string;
    scopeHeading?: string;
    categories?: TemplateFAQCategory[];
    items?: TemplateFAQItem[];
    noticeStrongText?: string;
    noticeBodyText?: string;
  };
  VideoFeatureCard: TemplateNodeProps & {
    posterSrc?: string;
    posterAlt?: string;
    playIconSrc?: string;
    videoUrl?: string;
    videoTitle?: string;
    wrapperClassName?: string;
  };
  ReviewVideoBanner: TemplateNodeProps & {
    backgroundImage?: string;
    floatingBoxImage?: string;
    playIconImage?: string;
    videoUrl?: string;
    heading?: string;
    description?: string;
  };
  ConsultationForm: TemplateNodeProps & {
    theme?: 'dark' | 'light';
    backgroundImage?: string;
    heading?: string;
    description?: string;
    namePlaceholder?: string;
    phonePlaceholder?: string;
    practiceOptions?: string[];
    emailPlaceholder?: string;
    messagePlaceholder?: string;
    submitLabel?: string;
    successHeading?: string;
    successMessage?: string;
    resetLabel?: string;
    submitMode?: FormSubmitMode;
    actionType?: FormActionType;
    redirectUrl?: string;
  };
  TeamGrid: TemplateNodeProps & {
    members?: TemplateTeamMember[];
  };
  SkillBars: TemplateNodeProps & {
    heading?: string;
    description?: string;
    skills?: TemplateSkillItem[];
  };
  CaseStudiesCarousel: TemplateNodeProps & {
    eyebrow?: string;
    heading?: string;
    items?: TemplateCaseStudyItem[];
  };
  TestimonialCarousel: TemplateNodeProps & {
    eyebrow?: string;
    heading?: string;
    backgroundImage?: string;
    autoplayIntervalMs?: number;
    testimonials?: TemplateTestimonialItem[];
  };
  MapEmbed: TemplateNodeProps & {
    title?: string;
    src?: string;
  };
  NewsletterForm: TemplateNodeProps & {
    placeholder?: string;
    buttonLabel?: string;
    successMessage?: string;
    submitMode?: FormSubmitMode;
    actionType?: FormActionType;
    redirectUrl?: string;
  };
  ArticleList: TemplateNodeProps & {
    articles?: TemplateArticleItem[];
  };
};

export type CmsEditorComponentProps = EditorComponentProps & TemplateComponentProps;

/**
 * Page-level content width. Applied to the shared `.cms-page-container` that
 * every content block uses, so sections can still paint full-bleed backgrounds
 * while their contents stay inside a comfortable reading column. The column is
 * always centred.
 */
export type PageContentWidth = 'narrow' | 'standard' | 'wide' | 'full';

export type CmsEditorRootProps = {
  title?: string;
  description?: string;
  themeVars?: Record<string, string>;
  contentWidth?: PageContentWidth;
};

export type PuckConfig = Omit<Config<CmsEditorComponentProps, CmsEditorRootProps>, 'components'> & {
  components: Partial<Config<CmsEditorComponentProps, CmsEditorRootProps>['components']>;
};
export type PuckPageData = Data<CmsEditorComponentProps, CmsEditorRootProps>;

// --- Website API Types ---

export type WebsiteStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Website {
  id: string;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  name?: string | null;
  content: unknown;
  status: string;
  version: number;
  updated_at: string;
  firm: string;
  created_by: string;
  template: string | null;
}

export interface CreateWebsiteRequest {
  name?: string;
  content?: PuckPageData;
  status?: string;
  version?: number;
  template?: string | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
}

export interface UpdateWebsiteRequest {
  name?: string;
  content?: PuckPageData;
  status?: string;
  version?: number;
  template?: string | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
}

export interface PublishWebsiteRequest {
  name?: string;
  status?: WebsiteStatus;
  content?: PuckPageData | Record<string, unknown>;
  version?: number;
  template?: string | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
}

export type WebsiteListResponse = Website[] | { data: Website[] };
export type WebsiteDetailResponse = Website | { data: Website };
export type WebsiteCreateResponse = Website | { data: Website; message?: string };
export type WebsiteUpdateResponse = Website | { data: Website; message?: string };
export type WebsitePublishResponse = Website | { data: Website; message?: string };
