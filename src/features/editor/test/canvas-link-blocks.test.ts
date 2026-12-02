import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  attachCanvasLinkNavigationGuard,
  type CanvasLinkNavigationAttempt,
} from '../utils/canvas-link-guard.ts';
import {
  DEFAULT_FOOTER_2_DATA,
  DEFAULT_FOOTER_SIMPLE_DATA,
  resolveFooter2Props,
  resolveFooterSimpleProps,
} from '../utils/footer-utils.ts';
import {
  DEFAULT_CTA1_DATA,
  DEFAULT_CTA2_DATA,
  resolveCTA1Props,
  resolveCTA2Props,
} from '../utils/cta-utils.ts';
import { DEFAULT_FAQ2_DATA, resolveFAQ2Props } from '../utils/faq-utils.ts';
import { resolveDirectionsUrl } from '../utils/map-location.ts';

interface CrossRealmElementOptions {
  attributes?: Record<string, string>;
  parentElement?: CrossRealmElement | null;
  isContentEditable?: boolean;
}

interface ListenerRecord {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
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

  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions
  ): void {
    if (!listener) {
      return;
    }
    this.listeners.push({
      type,
      listener,
      capture: normalizeCaptureOption(options),
    });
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

class CrossRealmTextNode extends CrossRealmEventTarget {
  readonly data: string;
  parentElement: CrossRealmElement | null;

  constructor(data: string, parentElement: CrossRealmElement | null) {
    super();
    this.data = data;
    this.parentElement = parentElement;
  }
}

class SimulatedIframeDocument extends CrossRealmEventTarget {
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

function el(tagName: string, options?: CrossRealmElementOptions): CrossRealmElement {
  return new CrossRealmElement(tagName, options);
}

function text(data: string, parentElement: CrossRealmElement | null): CrossRealmTextNode {
  return new CrossRealmTextNode(data, parentElement);
}

interface DraggableHarness {
  doc: SimulatedIframeDocument;
  draggable: CrossRealmElement;
  attempts: CanvasLinkNavigationAttempt[];
  getBubbleClicks: () => number;
  getBubbleAuxClicks: () => number;
  cleanup: () => void;
}

function createGuardedBlockHarness(blockName: string): DraggableHarness {
  const doc = new SimulatedIframeDocument();
  const root = el('div', { attributes: { id: 'puck-canvas-root' } });
  const draggable = el('div', {
    attributes: { 'data-puck-component': 'DraggableComponent', 'data-block': blockName },
    parentElement: root,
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

  return {
    doc,
    draggable,
    attempts,
    getBubbleClicks: () => bubbleClicks,
    getBubbleAuxClicks: () => bubbleAuxClicks,
    cleanup,
  };
}

interface AnchorExpectation {
  anchor: CrossRealmElement;
  clickTarget: EventTarget;
  expectedHref: string;
  expectedTarget?: string | null;
  expectedRel?: string | null;
  expectedTabIndex?: string | null;
  expectedAriaDisabled?: string | null;
  expectedStyle?: string | null;
}

function assertAnchorAttributesUntouched(spec: AnchorExpectation): void {
  assert.strictEqual(spec.anchor.getAttribute('href'), spec.expectedHref);
  if (spec.expectedTarget !== undefined) {
    assert.strictEqual(spec.anchor.getAttribute('target'), spec.expectedTarget);
  }
  if (spec.expectedRel !== undefined) {
    assert.strictEqual(spec.anchor.getAttribute('rel'), spec.expectedRel);
  }
  if (spec.expectedTabIndex !== undefined) {
    assert.strictEqual(spec.anchor.getAttribute('tabindex'), spec.expectedTabIndex);
  }
  if (spec.expectedAriaDisabled !== undefined) {
    assert.strictEqual(spec.anchor.getAttribute('aria-disabled'), spec.expectedAriaDisabled);
  }
  if (spec.expectedStyle !== undefined) {
    assert.strictEqual(spec.anchor.getAttribute('style'), spec.expectedStyle);
  }
}

function assertGuardedAnchorInteractions(harness: DraggableHarness, spec: AnchorExpectation): void {
  const clicksBefore = harness.getBubbleClicks();
  const auxBefore = harness.getBubbleAuxClicks();
  const attemptsBefore = harness.attempts.length;

  const leftClick = harness.doc.dispatch('click', { target: spec.clickTarget, button: 0 });
  assert.strictEqual(leftClick.defaultPrevented, true);
  assert.strictEqual(leftClick.stopPropagationCalls, 0);
  assert.strictEqual(leftClick.stopImmediatePropagationCalls, 0);
  assert.strictEqual(harness.getBubbleClicks(), clicksBefore + 1);
  assert.strictEqual(harness.attempts.length, attemptsBefore);

  const middleClick = harness.doc.dispatch('auxclick', { target: spec.clickTarget, button: 1 });
  assert.strictEqual(middleClick.defaultPrevented, true);
  assert.strictEqual(middleClick.stopPropagationCalls, 0);
  assert.strictEqual(harness.getBubbleAuxClicks(), auxBefore + 1);
  assert.deepStrictEqual(harness.attempts[attemptsBefore], {
    reason: 'auxclick',
    isNewTabAttempt: true,
    href: spec.expectedHref,
  });

  const ctrlClick = harness.doc.dispatch('click', {
    target: spec.clickTarget,
    button: 0,
    ctrlKey: true,
  });
  assert.strictEqual(ctrlClick.defaultPrevented, true);
  assert.strictEqual(ctrlClick.stopPropagationCalls, 0);
  assert.strictEqual(harness.getBubbleClicks(), clicksBefore + 2);
  assert.deepStrictEqual(harness.attempts[attemptsBefore + 1], {
    reason: 'click',
    isNewTabAttempt: true,
    href: spec.expectedHref,
  });

  const metaClick = harness.doc.dispatch('click', {
    target: spec.clickTarget,
    button: 0,
    metaKey: true,
  });
  assert.strictEqual(metaClick.defaultPrevented, true);
  assert.strictEqual(harness.getBubbleClicks(), clicksBefore + 3);
  assert.deepStrictEqual(harness.attempts[attemptsBefore + 2], {
    reason: 'click',
    isNewTabAttempt: true,
    href: spec.expectedHref,
  });

  assertAnchorAttributesUntouched(spec);
}

interface TemplateNode {
  type: string;
  props: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTemplateNode(value: unknown): value is TemplateNode {
  return isRecord(value) && typeof value.type === 'string' && isRecord(value.props);
}

function collectTemplateNodes(nodes: unknown, out: TemplateNode[] = []): TemplateNode[] {
  if (!Array.isArray(nodes)) {
    return out;
  }
  for (const item of nodes) {
    if (!isTemplateNode(item)) {
      continue;
    }
    out.push(item);
    collectTemplateNodes(item.props.content, out);
  }
  return out;
}

const currentDir = dirname(fileURLToPath(import.meta.url));
const templateAPath = resolve(currentDir, '../templates/template-a.json');
const templateARaw = JSON.parse(readFileSync(templateAPath, 'utf8')) as {
  puckData: { content: unknown[] };
};
const templateNodes = collectTemplateNodes(templateARaw.puckData.content);

void describe('canvas-link-guard across CMS block categories', () => {
  void describe('Header blocks (NavHeader + HeaderBlock)', () => {
    void it('prevents navigation on NavHeader brand, nav, and CTA links while preserving bubble selection and button toggles', () => {
      const navHeader = templateNodes.find((node) => node.type === 'NavHeader');
      assert.ok(navHeader, 'Expected NavHeader node in template-a.json');

      const brandHref = navHeader.props.brandHref;
      const brandTitle = navHeader.props.brandTitle;
      const ctaHref = navHeader.props.ctaHref;
      const ctaLabel = navHeader.props.ctaLabel;
      const rawLinks = navHeader.props.links;

      assert.ok(typeof brandHref === 'string');
      assert.ok(typeof brandTitle === 'string');
      assert.ok(typeof ctaHref === 'string');
      assert.ok(typeof ctaLabel === 'string');
      assert.ok(Array.isArray(rawLinks) && rawLinks.length > 0);

      const navLinks = rawLinks.filter(
        (item): item is { id: string; label: string; href: string } =>
          isRecord(item) &&
          typeof item.id === 'string' &&
          typeof item.label === 'string' &&
          typeof item.href === 'string'
      );
      assert.ok(navLinks.some((link) => link.href === '#the-firm'));
      assert.ok(navLinks.some((link) => link.href === '#practice-areas'));

      const harness = createGuardedBlockHarness('NavHeader');
      const headerEl = el('header', {
        attributes: { 'data-template-node': '' },
        parentElement: harness.draggable,
      });

      const brandAnchor = el('a', {
        attributes: {
          href: brandHref,
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'color: #191919;',
        },
        parentElement: headerEl,
        isContentEditable: false,
      });
      const brandTitleSpan = el('span', {
        attributes: { class: 'brandTitle' },
        parentElement: brandAnchor,
      });
      const brandTitleText = text(brandTitle, brandTitleSpan);

      const navEl = el('nav', { parentElement: headerEl });
      const navAnchorEntries = navLinks.map((link) => {
        const anchor = el('a', {
          attributes: {
            href: link.href,
            tabindex: '0',
            'aria-disabled': 'false',
            style: 'color: #191919;',
          },
          parentElement: navEl,
          isContentEditable: false,
        });
        const labelNode = text(link.label, anchor);
        return { link, anchor, labelNode };
      });

      const ctaAnchor = el('a', {
        attributes: {
          href: ctaHref,
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'background-color: #1b633e;',
        },
        parentElement: headerEl,
        isContentEditable: false,
      });
      const ctaText = text(ctaLabel, ctaAnchor);

      assertGuardedAnchorInteractions(harness, {
        anchor: brandAnchor,
        clickTarget: brandTitleSpan,
        expectedHref: brandHref,
        expectedTabIndex: '0',
        expectedAriaDisabled: 'false',
        expectedStyle: 'color: #191919;',
      });

      const brandTextLeftClick = harness.doc.dispatch('click', {
        target: brandTitleText,
        button: 0,
      });
      assert.strictEqual(brandTextLeftClick.defaultPrevented, true);
      assert.strictEqual(brandAnchor.getAttribute('href'), brandHref);

      const theFirmEntry = navAnchorEntries.find((entry) => entry.link.href === '#the-firm');
      const practiceAreasEntry = navAnchorEntries.find(
        (entry) => entry.link.href === '#practice-areas'
      );
      assert.ok(theFirmEntry);
      assert.ok(practiceAreasEntry);

      for (const entry of [theFirmEntry, practiceAreasEntry]) {
        assertGuardedAnchorInteractions(harness, {
          anchor: entry.anchor,
          clickTarget: entry.labelNode,
          expectedHref: entry.link.href,
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'color: #191919;',
        });
      }

      assertGuardedAnchorInteractions(harness, {
        anchor: ctaAnchor,
        clickTarget: ctaText,
        expectedHref: ctaHref,
        expectedTabIndex: '0',
        expectedAriaDisabled: 'false',
        expectedStyle: 'background-color: #1b633e;',
      });

      for (const focusAnchor of [brandAnchor, theFirmEntry.anchor, ctaAnchor]) {
        const enterEvent = harness.doc.dispatch('keydown', {
          target: focusAnchor,
          key: 'Enter',
        });
        assert.strictEqual(enterEvent.defaultPrevented, true);
      }

      // HeaderBlock renders non-link <button type="button"> items and mobile toggle buttons.
      const headerBlockEl = el('header', { parentElement: harness.draggable });
      const navButton = el('button', {
        attributes: { type: 'button' },
        parentElement: headerBlockEl,
      });
      const mobileToggleButton = el('button', {
        attributes: { type: 'button', 'aria-label': 'Toggle Menu' },
        parentElement: headerBlockEl,
      });

      const attemptsBeforeButtons = harness.attempts.length;
      const clicksBeforeButtons = harness.getBubbleClicks();
      for (const btn of [navButton, mobileToggleButton]) {
        const clickEv = harness.doc.dispatch('click', { target: btn, button: 0 });
        const auxEv = harness.doc.dispatch('auxclick', { target: btn, button: 1 });
        const keyEv = harness.doc.dispatch('keydown', { target: btn, key: 'Enter' });
        assert.strictEqual(clickEv.defaultPrevented, false);
        assert.strictEqual(auxEv.defaultPrevented, false);
        assert.strictEqual(keyEv.defaultPrevented, false);
      }
      assert.strictEqual(harness.getBubbleClicks(), clicksBeforeButtons + 2);
      assert.strictEqual(harness.attempts.length, attemptsBeforeButtons);

      harness.cleanup();
    });
  });

  void describe('Footer blocks (FooterSimple & Footer2)', () => {
    void it('prevents navigation across tel:, mailto:, column, bottom, and target="_blank" social links while keeping links enabled and selectable', () => {
      const footerSimple = resolveFooterSimpleProps(DEFAULT_FOOTER_SIMPLE_DATA);
      const footer2 = resolveFooter2Props({
        ...DEFAULT_FOOTER_2_DATA,
        phone: '+1 (555) 000-0000',
        email: 'contact@example.com',
      });

      const variants = [
        { name: 'FooterSimple', resolved: footerSimple, hasBackToTop: false },
        { name: 'Footer2', resolved: footer2, hasBackToTop: footer2.showBackToTop },
      ];

      for (const variant of variants) {
        const { phoneHref, emailHref } = variant.resolved;
        assert.ok(typeof phoneHref === 'string' && phoneHref.startsWith('tel:'));
        assert.ok(typeof emailHref === 'string' && emailHref.startsWith('mailto:'));
        assert.ok(variant.resolved.linkColumns.length > 0);
        assert.ok(variant.resolved.bottomLinks.length > 0);
        assert.ok(variant.resolved.socialLinks.length > 0);

        const harness = createGuardedBlockHarness(variant.name);
        const footerEl = el('footer', { parentElement: harness.draggable });

        const phoneAnchor = el('a', {
          attributes: {
            href: phoneHref,
            tabindex: '0',
            'aria-disabled': 'false',
            style: 'color: inherit;',
          },
          parentElement: footerEl,
        });
        const phoneText = text(variant.resolved.phone ?? phoneHref, phoneAnchor);
        assertGuardedAnchorInteractions(harness, {
          anchor: phoneAnchor,
          clickTarget: phoneText,
          expectedHref: phoneHref,
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'color: inherit;',
        });

        const emailAnchor = el('a', {
          attributes: {
            href: emailHref,
            tabindex: '0',
            'aria-disabled': 'false',
            style: 'color: inherit;',
          },
          parentElement: footerEl,
        });
        const emailText = text(variant.resolved.email ?? emailHref, emailAnchor);
        assertGuardedAnchorInteractions(harness, {
          anchor: emailAnchor,
          clickTarget: emailText,
          expectedHref: emailHref,
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'color: inherit;',
        });

        for (const column of variant.resolved.linkColumns) {
          for (const colLink of column.links) {
            const colAttrs: Record<string, string> = {
              href: colLink.href,
              tabindex: '0',
              'aria-disabled': 'false',
              style: 'color: inherit;',
            };
            if (colLink.target) {
              colAttrs.target = colLink.target;
            }
            if (colLink.rel) {
              colAttrs.rel = colLink.rel;
            }
            const columnAnchor = el('a', { attributes: colAttrs, parentElement: footerEl });
            const columnSpan = el('span', { parentElement: columnAnchor });
            const columnText = text(colLink.label, columnSpan);
            assertGuardedAnchorInteractions(harness, {
              anchor: columnAnchor,
              clickTarget: columnText,
              expectedHref: colLink.href,
              expectedTarget: colLink.target ?? null,
              expectedRel: colLink.rel ?? null,
              expectedTabIndex: '0',
              expectedAriaDisabled: 'false',
              expectedStyle: 'color: inherit;',
            });
          }
        }

        for (const bottomLink of variant.resolved.bottomLinks) {
          const bottomAttrs: Record<string, string> = {
            href: bottomLink.href,
            tabindex: '0',
            'aria-disabled': 'false',
            style: 'color: inherit;',
          };
          if (bottomLink.target) {
            bottomAttrs.target = bottomLink.target;
          }
          if (bottomLink.rel) {
            bottomAttrs.rel = bottomLink.rel;
          }
          const bottomAnchor = el('a', { attributes: bottomAttrs, parentElement: footerEl });
          const bottomText = text(bottomLink.label, bottomAnchor);
          assertGuardedAnchorInteractions(harness, {
            anchor: bottomAnchor,
            clickTarget: bottomText,
            expectedHref: bottomLink.href,
            expectedTarget: bottomLink.target ?? null,
            expectedRel: bottomLink.rel ?? null,
            expectedTabIndex: '0',
            expectedAriaDisabled: 'false',
            expectedStyle: 'color: inherit;',
          });
        }

        for (const social of variant.resolved.socialLinks) {
          const socialAnchor = el('a', {
            attributes: {
              href: social.href,
              'aria-label': social.label,
              target: '_blank',
              rel: 'noopener noreferrer',
              tabindex: '0',
              'aria-disabled': 'false',
              style: 'color: inherit;',
            },
            parentElement: footerEl,
          });
          const socialSvg = el('svg', {
            attributes: { 'aria-hidden': 'true' },
            parentElement: socialAnchor,
          });
          const socialPath = el('path', { parentElement: socialSvg });

          // Clicking nested SVG icon or path inside target="_blank" social link prevents default,
          // triggers bubble selection, and fires onNewTabAttempt ONLY on middle/modifier-clicks.
          assertGuardedAnchorInteractions(harness, {
            anchor: socialAnchor,
            clickTarget: socialSvg,
            expectedHref: social.href,
            expectedTarget: '_blank',
            expectedRel: 'noopener noreferrer',
            expectedTabIndex: '0',
            expectedAriaDisabled: 'false',
            expectedStyle: 'color: inherit;',
          });
          const pathClick = harness.doc.dispatch('click', { target: socialPath, button: 0 });
          assert.strictEqual(pathClick.defaultPrevented, true);
        }

        if (variant.hasBackToTop) {
          const backToTopBtn = el('button', {
            attributes: { type: 'button', 'aria-label': 'Back to top' },
            parentElement: footerEl,
          });
          const btnClick = harness.doc.dispatch('click', { target: backToTopBtn, button: 0 });
          assert.strictEqual(btnClick.defaultPrevented, false);
        }

        harness.cleanup();
      }
    });
  });

  void describe('CTA, FAQ2, MapBlock, and template action links', () => {
    void it('prevents navigation on CTA1, CTA2, FAQ2 contact CTA, Map directions, and template LinkNode/OrbitalShowcase/AccordionList links', () => {
      const cta1 = resolveCTA1Props({
        ...DEFAULT_CTA1_DATA,
        actionType: 'button',
        primaryButton: {
          text: 'Book Consultation',
          href: '/contact',
          target: '_self',
          variant: 'primary',
        },
        secondaryButton: {
          text: 'Client Portal',
          href: 'https://portal.example.com',
          target: '_blank',
          variant: 'outline',
        },
      });
      const cta2 = resolveCTA2Props(DEFAULT_CTA2_DATA);
      const faq2 = resolveFAQ2Props(DEFAULT_FAQ2_DATA);
      const directionsUrl = resolveDirectionsUrl({
        locationMode: 'coordinates',
        latitude: 40.7128,
        longitude: -74.006,
      });

      assert.ok(cta1.primaryButton);
      assert.ok(cta1.secondaryButton);
      assert.ok(cta2.primaryButton);
      assert.ok(cta2.secondaryButton);
      assert.ok(faq2.contactCta);
      assert.ok(directionsUrl);

      const linkNode = templateNodes.find(
        (node) => node.type === 'LinkNode' && typeof node.props.href === 'string'
      );
      const externalLinkNode = templateNodes.find(
        (node) =>
          node.type === 'LinkNode' &&
          typeof node.props.href === 'string' &&
          node.props.href.startsWith('https://')
      );
      const orbitalNode = templateNodes.find((node) => node.type === 'OrbitalShowcase');
      const accordionNode = templateNodes.find((node) => node.type === 'AccordionList');

      assert.ok(linkNode && typeof linkNode.props.href === 'string');
      assert.ok(externalLinkNode && typeof externalLinkNode.props.href === 'string');
      assert.ok(orbitalNode && typeof orbitalNode.props.centerHref === 'string');
      const orbitalItems: unknown[] = Array.isArray(orbitalNode.props.items)
        ? orbitalNode.props.items
        : [];
      assert.ok(orbitalItems.length > 0);
      const firstOrbitalItem = orbitalItems[0];
      assert.ok(isRecord(firstOrbitalItem) && typeof firstOrbitalItem.href === 'string');

      assert.ok(accordionNode);
      const accordionItems: unknown[] = Array.isArray(accordionNode.props.items)
        ? accordionNode.props.items
        : [];
      assert.ok(accordionItems.length > 0);
      const firstAccordionItem = accordionItems[0];
      assert.ok(isRecord(firstAccordionItem) && typeof firstAccordionItem.actionHref === 'string');

      const harness = createGuardedBlockHarness('CTAAndActionBlocks');

      interface ActionCase {
        href: string;
        target?: string;
        rel?: string;
        label: string;
        withIcon?: boolean;
      }

      const actionCases: ActionCase[] = [
        {
          href: cta1.primaryButton.href,
          target: cta1.primaryButton.target,
          label: cta1.primaryButton.text,
        },
        {
          href: cta1.secondaryButton.href,
          target: cta1.secondaryButton.target,
          rel: cta1.secondaryButton.rel,
          label: cta1.secondaryButton.text,
          withIcon: true,
        },
        {
          href: cta2.primaryButton.href,
          target: cta2.primaryButton.target,
          label: cta2.primaryButton.text,
        },
        {
          href: cta2.secondaryButton.href,
          target: cta2.secondaryButton.target,
          label: cta2.secondaryButton.text,
        },
        {
          href: faq2.contactCta.buttonHref,
          target: faq2.contactCta.buttonTarget,
          label: faq2.contactCta.buttonText,
        },
        {
          href: directionsUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          label: 'Get Directions',
          withIcon: true,
        },
        {
          href: linkNode.props.href,
          label: typeof linkNode.props.text === 'string' ? linkNode.props.text : 'LinkNode',
        },
        {
          href: externalLinkNode.props.href,
          target: '_blank',
          rel: 'noopener noreferrer',
          label:
            typeof externalLinkNode.props.text === 'string'
              ? externalLinkNode.props.text
              : 'External LinkNode',
        },
        {
          href: orbitalNode.props.centerHref,
          label: 'Practice Areas',
        },
        {
          href: firstOrbitalItem.href,
          label:
            typeof firstOrbitalItem.label === 'string' ? firstOrbitalItem.label : 'Practice Item',
        },
        {
          href: firstAccordionItem.actionHref,
          label:
            typeof firstAccordionItem.actionLabel === 'string'
              ? firstAccordionItem.actionLabel
              : 'Inquire',
        },
      ];

      for (const action of actionCases) {
        const attrs: Record<string, string> = {
          href: action.href,
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'display: inline-flex;',
        };
        if (action.target) {
          attrs.target = action.target;
        }
        if (action.rel) {
          attrs.rel = action.rel;
        }

        const anchor = el('a', { attributes: attrs, parentElement: harness.draggable });
        const labelSpan = el('span', { parentElement: anchor });
        const labelText = text(action.label, labelSpan);

        assertGuardedAnchorInteractions(harness, {
          anchor,
          clickTarget: labelSpan,
          expectedHref: action.href,
          expectedTarget: action.target ?? null,
          expectedRel: action.rel ?? null,
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'display: inline-flex;',
        });

        const textClick = harness.doc.dispatch('click', { target: labelText, button: 0 });
        assert.strictEqual(textClick.defaultPrevented, true);

        if (action.withIcon) {
          const iconSvg = el('svg', {
            attributes: { 'aria-hidden': 'true' },
            parentElement: anchor,
          });
          const iconClick = harness.doc.dispatch('click', { target: iconSvg, button: 0 });
          assert.strictEqual(iconClick.defaultPrevented, true);
        }
      }

      harness.cleanup();
    });
  });

  void describe('RichText inline and contentEditable links', () => {
    void it('prevents click, middle-click, and Ctrl+click navigation inside contentEditable prose while keeping Enter, dblclick, and pointer events intact', () => {
      const harness = createGuardedBlockHarness('RichText');

      const proseTrue = el('div', {
        attributes: { class: 'prose max-w-none text-slate-700' },
        parentElement: harness.draggable,
      });
      const editableTrue = el('div', {
        attributes: { contenteditable: 'true' },
        parentElement: proseTrue,
        isContentEditable: true,
      });
      const paragraphTrue = el('p', {
        parentElement: editableTrue,
        isContentEditable: true,
      });
      const paragraphTextTrue = text('Review our ', paragraphTrue);
      const termsAnchor = el('a', {
        attributes: {
          href: '/terms',
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'text-decoration: underline;',
        },
        parentElement: paragraphTrue,
        isContentEditable: true,
      });
      const termsText = text('Terms', termsAnchor);
      const guideAnchor = el('a', {
        attributes: {
          href: 'https://example.com',
          target: '_blank',
          rel: 'noopener noreferrer',
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'text-decoration: underline;',
        },
        parentElement: paragraphTrue,
        isContentEditable: true,
      });
      const guideText = text('Guide', guideAnchor);

      const prosePlaintext = el('div', {
        attributes: { class: 'prose max-w-none text-slate-700' },
        parentElement: harness.draggable,
      });
      const editablePlaintext = el('div', {
        attributes: { contenteditable: 'plaintext-only' },
        parentElement: prosePlaintext,
      });
      const paragraphPlaintext = el('p', { parentElement: editablePlaintext });
      const plaintextAnchor = el('a', {
        attributes: {
          href: '/terms',
          tabindex: '0',
          'aria-disabled': 'false',
          style: 'text-decoration: underline;',
        },
        parentElement: paragraphPlaintext,
      });
      const plaintextAnchorText = text('Terms', plaintextAnchor);

      const richTextLinks: AnchorExpectation[] = [
        {
          anchor: termsAnchor,
          clickTarget: termsText,
          expectedHref: '/terms',
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'text-decoration: underline;',
        },
        {
          anchor: guideAnchor,
          clickTarget: guideText,
          expectedHref: 'https://example.com',
          expectedTarget: '_blank',
          expectedRel: 'noopener noreferrer',
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'text-decoration: underline;',
        },
        {
          anchor: plaintextAnchor,
          clickTarget: plaintextAnchorText,
          expectedHref: '/terms',
          expectedTabIndex: '0',
          expectedAriaDisabled: 'false',
          expectedStyle: 'text-decoration: underline;',
        },
      ];

      for (const linkSpec of richTextLinks) {
        assertGuardedAnchorInteractions(harness, linkSpec);
      }

      // Verify Enter inside active contentEditable <a> and <p> is NOT prevented.
      const editableEnterTargets: EventTarget[] = [
        termsAnchor,
        termsText,
        paragraphTrue,
        paragraphTextTrue,
        guideAnchor,
        plaintextAnchor,
        plaintextAnchorText,
        paragraphPlaintext,
      ];
      for (const enterTarget of editableEnterTargets) {
        const enterEvent = harness.doc.dispatch('keydown', {
          target: enterTarget,
          key: 'Enter',
        });
        assert.strictEqual(enterEvent.defaultPrevented, false);
      }

      // Verify pointerdown, mousedown, mouseup, and dblclick are never prevented on RichText links.
      const attemptsBeforePointer = harness.attempts.length;
      for (const eventType of ['pointerdown', 'mousedown', 'mouseup', 'dblclick']) {
        for (const targetNode of [termsAnchor, termsText, guideAnchor, plaintextAnchor]) {
          const ev = harness.doc.dispatch(eventType, { target: targetNode, button: 0 });
          assert.strictEqual(ev.defaultPrevented, false);
          assert.strictEqual(ev.stopPropagationCalls, 0);
        }
      }
      assert.strictEqual(harness.attempts.length, attemptsBeforePointer);

      harness.cleanup();
    });
  });
});
