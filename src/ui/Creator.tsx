import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { AVATAR_OPTIONS, DEFAULT_BOTTOM_SHAPE, DEFAULT_TOP_SHAPE } from '../core/names';
import type { AvatarLook, Catalog, Point } from '../core/sheets';
import { cleanName, NAME_MAX_LENGTH } from '../core/state';
import { DEFAULT_LOOK } from '../scene/avatar';
import { PanelButton } from './PanelButton';
import type { PanelControls } from './PanelFrame';

type Field = 'skin' | 'hairStyle' | 'hairColor' | 'accessory' | 'topShape' | 'top' | 'bottomShape' | 'bottom';
type Player = { name: string; look: AvatarLook };

const TURN_STEP = Math.PI / 4;
const RADIANS_PER_PIXEL = 0.01;

interface Row {
  field: Field;
  names: string;
}

interface Section {
  title: string;
  rows: Row[];
}

interface CreatorProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  initial: Player | null;
  onPreview: (look: AvatarLook) => void;
  onTurn: (angle: number) => void;
  onDone: (player: Player) => void;
  onCancel?: () => void;
}

const TABS = [
  { id: 'look', text: 'creator-tab-look' },
  { id: 'wear', text: 'creator-tab-wear' },
] as const;

const INNER_TABS = [
  { id: 'head', text: 'creator-inner-head' },
  { id: 'body', text: 'creator-inner-body' },
] as const;

const SECTIONS = {
  look: [
    { title: 'creator-skin', rows: [{ field: 'skin', names: 'skin' }] },
    { title: 'creator-hair-style', rows: [{ field: 'hairStyle', names: 'hair' }] },
    { title: 'creator-hair-color', rows: [{ field: 'hairColor', names: 'hair-color' }] },
  ],
  head: [{ title: 'creator-accessory', rows: [{ field: 'accessory', names: 'accessory' }] }],
  body: [
    {
      title: 'creator-top',
      rows: [
        { field: 'topShape', names: 'top' },
        { field: 'top', names: 'clothes-color' },
      ],
    },
    {
      title: 'creator-bottom',
      rows: [
        { field: 'bottomShape', names: 'bottom' },
        { field: 'bottom', names: 'clothes-color' },
      ],
    },
  ],
} satisfies Record<string, Section[]>;

interface OptionRowProps {
  texts: Catalog['texts'];
  row: Row;
  current: string;
  onPick: (option: string) => void;
}

function OptionRow({ texts, row, current, onPick }: OptionRowProps) {
  const options: readonly string[] = AVATAR_OPTIONS[row.field];
  const isSwatch = options[0].startsWith('#');
  const nameOf = (option: string) => texts[`${row.names}-${option.replace('#', '')}`];
  return (
    <>
      <div class="creator-row">
        {options.map((option) =>
          isSwatch ? (
            <PanelButton key={option} look="creator-swatch" isPressed={option === current} label={nameOf(option)} onTap={() => onPick(option)}>
              <span class="creator-dot" style={{ background: option }} />
            </PanelButton>
          ) : (
            <PanelButton key={option} look="creator-choice" isPressed={option === current} onTap={() => onPick(option)}>
              {nameOf(option)}
            </PanelButton>
          ),
        )}
      </div>
      {isSwatch && <p class="creator-colour-name">{nameOf(current)}</p>}
    </>
  );
}

const TurnIcon = () => (
  <svg class="creator-turn-icon" viewBox="0 0 24 24" aria-hidden="true">
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </svg>
);

/**
 * The panel where the player writes a name and chooses how the character looks. Every change of the look goes to `onPreview` while it stays a draft; "Fatto" hands name and look to `onDone`. Without `initial` it starts from the usual look and an empty name. Escape and B call `onCancel`, if there is one.
 * Dragging over the free part of the screen or pressing one of the two round buttons turns the character: `onTurn` gets the angle in radians, 0 facing the player. Arrows move the focus, Enter and A press the button that has it.
 */
