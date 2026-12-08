import { createContext, useContext, type RefObject } from 'react';

export type FormSubmitHandler = () => void;

export type FormBlockContextValue = {
  formRef: RefObject<HTMLFormElement | null>;
  /**
   * Registers the Submit button's action with the surrounding form. The form
   * calls the first registered handler for implicit submissions (Enter key),
   * while each button still runs its own action when clicked directly.
   */
  registerSubmitHandler: (handler: FormSubmitHandler) => () => void;
};

/**
 * Lets the Submit button find the surrounding Form block without prop drilling.
 * The Form block provides the form ref and submit registration; the Submit
 * button reads the live form to validate and collect its values.
 */
export const FormBlockContext = createContext<FormBlockContextValue | null>(null);

export function useFormBlockContext(): FormBlockContextValue | null {
  return useContext(FormBlockContext);
}
