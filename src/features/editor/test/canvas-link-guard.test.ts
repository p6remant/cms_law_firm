import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  attachCanvasLinkNavigationGuard,
  findCanvasAnchorTarget,
  isEditableKeyboardTarget,
  isNewTabNavigationGesture,
  type CanvasLinkNavigationAttempt,
} from '../utils/canvas-link-guard.ts';

interface CrossRealmElementOptions {
  attributes?: Record<string, string>;
  parentElement?: CrossRealmElement | null;
  isContentEditable?: boolean;
}

interface ListenerRecord {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
  rawOptions: boolean | AddEventListenerOptions | undefined;
}

interface SimulatedEventInit {
  target: EventTarget | null;
  bubbles?: boolean;
  cancelable?: boolean;
  button?: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  key?: string;
}

function normalizeCaptureOption(
  options?: boolean | AddEventListenerOptions | EventListenerOptions
): boolean {
  if (typeof options === 'boolean') {
    return options;
  }
  return Boolean(options?.capture);
}

class SimulatedEvent {
  readonly type: string;
  readonly target: EventTarget | null;
  currentTarget: EventTarget | null = null;
  readonly bubbles: boolean;
  readonly cancelable: boolean;
  readonly button: number;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  readonly key: string;
  defaultPrevented = false;
  preventDefaultCalls = 0;
  stopPropagationCalls = 0;
  stopImmediatePropagationCalls = 0;
  propagationStopped = false;
  immediatePropagationStopped = false;

  constructor(type: string, init: SimulatedEventInit) {
    this.type = type;
    this.target = init.target;
    this.bubbles = init.bubbles ?? true;
    this.cancelable = init.cancelable ?? true;
    this.button = init.button ?? 0;
    this.ctrlKey = init.ctrlKey ?? false;
    this.metaKey = init.metaKey ?? false;
    this.shiftKey = init.shiftKey ?? false;
    this.key = init.key ?? '';
  }

  preventDefault(): void {
    this.preventDefaultCalls += 1;
    if (this.cancelable) {
      this.defaultPrevented = true;
    }
  }

  stopPropagation(): void {
    this.stopPropagationCalls += 1;
    this.propagationStopped = true;
  }

  stopImmediatePropagation(): void {
    this.stopImmediatePropagationCalls += 1;
    this.propagationStopped = true;
    this.immediatePropagationStopped = true;
  }
}

class CrossRealmEventTarget implements EventTarget {
  private readonly listeners: ListenerRecord[] = [];
  readonly addedRegistrations: ListenerRecord[] = [];
  readonly removedRegistrations: ListenerRecord[] = [];

  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions
  ): void {
    if (!listener) {
      return;
    }
    const record: ListenerRecord = {
      type,
      listener,
      capture: normalizeCaptureOption(options),
      rawOptions: options,
    };
    this.listeners.push(record);
    this.addedRegistrations.push(record);
  }

  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions
  ): void {
    if (!listener) {
      return;
    }
    const capture = normalizeCaptureOption(options);
    const removedRecord: ListenerRecord = {
      type,
      listener,
      capture,
      rawOptions: options,
    };
    this.removedRegistrations.push(removedRecord);

    const index = this.listeners.findIndex(
      (entry) => entry.type === type && entry.listener === listener && entry.capture === capture
    );
    if (index !== -1) {
      this.listeners.splice(index, 1);
    }
  }

  dispatchEvent(_event: Event): boolean {
    return true;
  }

  getListenersForPhase(type: string, capture: boolean): ListenerRecord[] {
    return this.listeners.filter((entry) => entry.type === type && entry.capture === capture);
  }
}

function invokeListenersForPhase(
  node: CrossRealmEventTarget,
  event: SimulatedEvent,
  capture: boolean
): boolean {
  if (event.propagationStopped) {
    return false;
  }

  const listeners = node.getListenersForPhase(event.type, capture);
  event.currentTarget = node;
  for (const record of listeners) {
    if (event.immediatePropagationStopped) {
      break;
    }
    const domEvent = event as unknown as Event;
    if (typeof record.listener === 'function') {
      record.listener(domEvent);
    } else {
      record.listener.handleEvent(domEvent);
    }
  }

  return !event.propagationStopped;
}

