import { Component, type ErrorInfo, type ReactNode } from 'react';

interface BlockErrorBoundaryProps {
  blockType: string;
  children: ReactNode;
}

interface BlockErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolates rendering failures to an individual content block so a malformed
 * block payload never crashes the entire rendered page.
 */
export class BlockErrorBoundary extends Component<
  BlockErrorBoundaryProps,
  BlockErrorBoundaryState
> {
  override state: BlockErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): BlockErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[BlockErrorBoundary] Failed to render "${this.props.blockType}" block:`, {
      error,
      componentStack: info.componentStack,
    });
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
