import { useState } from 'react';
import { Drawer, useGetPuck } from '@puckeditor/core';
import { ChevronDown } from 'lucide-react';
import { BLOCK_CATEGORIES, toggleBlockCategory } from './block-categories.ts';

export function EditorBlockPanel() {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => new Set(['basic', 'sections', 'layout'])
  );
  const getPuck = useGetPuck();
  const getPermissions = getPuck().getPermissions;

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((current) => toggleBlockCategory(current, categoryId));
  };

  return (
    <section aria-label="Blocks" className="h-full overflow-y-auto bg-white text-slate-800">
      <Drawer>
        <div className="min-h-full">
          {BLOCK_CATEGORIES.map((category) => {
            const isExpanded = expandedCategories.has(category.id);
            const contentId = `editor-block-category-${category.id}`;

            return (
              <section key={category.id} className="border-b border-slate-200">
                <h2>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={contentId}
                    onClick={() => {
                      toggleCategory(category.id);
                    }}
                    className="flex min-h-9 w-full items-center justify-between bg-slate-50 px-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {category.label}
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h2>
                {isExpanded && (
                  <div id={contentId} className="px-1 pb-2 pt-1">
                    {category.items.length === 0 ? (
                      <p className="px-1 py-2 text-xs text-slate-500">No blocks available yet.</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        {category.items.map((item) => {
                          const ItemIcon = typeof item.icon === 'function' ? item.icon : undefined;
                          const customIcon = typeof item.icon === 'string' ? item.icon : undefined;
                          const isWideLayout = category.id === 'layout';
                          const id = `${category.id}-${item.name}`;

                          return (
                            <div key={id} className={isWideLayout ? 'col-span-2' : undefined}>
                              <Drawer.Item
                                id={id}
                                name={item.name}
                                label={item.label}
                                isDragDisabled={!getPermissions({ type: item.name }).insert}
                              >
                                {() => (
                                  <div
                                    className={`flex w-full flex-col items-center justify-center rounded-lg border border-slate-200 bg-white text-center transition-colors hover:border-slate-300 hover:bg-slate-50 ${
                                      isWideLayout
                                        ? 'min-h-[46px] gap-1 px-2 py-1.5'
                                        : 'min-h-[68px] gap-1 p-1.5'
                                    }`}
                                  >
                                    {customIcon ? (
                                      <img
                                        aria-hidden="true"
                                        src={customIcon}
                                        alt=""
                                        draggable={false}
                                        className={
                                          isWideLayout ? 'h-4 w-full object-contain' : 'h-5 w-5'
                                        }
                                      />
                                    ) : ItemIcon ? (
                                      <ItemIcon
                                        aria-hidden="true"
                                        className="h-5 w-5 text-slate-500"
                                        strokeWidth={1.75}
                                      />
                                    ) : null}
                                    <span className="text-[11px] font-medium leading-3.5 text-slate-700">
                                      {item.label}
                                    </span>
                                  </div>
                                )}
                              </Drawer.Item>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </Drawer>
    </section>
  );
}
