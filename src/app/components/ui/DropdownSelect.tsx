import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface DropdownSelectProps<T extends string = string> {
  id?: string;
  name?: string;
  options: readonly DropdownOption<T>[];
  value: T | '';
  onChange: (value: T | '') => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  hasError?: boolean;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
}

function findNextEnabledIndex<T extends string>(
  options: readonly DropdownOption<T>[],
  startIndex: number,
  direction: 1 | -1
): number {
  const count = options.length;
  if (count === 0) {
    return -1;
  }

  for (let step = 1; step <= count; step += 1) {
    const candidateIndex = (startIndex + step * direction + count) % count;
    const candidate = options[candidateIndex];
    if (candidate && !candidate.disabled) {
      return candidateIndex;
    }
  }

  return -1;
}

export function DropdownSelect<T extends string = string>({
  id,
  name,
  options,
  value,
  onChange,
  onBlur,
  placeholder = 'Select an option',
  disabled = false,
  allowClear = false,
  hasError = false,
  size = 'md',
  ariaLabel,
  className = '',
  menuClassName = '',
}: DropdownSelectProps<T>) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${triggerId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [openUpward, setOpenUpward] = useState(false);

  const selectedIndex = useMemo(
    () =>
      value === ''
        ? -1
        : options.findIndex((option) => option.value.toLowerCase() === value.toLowerCase()),
    [options, value]
  );

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const computeMenuPlacement = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current) {
      return;
    }
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedMenuHeight = Math.min(options.length * 40 + 16, 256);
    setOpenUpward(spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight);
  }, [options.length]);

  const openMenu = useCallback(
    (initialIndex?: number) => {
      if (disabled) {
        return;
      }
      computeMenuPlacement();
      const targetIndex =
        initialIndex ?? (selectedIndex >= 0 ? selectedIndex : findNextEnabledIndex(options, -1, 1));
      setHighlightedIndex(targetIndex);
      setIsOpen(true);
    },
    [computeMenuPlacement, disabled, options, selectedIndex]
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDownOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
    };
  }, [isOpen, onBlur]);

  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) {
      return;
    }
    const highlightedButton = optionRefs.current[highlightedIndex];
    highlightedButton?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

  const selectOption = (option: DropdownOption<T>) => {
    if (option.disabled) {
      return;
    }
    onChange(option.value);
    closeMenu(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
          return;
        }
        setHighlightedIndex((prev) => findNextEnabledIndex(options, prev, 1));
        return;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          const lastEnabled = findNextEnabledIndex(options, 0, -1);
          openMenu(selectedIndex >= 0 ? selectedIndex : lastEnabled);
          return;
        }
        setHighlightedIndex((prev) => findNextEnabledIndex(options, prev < 0 ? 0 : prev, -1));
        return;
      }
      case 'Home': {
        if (!isOpen) {
          return;
        }
        event.preventDefault();
        setHighlightedIndex(findNextEnabledIndex(options, -1, 1));
        return;
      }
      case 'End': {
        if (!isOpen) {
          return;
        }
        event.preventDefault();
        setHighlightedIndex(findNextEnabledIndex(options, 0, -1));
        return;
      }
      case 'Enter':
      case ' ': {
        if (!isOpen) {
          event.preventDefault();
          openMenu();
          return;
        }
        if (highlightedIndex >= 0) {
          const candidate = options[highlightedIndex];
          if (candidate && !candidate.disabled) {
            event.preventDefault();
            selectOption(candidate);
          }
        }
        return;
      }
      case 'Escape': {
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu(true);
        }
        return;
      }
      case 'Tab': {
        if (isOpen) {
          closeMenu(false);
        }
        return;
      }
      default:
        return;
    }
  };

  const handleContainerBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget;
    if (containerRef.current && nextFocused instanceof Node) {
      if (containerRef.current.contains(nextFocused)) {
        return;
      }
    }
    setIsOpen(false);
    setHighlightedIndex(-1);
    onBlur?.();
  };

  const heightClass = size === 'sm' ? 'h-9 text-xs' : 'h-10 text-sm';
  const borderClass = hasError
    ? isOpen
      ? 'border-red-500'
      : 'border-red-400 focus:border-red-500'
    : isOpen
      ? 'border-slate-900'
      : 'border-slate-200 hover:border-slate-300 focus:border-slate-900';

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      onBlur={handleContainerBlur}
      className={`relative w-full ${className}`.trim()}
    >
      {name && <input type="hidden" name={name} value={value} />}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-invalid={hasError}
        onClick={() => {
          if (isOpen) {
            closeMenu(false);
          } else {
            openMenu();
          }
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-white px-3.5 text-left transition focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${heightClass} ${borderClass}`}
      >
        <span className={`truncate ${selectedOption ? 'text-slate-900' : 'text-slate-400'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {allowClear && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onMouseDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onChange('');
                closeMenu(true);
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-slate-800' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={triggerId}
          className={`absolute left-0 z-40 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } ${menuClassName}`.trim()}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-slate-400">No options available</div>
          ) : (
            options.map((option, index) => {
              const isSelected = index === selectedIndex;
              const isHighlighted = index === highlightedIndex;

              return (
                <button
                  key={option.value}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  disabled={option.disabled}
                  aria-selected={isSelected}
                  onMouseEnter={() => {
                    if (!option.disabled) {
                      setHighlightedIndex(index);
                    }
                  }}
                  onMouseDown={(event) => {
                    // Prevent premature blur before click completes
                    event.preventDefault();
                  }}
                  onClick={() => {
                    selectOption(option);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    isSelected
                      ? 'bg-slate-100 font-medium text-slate-900'
                      : isHighlighted
                        ? 'bg-slate-50 text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description && (
                      <span className="mt-0.5 block truncate text-xs font-normal text-slate-500">
                        {option.description}
                      </span>
                    )}
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-slate-900" aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
