import type { Slot } from '@puckeditor/core';
import { DEFAULT_LAYOUT } from '@/features/editor/config/field-options';
import { FORM_FIELD_STYLE_DEFAULTS } from '@/features/editor/utils/form-style-utils';

const fieldLayout = { ...DEFAULT_LAYOUT };

/**
 * A dropped Form block starts as a usable contact form: name, email, topic,
 * message and a Submit button. Email is included because the contact endpoint
 * rejects submissions without one.
 */
export const FORM_DEFAULT_ITEMS: Slot = [
  {
    type: 'FormInputBlock',
    props: {
      label: 'Name',
      name: 'name',
      placeholder: 'Your name',
      type: 'text',
      required: true,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: { ...fieldLayout },
    },
  },
  {
    type: 'FormInputBlock',
    props: {
      label: 'Email',
      name: 'email',
      placeholder: 'you@example.com',
      type: 'email',
      required: true,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: { ...fieldLayout },
    },
  },
  {
    type: 'FormSelectBlock',
    props: {
      label: 'Topic',
      name: 'topic',
      placeholder: 'Choose a topic',
      options: [
        { label: 'General enquiry', value: 'general-enquiry' },
        { label: 'Support', value: 'support' },
      ],
      required: false,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: { ...fieldLayout },
    },
  },
  {
    type: 'FormTextareaBlock',
    props: {
      label: 'Message',
      name: 'message',
      placeholder: 'How can we help?',
      rows: 4,
      required: true,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: { ...fieldLayout },
    },
  },
  {
    type: 'FormButtonBlock',
    props: {
      label: 'Submit',
      icon: '',
      iconPosition: 'end',
      variant: 'solid',
      color: 'primary',
      size: 'md',
      borderRadius: 'md',
      align: 'left',
      submitMode: 'action',
      actionType: 'contact',
      redirectUrl: '',
      successMessage: '',
      errorMessage: '',
      layout: { ...DEFAULT_LAYOUT, fitContent: true, align: 'left' },
    },
  },
];