export function Creator({ texts, controls, initial, onPreview, onTurn, onDone, onCancel }: CreatorProps) {
  const panel = useRef<HTMLDivElement>(null);
  const latestCancel = useRef(onCancel);
  latestCancel.current = onCancel;
  const facing = useRef(0);
  const dragFrom = useRef<number | null>(null);
  const [look, setLook] = useState<AvatarLook>(() => ({ topShape: DEFAULT_TOP_SHAPE, bottomShape: DEFAULT_BOTTOM_SHAPE, ...(initial?.look ?? DEFAULT_LOOK) }));
  const [name, setName] = useState(initial?.name ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('look');
  const [innerTab, setInnerTab] = useState<(typeof INNER_TABS)[number]['id']>('head');
  const sections: Section[] = tab === 'look' ? SECTIONS.look : SECTIONS[innerTab];

  function choose(field: Field, option: string): void {
    const next = { ...look, [field]: option } as AvatarLook;
    setLook(next);
    onPreview(next);
  }

  function turn(angle: number): void {
    facing.current = angle;
    onTurn(angle);
  }

  function startDrag(event: PointerEvent): void {
    if ((event.target as Element).closest('button')) return;
    dragFrom.current = event.clientX;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }

  function drag(event: PointerEvent): void {
    if (dragFrom.current === null) return;
    turn(facing.current + (event.clientX - dragFrom.current) * RADIANS_PER_PIXEL);
    dragFrom.current = event.clientX;
  }

  function moveFocus(shift: 1 | -1): void {
    const items = [...panel.current!.querySelectorAll<HTMLElement>('button, input')];
    const index = items.findIndex((item) => item === document.activeElement);
    items[index < 0 ? 0 : (index + shift + items.length) % items.length]?.focus();
  }

  function pressFocused(): void {
    const { activeElement } = document;
    if (activeElement instanceof HTMLButtonElement && panel.current!.contains(activeElement)) activeElement.click();
    else moveFocus(1);
  }

  useLayoutEffect(() => {
    panel.current!.querySelector('button')?.focus();
    let isHeld = true;
    return controls.connect({
      steer(direction: Point | null) {
        if (direction && !isHeld) moveFocus(direction.x + direction.z > 0 ? 1 : -1);
        isHeld = direction !== null;
      },
      confirm: pressFocused,
      cancel: () => latestCancel.current?.(),
    });
  }, [controls]);

  return (
    <>
      <div class="creator-stage" onPointerDown={startDrag} onPointerMove={drag} onPointerUp={() => (dragFrom.current = null)} onPointerCancel={() => (dragFrom.current = null)}>
        <PanelButton look="creator-turn creator-turn-left" label={texts['creator-turn-left']} onTap={() => turn(facing.current - TURN_STEP)}>
          <TurnIcon />
        </PanelButton>
        <PanelButton look="creator-turn creator-turn-right" label={texts['creator-turn-right']} onTap={() => turn(facing.current + TURN_STEP)}>
          <TurnIcon />
        </PanelButton>
      </div>
      <div ref={panel} class="creator-panel">
        <div class="creator-tabs">
          {TABS.map(({ id, text }) => (
            <PanelButton key={id} look="creator-tab" isPressed={tab === id} onTap={() => setTab(id)}>
              {texts[text]}
            </PanelButton>
          ))}
        </div>
        <div class="creator-content">
          {tab === 'wear' && (
            <div class="creator-inner-tabs">
              {INNER_TABS.map(({ id, text }) => (
                <PanelButton key={id} look="creator-tab" isPressed={innerTab === id} onTap={() => setInnerTab(id)}>
                  {texts[text]}
                </PanelButton>
              ))}
            </div>
          )}
          {sections.map(({ title, rows }) => (
            <section key={title} class="creator-section">
              <h3>{texts[title]}</h3>
              {rows.map((row) => (
                <OptionRow key={row.field} texts={texts} row={row} current={look[row.field] as string} onPick={(option) => choose(row.field, option)} />
              ))}
            </section>
          ))}
        </div>
        <div class="creator-bar">
          <input
            type="text"
            value={name}
            maxLength={NAME_MAX_LENGTH}
            placeholder={texts['creator-name']}
            aria-label={texts['creator-name']}
            autoComplete="off"
            spellcheck={false}
            onInput={(event) => setName(event.currentTarget.value)}
          />
          <PanelButton look="btn main creator-done" onTap={() => onDone({ name: cleanName(name), look })}>
            {texts['creator-done']}
          </PanelButton>
        </div>
      </div>
    </>
  );
}