function matchesSingleSelector(element: CrossRealmElement, selector: string): boolean {
  const attrMatch = /^\[([^=\]]+)="([^"]*)"\]$/.exec(selector);
  if (attrMatch) {
    const attrName = attrMatch[1];
    const expectedValue = attrMatch[2];
    if (attrName === undefined || expectedValue === undefined) {
      return false;
    }
    return element.getAttribute(attrName) === expectedValue;
  }

  if (selector.startsWith('#')) {
    return element.getAttribute('id') === selector.slice(1);
  }

  return element.tagName.toLowerCase() === selector.toLowerCase();
}

function findClosestMatchingElement(
  start: CrossRealmElement,
  selectors: string[]
): CrossRealmElement | null {
  let current: CrossRealmElement | null = start;
  while (current) {
    for (const part of selectors) {
      if (matchesSingleSelector(current, part)) {
        return current;
      }
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Minimal cross-realm Element mock implementing EventTarget without inheriting
 * from globalThis.Element or globalThis.HTMLElement.
 */
class CrossRealmElement extends CrossRealmEventTarget {
  readonly tagName: string;
  parentElement: CrossRealmElement | null;
  isContentEditable?: boolean;
  private readonly attributes = new Map<string, string>();

  constructor(tagName: string, options: CrossRealmElementOptions = {}) {
    super();
    this.tagName = tagName.toLowerCase();
    this.parentElement = options.parentElement ?? null;
    if (options.isContentEditable !== undefined) {
      this.isContentEditable = options.isContentEditable;
    }
    if (options.attributes) {
      for (const [key, value] of Object.entries(options.attributes)) {
        this.attributes.set(key, value);
      }
    }
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  closest(selector: string): CrossRealmElement | null {
    const selectors = selector
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    return findClosestMatchingElement(this, selectors);
  }
}

/**
 * Minimal cross-realm Text node mock implementing EventTarget without a closest() method.
 */
class CrossRealmTextNode extends CrossRealmEventTarget {
  readonly data: string;
  parentElement: CrossRealmElement | null;

  constructor(data: string, parentElement: CrossRealmElement | null) {
    super();
    this.data = data;
    this.parentElement = parentElement;
  }
}

/**
 * Self-contained simulated iframe Document supporting capture -> target -> bubble event dispatch.
 */
class SimulatedCanvasDocument extends CrossRealmEventTarget {
  asDocument(): Document {
    return this as unknown as Document;
  }

  dispatch(type: string, init: SimulatedEventInit): SimulatedEvent {
    const event = new SimulatedEvent(type, init);
    const path = this.buildEventPath(init.target);
    const ancestors = path.slice(0, -1);
    const targetNode = path[path.length - 1];

    for (const ancestor of ancestors) {
      if (!invokeListenersForPhase(ancestor, event, true)) {
        break;
      }
    }

    if (targetNode && invokeListenersForPhase(targetNode, event, true)) {
      invokeListenersForPhase(targetNode, event, false);
    }

    if (event.bubbles) {
      for (const ancestor of [...ancestors].reverse()) {
        if (!invokeListenersForPhase(ancestor, event, false)) {
          break;
        }
      }
    }

    event.currentTarget = null;
    return event;
  }

  private buildEventPath(target: EventTarget | null): CrossRealmEventTarget[] {
    const nodeChain: CrossRealmEventTarget[] = [];
    let currentElement: CrossRealmElement | null = null;

    if (target instanceof CrossRealmTextNode) {
      nodeChain.push(target);
      currentElement = target.parentElement;
    } else if (target instanceof CrossRealmElement) {
      currentElement = target;
    }

    while (currentElement) {
      nodeChain.push(currentElement);
      currentElement = currentElement.parentElement;
    }

    nodeChain.push(this);
    return nodeChain.reverse();
  }
}

function createCrossRealmElement(
  tagName: string,
  options?: CrossRealmElementOptions
): CrossRealmElement {
  return new CrossRealmElement(tagName, options);
}

function createCrossRealmTextNode(
  data: string,
  parentElement: CrossRealmElement | null
): CrossRealmTextNode {
  return new CrossRealmTextNode(data, parentElement);
}

void describe('canvas-link-guard', () => {
  void describe('findCanvasAnchorTarget', () => {
    void it('resolves direct <a> elements with or without href across realms', () => {
      const anchorWithHref = createCrossRealmElement('a', {
        attributes: { href: '/practice-areas' },
      });
      const anchorWithoutHref = createCrossRealmElement('a');

      assert.strictEqual(
        Object.getPrototypeOf(CrossRealmElement.prototype),
        CrossRealmEventTarget.prototype
      );
      assert.strictEqual(Object.getPrototypeOf(CrossRealmEventTarget.prototype), Object.prototype);
      assert.strictEqual(findCanvasAnchorTarget(anchorWithHref), anchorWithHref);
      assert.strictEqual(findCanvasAnchorTarget(anchorWithoutHref), anchorWithoutHref);
    });

    void it('resolves nested child elements such as <span>, <svg>, and <path> inside <a>', () => {
      const anchor = createCrossRealmElement('a', {
        attributes: { href: '/contact' },
      });
      const span = createCrossRealmElement('span', { parentElement: anchor });
      const svg = createCrossRealmElement('svg', { parentElement: anchor });
      const path = createCrossRealmElement('path', { parentElement: svg });

      assert.strictEqual(findCanvasAnchorTarget(span), anchor);
      assert.strictEqual(findCanvasAnchorTarget(svg), anchor);
      assert.strictEqual(findCanvasAnchorTarget(path), anchor);
    });

    void it('resolves Text nodes directly inside <a> or inside nested descendants via parentElement', () => {
      const anchor = createCrossRealmElement('a', {
        attributes: { href: '/team' },
      });
      const directText = createCrossRealmTextNode('Meet our attorneys', anchor);
      const nestedSpan = createCrossRealmElement('span', { parentElement: anchor });
      const nestedText = createCrossRealmTextNode('Learn more', nestedSpan);

      assert.strictEqual(findCanvasAnchorTarget(directText), anchor);
      assert.strictEqual(findCanvasAnchorTarget(nestedText), anchor);
    });

    void it('returns null for non-anchor elements, nullish inputs, primitives, and partial objects', () => {
      const wrapperDiv = createCrossRealmElement('div');
      const button = createCrossRealmElement('button', { parentElement: wrapperDiv });
      const outsideSpan = createCrossRealmElement('span', { parentElement: wrapperDiv });
      const outsideText = createCrossRealmTextNode('Plain text', outsideSpan);

      assert.strictEqual(findCanvasAnchorTarget(button), null);
      assert.strictEqual(findCanvasAnchorTarget(wrapperDiv), null);
      assert.strictEqual(findCanvasAnchorTarget(outsideSpan), null);
      assert.strictEqual(findCanvasAnchorTarget(outsideText), null);
      assert.strictEqual(findCanvasAnchorTarget(null), null);
      assert.strictEqual(
        findCanvasAnchorTarget('https://example.com' as unknown as EventTarget),
        null
      );
      assert.strictEqual(findCanvasAnchorTarget(42 as unknown as EventTarget), null);
      assert.strictEqual(findCanvasAnchorTarget(true as unknown as EventTarget), null);
      assert.strictEqual(findCanvasAnchorTarget({} as unknown as EventTarget), null);
      assert.strictEqual(
        findCanvasAnchorTarget({ parentElement: {} } as unknown as EventTarget),
        null
      );
    });
  });

  void describe('isEditableKeyboardTarget', () => {
    void it('returns true for elements and Text nodes with isContentEditable true', () => {
      const editableAnchor = createCrossRealmElement('a', {
        attributes: { href: '/inline' },
        isContentEditable: true,
      });
      const editableParagraph = createCrossRealmElement('p', {
        isContentEditable: true,
      });
      const editableText = createCrossRealmTextNode('Editable heading', editableParagraph);

      assert.strictEqual(isEditableKeyboardTarget(editableAnchor), true);
      assert.strictEqual(isEditableKeyboardTarget(editableParagraph), true);
      assert.strictEqual(isEditableKeyboardTarget(editableText), true);
    });

    void it('returns true for form controls even when isContentEditable is false', () => {
      const input = createCrossRealmElement('input', { isContentEditable: false });
      const textarea = createCrossRealmElement('textarea', { isContentEditable: false });
      const select = createCrossRealmElement('select', { isContentEditable: false });
      const optionInsideSelect = createCrossRealmElement('option', {
        parentElement: select,
        isContentEditable: false,
      });

      assert.strictEqual(isEditableKeyboardTarget(input), true);
      assert.strictEqual(isEditableKeyboardTarget(textarea), true);
      assert.strictEqual(isEditableKeyboardTarget(select), true);
      assert.strictEqual(isEditableKeyboardTarget(optionInsideSelect), true);
    });

    void it('falls back to contenteditable attribute and form-control selectors when isContentEditable is undefined', () => {
      const editableTrue = createCrossRealmElement('div', {
        attributes: { contenteditable: 'true' },
      });
      const nestedInEditableTrue = createCrossRealmElement('a', {
        attributes: { href: '/nested' },
        parentElement: editableTrue,
      });
      const plaintextOnly = createCrossRealmElement('span', {
        attributes: { contenteditable: 'plaintext-only' },
      });
      const emptyAttr = createCrossRealmElement('div', {
        attributes: { contenteditable: '' },
      });
      const fallbackInput = createCrossRealmElement('input');
      const fallbackTextarea = createCrossRealmElement('textarea');
      const fallbackSelect = createCrossRealmElement('select');
      const nonEditableFallback = createCrossRealmElement('a', {
        attributes: { href: '/read-only', contenteditable: 'false' },
      });

      assert.strictEqual(isEditableKeyboardTarget(editableTrue), true);
      assert.strictEqual(isEditableKeyboardTarget(nestedInEditableTrue), true);
      assert.strictEqual(isEditableKeyboardTarget(plaintextOnly), true);
      assert.strictEqual(isEditableKeyboardTarget(emptyAttr), true);
      assert.strictEqual(isEditableKeyboardTarget(fallbackInput), true);
      assert.strictEqual(isEditableKeyboardTarget(fallbackTextarea), true);
      assert.strictEqual(isEditableKeyboardTarget(fallbackSelect), true);
      assert.strictEqual(isEditableKeyboardTarget(nonEditableFallback), false);
    });

    void it('returns false for focused non-editable anchors, null, and invalid targets', () => {
      const anchor = createCrossRealmElement('a', {
        attributes: { href: '/about' },
        isContentEditable: false,
      });
      const nonEditableText = createCrossRealmTextNode('About Us', anchor);

      assert.strictEqual(isEditableKeyboardTarget(anchor), false);
      assert.strictEqual(isEditableKeyboardTarget(nonEditableText), false);
      assert.strictEqual(isEditableKeyboardTarget(null), false);
      assert.strictEqual(isEditableKeyboardTarget({} as unknown as EventTarget), false);
      assert.strictEqual(isEditableKeyboardTarget('text' as unknown as EventTarget), false);
    });
  });

  void describe('isNewTabNavigationGesture', () => {
    void it('returns true only for auxclick button 1 and modifier click gestures', () => {
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'auxclick',
          button: 1,
          ctrlKey: false,
          metaKey: false,
          shiftKey: false,
        }),
        true
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'click',
          button: 0,
          ctrlKey: true,
          metaKey: false,
          shiftKey: false,
        }),
        true
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'click',
          button: 0,
          ctrlKey: false,
          metaKey: true,
          shiftKey: false,
        }),
        true
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'click',
          button: 0,
          ctrlKey: false,
          metaKey: false,
          shiftKey: true,
        }),
        true
      );
    });

    void it('returns false for plain left-clicks, non-middle auxclicks, and non-mouse event types', () => {
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'click',
          button: 0,
          ctrlKey: false,
          metaKey: false,
          shiftKey: false,
        }),
        false
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'auxclick',
          button: 0,
          ctrlKey: false,
          metaKey: false,
          shiftKey: false,
        }),
        false
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'auxclick',
          button: 2,
          ctrlKey: true,
          metaKey: true,
          shiftKey: true,
        }),
        false
      );
      assert.strictEqual(
        isNewTabNavigationGesture({
          type: 'keydown',
          button: 0,
          ctrlKey: true,
          metaKey: false,
          shiftKey: false,
        }),
        false
      );
    });
  });

  void describe('attachCanvasLinkNavigationGuard', () => {
    void it('returns a callable no-op cleanup function for null and undefined documents', () => {
      const cleanupNull = attachCanvasLinkNavigationGuard(null);
      const cleanupUndefined = attachCanvasLinkNavigationGuard(undefined);

      assert.strictEqual(typeof cleanupNull, 'function');
      assert.strictEqual(typeof cleanupUndefined, 'function');
      assert.doesNotThrow(() => {
        cleanupNull();
        cleanupUndefined();
      });
    });

    void it('registers capture-phase listeners strictly for click, auxclick, and keydown', () => {
      const doc = new SimulatedCanvasDocument();
      const cleanup = attachCanvasLinkNavigationGuard(doc.asDocument());

      const registeredTypes = doc.addedRegistrations.map((entry) => entry.type);
      assert.deepStrictEqual(registeredTypes, ['click', 'auxclick', 'keydown']);
      for (const entry of doc.addedRegistrations) {
        assert.strictEqual(entry.capture, true);
        assert.deepStrictEqual(entry.rawOptions, { capture: true });
      }

      for (const excludedType of ['pointerdown', 'mousedown', 'mouseup', 'dblclick']) {
        assert.strictEqual(
          doc.addedRegistrations.some((entry) => entry.type === excludedType),
          false
        );
      }

      cleanup();
    });

    void it('prevents left-click navigation on nested text/elements while preserving DraggableComponent bubble selection and anchor attributes', () => {
      const doc = new SimulatedCanvasDocument();
      const frameRoot = createCrossRealmElement('div', {
        attributes: { id: 'frame-root' },
      });
      const draggable = createCrossRealmElement('div', {
        attributes: { 'data-puck-component': 'DraggableComponent' },
        parentElement: frameRoot,
      });
      const anchor = createCrossRealmElement('a', {
        attributes: {
          href: '/contact',
          target: '_blank',
          rel: 'noopener noreferrer',
          style: 'color: #111827;',
          'aria-disabled': 'false',
        },
        parentElement: draggable,
      });
      const labelSpan = createCrossRealmElement('span', { parentElement: anchor });
      const labelText = createCrossRealmTextNode('Contact Us', labelSpan);

      const executionOrder: string[] = [];
      let bubbleClicks = 0;
      draggable.addEventListener('click', (event) => {
        bubbleClicks += 1;
        executionOrder.push(`draggable:bubble:${String(event.defaultPrevented)}`);
      });

      const attempts: CanvasLinkNavigationAttempt[] = [];
      const cleanup = attachCanvasLinkNavigationGuard(doc.asDocument(), {
        onNewTabAttempt: (attempt) => {
          attempts.push(attempt);
        },
      });
      doc.addEventListener(
        'click',
        (event) => {
          executionOrder.push(`doc:capture-after-guard:${String(event.defaultPrevented)}`);
        },
        { capture: true }
      );

      const textClick = doc.dispatch('click', {
        target: labelText,
        button: 0,
      });
      assert.strictEqual(textClick.defaultPrevented, true);
      assert.strictEqual(textClick.preventDefaultCalls, 1);
      assert.strictEqual(textClick.stopPropagationCalls, 0);
      assert.strictEqual(textClick.stopImmediatePropagationCalls, 0);
      assert.strictEqual(bubbleClicks, 1);
      assert.deepStrictEqual(executionOrder, [
        'doc:capture-after-guard:true',
        'draggable:bubble:true',
      ]);
      assert.strictEqual(attempts.length, 0);

      const spanClick = doc.dispatch('click', {
        target: labelSpan,
        button: 0,
      });
      assert.strictEqual(spanClick.defaultPrevented, true);
      assert.strictEqual(spanClick.stopPropagationCalls, 0);
      assert.strictEqual(spanClick.stopImmediatePropagationCalls, 0);
      assert.strictEqual(bubbleClicks, 2);
      assert.strictEqual(attempts.length, 0);

      assert.strictEqual(anchor.getAttribute('href'), '/contact');
      assert.strictEqual(anchor.getAttribute('target'), '_blank');
      assert.strictEqual(anchor.getAttribute('rel'), 'noopener noreferrer');
      assert.strictEqual(anchor.getAttribute('style'), 'color: #111827;');
      assert.strictEqual(anchor.getAttribute('aria-disabled'), 'false');

      cleanup();
    });

    void it('prevents middle-click and modifier-clicks, preserves bubbling, and reports new-tab attempts', () => {
      const doc = new SimulatedCanvasDocument();
      const frameRoot = createCrossRealmElement('div', {
        attributes: { id: 'frame-root' },
      });
      const draggable = createCrossRealmElement('div', { parentElement: frameRoot });
      const anchor = createCrossRealmElement('a', {
        attributes: { href: 'https://example.com' },
        parentElement: draggable,
      });
      const anchorWithoutHref = createCrossRealmElement('a', {
        parentElement: draggable,
      });

      let bubbleClicks = 0;
      let bubbleAuxClicks = 0;
      draggable.addEventListener('click', () => {
        bubbleClicks += 1;
      });
      draggable.addEventListener('auxclick', () => {
        bubbleAuxClicks += 1;
      });

      const attempts: CanvasLinkNavigationAttempt[] = [];
      const cleanup = attachCanvasLinkNavigationGuard(doc.asDocument(), {
        onNewTabAttempt: (attempt) => {
          attempts.push(attempt);
        },
      });

      const middleClick = doc.dispatch('auxclick', {
        target: anchor,
        button: 1,
      });
      const ctrlClick = doc.dispatch('click', {
        target: anchor,
        button: 0,
        ctrlKey: true,
      });
      const metaClick = doc.dispatch('click', {
        target: anchor,
        button: 0,
        metaKey: true,
      });
      const shiftClick = doc.dispatch('click', {
        target: anchor,
        button: 0,
        shiftKey: true,
      });

      assert.strictEqual(middleClick.defaultPrevented, true);
      assert.strictEqual(ctrlClick.defaultPrevented, true);
      assert.strictEqual(metaClick.defaultPrevented, true);
      assert.strictEqual(shiftClick.defaultPrevented, true);
      assert.strictEqual(bubbleAuxClicks, 1);
      assert.strictEqual(bubbleClicks, 3);
      assert.deepStrictEqual(attempts, [
        { reason: 'auxclick', isNewTabAttempt: true, href: 'https://example.com' },
        { reason: 'click', isNewTabAttempt: true, href: 'https://example.com' },
        { reason: 'click', isNewTabAttempt: true, href: 'https://example.com' },
        { reason: 'click', isNewTabAttempt: true, href: 'https://example.com' },
      ]);

      const rightClick = doc.dispatch('auxclick', {
        target: anchor,
        button: 2,
      });
      assert.strictEqual(rightClick.defaultPrevented, true);
      assert.strictEqual(attempts.length, 4);

      const middleClickNoHref = doc.dispatch('auxclick', {
        target: anchorWithoutHref,
        button: 1,
      });
      assert.strictEqual(middleClickNoHref.defaultPrevented, true);
      assert.deepStrictEqual(attempts[4], {
        reason: 'auxclick',
        isNewTabAttempt: true,
        href: null,
      });

      cleanup();

      const cleanupWithoutOptions = attachCanvasLinkNavigationGuard(doc.asDocument());
      assert.doesNotThrow(() => {
        const event = doc.dispatch('auxclick', { target: anchor, button: 1 });
        assert.strictEqual(event.defaultPrevented, true);
      });
      cleanupWithoutOptions();
    });

    void it('prevents Enter on focused non-editable anchors while preserving non-Enter keys and editable Enter', () => {
      const doc = new SimulatedCanvasDocument();
      const frameRoot = createCrossRealmElement('div', {
        attributes: { id: 'frame-root' },
      });
      const nonEditableAnchor = createCrossRealmElement('a', {
        attributes: { href: '/about' },
        parentElement: frameRoot,
        isContentEditable: false,
      });

      const editableWrapperTrue = createCrossRealmElement('div', {
        attributes: { contenteditable: 'true' },
        parentElement: frameRoot,
        isContentEditable: true,
      });
      const anchorInsideEditableTrue = createCrossRealmElement('a', {
        attributes: { href: '/rich-text' },
        parentElement: editableWrapperTrue,
        isContentEditable: true,
      });
      const textInsideEditableAnchor = createCrossRealmTextNode(
        'Edit inline link text',
        anchorInsideEditableTrue
      );

      const plaintextWrapper = createCrossRealmElement('div', {
        attributes: { contenteditable: 'plaintext-only' },
        parentElement: frameRoot,
      });
      const anchorInsidePlaintext = createCrossRealmElement('a', {
        attributes: { href: '/inline-plaintext' },
        parentElement: plaintextWrapper,
      });

      const emptyEditableWrapper = createCrossRealmElement('div', {
        attributes: { contenteditable: '' },
        parentElement: frameRoot,
      });
      const anchorInsideEmptyEditable = createCrossRealmElement('a', {
        attributes: { href: '/inline-empty' },
        parentElement: emptyEditableWrapper,
      });

      const anchorWrappingEditables = createCrossRealmElement('a', {
        attributes: { href: '/card' },
        parentElement: frameRoot,
        isContentEditable: false,
      });
      const nestedEditableSpan = createCrossRealmElement('span', {
        parentElement: anchorWrappingEditables,
        isContentEditable: true,
      });
      const nestedInput = createCrossRealmElement('input', {
        parentElement: anchorWrappingEditables,
        isContentEditable: false,
      });
      const nestedTextarea = createCrossRealmElement('textarea', {
        parentElement: anchorWrappingEditables,
        isContentEditable: false,
      });
      const nestedSelect = createCrossRealmElement('select', {
        parentElement: anchorWrappingEditables,
        isContentEditable: false,
      });

      const cleanup = attachCanvasLinkNavigationGuard(doc.asDocument());

      const enterOnAnchor = doc.dispatch('keydown', {
        target: nonEditableAnchor,
        key: 'Enter',
      });
      assert.strictEqual(enterOnAnchor.defaultPrevented, true);

      for (const nonEnterKey of ['Escape', 'Tab', ' ', 'a']) {
        const keyEvent = doc.dispatch('keydown', {
          target: nonEditableAnchor,
          key: nonEnterKey,
        });
        assert.strictEqual(keyEvent.defaultPrevented, false);
      }

      const editableTargets: EventTarget[] = [
        anchorInsideEditableTrue,
        textInsideEditableAnchor,
        anchorInsidePlaintext,
        anchorInsideEmptyEditable,
        nestedEditableSpan,
        nestedInput,
        nestedTextarea,
        nestedSelect,
      ];
      for (const editableTarget of editableTargets) {
        const enterEvent = doc.dispatch('keydown', {
          target: editableTarget,
          key: 'Enter',
        });
        assert.strictEqual(enterEvent.defaultPrevented, false);
      }

      cleanup();
    });

    void it('does not intercept non-anchor controls and removes capture listeners on cleanup', () => {
      const doc = new SimulatedCanvasDocument();
      const frameRoot = createCrossRealmElement('div', {
        attributes: { id: 'frame-root' },
      });
      const resizeButton = createCrossRealmElement('button', {
        attributes: { type: 'button', 'aria-label': 'Resize block width' },
        parentElement: frameRoot,
      });
      const anchor = createCrossRealmElement('a', {
        attributes: { href: '/services' },
        parentElement: frameRoot,
      });

      let frameClicks = 0;
      frameRoot.addEventListener('click', () => {
        frameClicks += 1;
      });

      const attempts: CanvasLinkNavigationAttempt[] = [];
      const cleanup = attachCanvasLinkNavigationGuard(doc.asDocument(), {
        onNewTabAttempt: (attempt) => {
          attempts.push(attempt);
        },
      });

      const buttonClick = doc.dispatch('click', { target: resizeButton, button: 0 });
      const buttonMiddleClick = doc.dispatch('auxclick', { target: resizeButton, button: 1 });
      const buttonEnter = doc.dispatch('keydown', { target: resizeButton, key: 'Enter' });

      assert.strictEqual(buttonClick.defaultPrevented, false);
      assert.strictEqual(buttonMiddleClick.defaultPrevented, false);
      assert.strictEqual(buttonEnter.defaultPrevented, false);
      assert.strictEqual(frameClicks, 1);
      assert.strictEqual(attempts.length, 0);

      cleanup();

      assert.deepStrictEqual(
        doc.removedRegistrations.map((entry) => entry.type),
        ['click', 'auxclick', 'keydown']
      );
      for (const removed of doc.removedRegistrations) {
        assert.strictEqual(removed.capture, true);
        assert.deepStrictEqual(removed.rawOptions, { capture: true });
      }
      assert.strictEqual(doc.getListenersForPhase('click', true).length, 0);
      assert.strictEqual(doc.getListenersForPhase('auxclick', true).length, 0);
      assert.strictEqual(doc.getListenersForPhase('keydown', true).length, 0);

      const postCleanupClick = doc.dispatch('click', { target: anchor, button: 0 });
      const postCleanupMiddleClick = doc.dispatch('auxclick', { target: anchor, button: 1 });
      const postCleanupEnter = doc.dispatch('keydown', { target: anchor, key: 'Enter' });

      assert.strictEqual(postCleanupClick.defaultPrevented, false);
      assert.strictEqual(postCleanupMiddleClick.defaultPrevented, false);
      assert.strictEqual(postCleanupEnter.defaultPrevented, false);
      assert.strictEqual(attempts.length, 0);
    });
  });
});
