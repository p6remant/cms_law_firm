import { ListChecks } from 'lucide-react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { cn } from '@/lib/utils';

const usePuckSelector = createUsePuck();

/**
 * Editor-only shortcut for the Select block: opens the right inspector on the
 * Content tab where the options repeater lives.
 */
export function FormSelectOptionsButton({ componentId }: { componentId: string }) {
  const getPuck = useGetPuck();
  const isContentPanelActive = usePuckSelector(
    (state) => state.appState.ui.rightSideBarVisible && state.appState.ui.fieldTab === 'Content'
  );

  const openOptions = () => {
    const live = getPuck();
    const selector = live.getSelectorForId(componentId);
    if (!selector) return;

    live.dispatch({
      type: 'setUi',
      ui: {
        itemSelector: selector,
        rightSideBarVisible: true,
        fieldTab: 'Content',
      },
      recordHistory: false,
    });
  };

  return (
    <button
      type="button"
      onClick={openOptions}
      aria-label="Edit select options"
      title="Edit select options"
      className={cn(
        FLOATING_TOOLBAR_BUTTON_CLASS,
        isContentPanelActive && FLOATING_TOOLBAR_ACTIVE_CLASS
      )}
    >
      <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />
      Options
    </button>
  );
}
