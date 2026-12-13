import type { FloatingContactProps, LayoutFieldProps } from '@/features/editor/types';
import { CONTENT_STACK } from '@/features/editor/utils/stacking';

const FIT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  // Corner offset comes from insetRight/insetBottom — avoid align margins that
  // can pull a fixed box back to its in-flow (page-bottom) static position.
  align: 'left',
  fitContent: true,
};

/** Shared chambers phone used across template A/B contact copy. */
export const FLOATING_CONTACT_DEFAULT_PHONE = '+97714258910';

/**
 * Fixed bottom-right WhatsApp / Messenger / Viber stack. Placement is fixed on
 * the block root; each button keeps its own phone/URL and per-item visibility.
 */
export const FLOATING_CONTACT_PRESET: FloatingContactProps = {
  items: [
    {
      id: 'floating-whatsapp',
      platform: 'whatsapp',
      phone: FLOATING_CONTACT_DEFAULT_PHONE,
      href: '',
      label: 'WhatsApp',
      hiddenOnSite: false,
    },
    {
      id: 'floating-messenger',
      platform: 'messenger',
      phone: '',
      href: 'https://m.me/cmslaw',
      label: 'Messenger',
      hiddenOnSite: false,
    },
    {
      id: 'floating-viber',
      platform: 'viber',
      phone: FLOATING_CONTACT_DEFAULT_PHONE,
      href: '',
      label: 'Viber',
      hiddenOnSite: false,
    },
  ],
  position: 'fixed',
  insetTop: undefined,
  insetRight: 24,
  insetBottom: 24,
  insetLeft: undefined,
  zIndex: CONTENT_STACK.floatingContact,
  widthMode: 'fit',
  anchorId: '',
  layout: FIT_LAYOUT,
};
