import { useId, useState, type SyntheticEvent } from 'react';
import { type PuckContext } from '@puckeditor/core';
import { type FormActionType, type FormSubmitMode } from '@/features/editor/types';
import {
  validateContactSubmission,
  type ContactSanitizedSubmission,
  type ContactSubmissionErrors,
  type ContactSubmissionField,
  type ContactThemeClasses,
} from '@/features/editor/utils/contact-utils';
import {
  executeFormButtonAction,
  type FormActionFeedbackStatus,
} from '@/features/editor/utils/form-submission';

export interface ContactFormProps {
  nameLabel: string;
  emailLabel: string;
  subjectLabel?: string;
  messageLabel: string;
  submitLabel: string;
  successMessage: string;
  errorMessage: string;
  themeClasses: ContactThemeClasses;
  className?: string;
  submitMode?: FormSubmitMode;
  actionType?: FormActionType;
  redirectUrl?: string;
  websiteId?: string;
  puck?: Partial<PuckContext>;
  isPreview?: boolean;
}

/**
 * Shared accessible contact form with controlled fields, validation via
 * validateContactSubmission, and live submission status feedback.
 */
export function ContactForm({
  nameLabel,
  emailLabel,
  subjectLabel,
  messageLabel,
  submitLabel,
  successMessage,
  errorMessage,
  themeClasses,
  className,
  submitMode = 'action',
  actionType = 'contact',
  redirectUrl,
  websiteId,
  puck,
  isPreview,
}: ContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [subjectError, setSubjectError] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ContactSubmissionErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: FormActionFeedbackStatus; message: string } | null>(
    null
  );

  const nameInputId = useId();
  const nameErrorId = useId();
  const emailInputId = useId();
  const emailErrorId = useId();
  const subjectInputId = useId();
  const subjectErrorId = useId();
  const messageInputId = useId();
  const messageErrorId = useId();
  const statusId = useId();

  const handleFieldChange = (
    field: ContactSubmissionField,
    value: string,
    setter: (nextValue: string) => void
  ) => {
    setter(value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (status) {
      setStatus(null);
    }
  };

  const submitContact = async (sanitized: ContactSanitizedSubmission, trimmedSubject: string) => {
    try {
      const formattedMessage = trimmedSubject
        ? `Subject: ${trimmedSubject}\n\n${sanitized.message}`
        : sanitized.message;
      const result = await executeFormButtonAction({
        submitMode,
        actionType,
        redirectUrl,
        websiteId,
        puck,
        isPreview,
        defaultActionType: 'contact',
        payload: {
          ...sanitized,
          message: formattedMessage,
        },
      });

      if (result.status === 'success') {
        setStatus({
          type: 'success',
          message: result.didRedirect ? result.message : successMessage,
        });
        if (result.shouldResetForm) {
          setName('');
          setEmail('');
          setSubject('');
          setMessage('');
        }
      } else if (result.status === 'preview') {
        setStatus({ type: 'preview', message: result.message });
      } else {
        setStatus({ type: 'error', message: result.message || errorMessage });
      }
    } catch {
      setStatus({ type: 'error', message: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedSubject = subject.trim();
    const isSubjectRequired = Boolean(subjectLabel && subjectLabel.includes('*'));
    const nextSubjectError =
      isSubjectRequired && !trimmedSubject ? 'Please enter a subject.' : undefined;

    const validation = validateContactSubmission({ name, email, message });
    if (!validation.valid || nextSubjectError) {
      setFieldErrors(validation.errors);
      setSubjectError(nextSubjectError);
      setStatus({ type: 'error', message: errorMessage });
      return;
    }

    setFieldErrors({});
    setSubjectError(undefined);
    setStatus(null);
    setIsSubmitting(true);
    void submitContact(validation.sanitized, trimmedSubject);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={className ? `space-y-5 ${className}` : 'space-y-5'}
    >
      <div>
        <label
          htmlFor={nameInputId}
          className={`mb-2 block text-sm font-medium ${themeClasses.label}`}
        >
          {nameLabel}
        </label>
        <input
          id={nameInputId}
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => {
            handleFieldChange('name', e.target.value, setName);
          }}
          placeholder="Your name"
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? nameErrorId : undefined}
          className={`w-full border px-3.5 py-2.5 text-sm transition-colors ${themeClasses.input}`}
        />
        {fieldErrors.name && (
          <p id={nameErrorId} className={`mt-1.5 text-xs ${themeClasses.errorText}`}>
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={emailInputId}
          className={`mb-2 block text-sm font-medium ${themeClasses.label}`}
        >
          {emailLabel}
        </label>
        <input
          id={emailInputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            handleFieldChange('email', e.target.value, setEmail);
          }}
          placeholder="you@example.com"
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? emailErrorId : undefined}
          className={`w-full border px-3.5 py-2.5 text-sm transition-colors ${themeClasses.input}`}
        />
        {fieldErrors.email && (
          <p id={emailErrorId} className={`mt-1.5 text-xs ${themeClasses.errorText}`}>
            {fieldErrors.email}
          </p>
        )}
      </div>

      {subjectLabel && (
        <div>
          <label
            htmlFor={subjectInputId}
            className={`mb-2 block text-sm font-medium ${themeClasses.label}`}
          >
            {subjectLabel}
          </label>
          <input
            id={subjectInputId}
            name="subject"
            type="text"
            required={subjectLabel.includes('*')}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (subjectError) {
                setSubjectError(undefined);
              }
              if (status) {
                setStatus(null);
              }
            }}
            placeholder="Subject"
            aria-invalid={subjectError ? true : undefined}
            aria-describedby={subjectError ? subjectErrorId : undefined}
            className={`w-full border px-3.5 py-2.5 text-sm transition-colors ${themeClasses.input}`}
          />
          {subjectError && (
            <p id={subjectErrorId} className={`mt-1.5 text-xs ${themeClasses.errorText}`}>
              {subjectError}
            </p>
          )}
        </div>
      )}

      <div>
        <label
          htmlFor={messageInputId}
          className={`mb-2 block text-sm font-medium ${themeClasses.label}`}
        >
          {messageLabel}
        </label>
        <textarea
          id={messageInputId}
          name="message"
          rows={4}
          required
          value={message}
          onChange={(e) => {
            handleFieldChange('message', e.target.value, setMessage);
          }}
          placeholder="Write your message..."
          aria-invalid={fieldErrors.message ? true : undefined}
          aria-describedby={fieldErrors.message ? messageErrorId : undefined}
          className={`w-full border px-3.5 py-2.5 text-sm transition-colors ${themeClasses.input}`}
        />
        {fieldErrors.message && (
          <p id={messageErrorId} className={`mt-1.5 text-xs ${themeClasses.errorText}`}>
            {fieldErrors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className={`inline-flex w-full cursor-pointer items-center justify-center px-5 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 ${themeClasses.submitButton}`}
      >
        {isSubmitting ? 'Sending...' : submitLabel}
      </button>

      {status && (
        <div
          id={statusId}
          role={status.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`border px-4 py-3 text-sm ${
            status.type === 'error'
              ? themeClasses.statusError
              : status.type === 'preview'
                ? `border-dashed ${themeClasses.statusSuccess}`
                : themeClasses.statusSuccess
          }`}
        >
          {status.message}
        </div>
      )}
    </form>
  );
}
