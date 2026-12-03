import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { useI18n } from '@/ui/context';
import { Icon } from '@/ui/icons/Icon';
import { MOBILE_QUERY, useMediaQuery } from '@/ui/use-media-query';

export type PanelSection = {
  id: string;
  title: string;
  summary?: ComponentChildren;
  content: ComponentChildren;
};

const TAB_KEYS: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => (index === last ? 0 : index + 1),
  ArrowLeft: (index, last) => (index === 0 ? last : index - 1),
  Home: () => 0,
  End: (_, last) => last,
};

type ControlPanelProps = {
  sections: readonly PanelSection[];
  initiallyOpen: readonly string[];
  initialTab: string;
  revealSection: string | undefined;
  drawerExpanded: boolean;
  onDrawerToggle: () => void;
};

export function ControlPanel({
  sections,
  initiallyOpen,
  initialTab,
  revealSection,
  drawerExpanded,
  onDrawerToggle,
}: ControlPanelProps) {
  const { m } = useI18n();
  const mobile = useMediaQuery(MOBILE_QUERY);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(initiallyOpen));
  const [active, setActive] = useState(initialTab);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!revealSection) return;
    setActive(revealSection);
    setOpen((current) => new Set(current).add(revealSection));
  }, [revealSection]);

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const move = TAB_KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    const target = move(index, sections.length - 1);
    const section = sections[target];
    if (!section) return;
    setActive(section.id);
    tabs.current[target]?.focus();
  };

  return (
    <aside
      id="gz-panel"
      class="gz-panel"
      aria-label={m.panel.label}
      data-drawer={drawerExpanded ? 'expanded' : 'collapsed'}
    >
      <div class="gz-drawer-top">
        <button
          type="button"
          class="gz-drawer-handle"
          aria-expanded={drawerExpanded ? 'true' : 'false'}
          aria-controls="gz-panel-sections"
          aria-label={drawerExpanded ? m.panel.collapse : m.panel.expand}
          onClick={onDrawerToggle}
        >
          <span aria-hidden="true" />
        </button>
        <div class="gz-tabs" role="tablist" aria-label={m.panel.tabs}>
          {sections.map((section, index) => (
            <button
              key={section.id}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              id={`gz-tab-${section.id}`}
              type="button"
              class="gz-tab"
              role="tab"
              aria-selected={active === section.id ? 'true' : 'false'}
              aria-controls={`gz-section-${section.id}`}
              tabIndex={active === section.id ? 0 : -1}
              onClick={() => setActive(section.id)}
              onKeyDown={(event) => onTabKey(event, index)}
            >
              {section.title}
            </button>
          ))}
        </div>
      </div>
      <div id="gz-panel-sections" class="gz-sections">
        {sections.map((section) => {
          const expanded = open.has(section.id);
          return (
            <div
              key={section.id}
              class="gz-section"
              data-expanded={expanded ? '' : undefined}
              data-active={active === section.id ? '' : undefined}
            >
              <h2 class="gz-section-heading">
                <button
                  type="button"
                  class="gz-section-toggle"
                  id={`gz-heading-${section.id}`}
                  aria-expanded={expanded ? 'true' : 'false'}
                  aria-controls={`gz-section-${section.id}`}
                  onClick={() => toggle(section.id)}
                >
                  <span class="gz-section-title">{section.title}</span>
                  {!expanded && section.summary && (
                    <span class="gz-section-summary">{section.summary}</span>
                  )}
                  <Icon name="chevronDown" size={18} class="gz-section-chevron" />
                </button>
              </h2>
              {mobile ? (
                <div
                  id={`gz-section-${section.id}`}
                  class="gz-section-body"
                  role="tabpanel"
                  aria-labelledby={`gz-tab-${section.id}`}
                >
                  {section.content}
                </div>
              ) : (
                <section
                  id={`gz-section-${section.id}`}
                  class="gz-section-body"
                  aria-labelledby={`gz-heading-${section.id}`}
                >
                  {section.content}
                </section>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
