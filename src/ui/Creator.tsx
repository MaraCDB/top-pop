import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { AVATAR_OPTIONS, DEFAULT_OPTIONAL_LOOK, DEFAULT_PIECE, type Animal, type PiecePlace } from '../core/names';
import type { AvatarLook, Catalog, Point } from '../core/sheets';
import { cleanName, NAME_MAX_LENGTH } from '../core/state';
import { completeAnimals, pieceId } from '../core/tickets';
import { DEFAULT_LOOK } from '../scene/avatar';
import { PanelButton } from './PanelButton';
import type { PanelControls } from './PanelFrame';

type Field = 'skin' | 'hairStyle' | 'hairColor' | 'accessory' | 'topShape' | 'top' | 'bottomShape' | 'bottom' | 'headPiece' | 'bodyPiece' | 'backPiece';
type Player = { name: string; look: AvatarLook };

const TURN_STEP = Math.PI / 4;
const RADIANS_PER_PIXEL = 0.01;

interface Row {
  field: Field;
  names: string;
  place?: PiecePlace;
}

interface Section {
  title: string;
  rows: Row[];
}

interface CreatorProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  initial: Player | null;
  pieces: readonly string[];
  onPreview: (look: AvatarLook) => void;
  onTurn: (angle: number) => void;
  onDone: (player: Player) => void;
  onCancel?: () => void;
}

const TABS = [
  { id: 'body', text: 'creator-tab-body' },
  { id: 'clothes', text: 'creator-tab-clothes' },
  { id: 'accessories', text: 'creator-tab-accessories' },
  { id: 'costumes', text: 'creator-tab-costumes' },
] as const;

const TAB_ICONS = {
  body: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M6 9.5C7 5.5 9.5 3.5 12 3.5s5 2 6 6M9.5 9.5c1.2.8 3.8.8 5 0" />
      <path d="M9 13.2v.6M15 13.2v.6M10 16.5c1.2.8 2.8.8 4 0" />
    </>
  ),
  clothes: <path d="M8.5 3.5 3 6.5l2 4.2 2.2-1v10.8h9.6V9.7l2.2 1 2-4.2-5.5-3c-.5 1.6-1.9 2.5-3.5 2.5s-3-.9-3.5-2.5z" />,
  accessories: (
    <>
      <circle cx="6.8" cy="13.5" r="3.8" />
      <circle cx="17.2" cy="13.5" r="3.8" />
      <path d="M10.6 13.2c.9-.7 1.9-.7 2.8 0M3 13.2 2 9.5M21 13.2l1-3.7" />
    </>
  ),
  costumes: (
    <>
      <path d="M4.5 11 4 3.5 9.5 7c1.6-.4 3.4-.4 5 0L20 3.5 19.5 11c.3.8.5 1.7.5 2.5 0 4-3.6 7-8 7s-8-3-8-7c0-.8.2-1.7.5-2.5z" />
      <path d="M9 12v.6M15 12v.6M10.8 15h2.4L12 16.3zM12 16.5v1" />
    </>
  ),
} as const;

const SECTIONS = {
  body: [
    { title: 'creator-hair-style', rows: [{ field: 'hairStyle', names: 'hair' }] },
    { title: 'creator-hair-color', rows: [{ field: 'hairColor', names: 'hair-color' }] },
    { title: 'creator-skin', rows: [{ field: 'skin', names: 'skin' }] },
  ],
  clothes: [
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
    { title: 'creator-body-piece', rows: [{ field: 'bodyPiece', names: 'body-piece', place: 'body' }] },
  ],
  accessories: [
    { title: 'creator-accessory', rows: [{ field: 'accessory', names: 'accessory' }] },
    { title: 'creator-head-piece', rows: [{ field: 'headPiece', names: 'head-piece', place: 'head' }] },
    { title: 'creator-back-piece', rows: [{ field: 'backPiece', names: 'back-piece', place: 'back' }] },
  ],
} satisfies Record<string, Section[]>;

function optionsOf({ field, place }: Row, pieces: readonly string[]): readonly string[] {
  const options: readonly string[] = AVATAR_OPTIONS[field];
  return place ? options.filter((option) => option === DEFAULT_PIECE || pieces.includes(pieceId(option as Animal, place))) : options;
}

interface OptionRowProps {
  texts: Catalog['texts'];
  row: Row;
  options: readonly string[];
  current: string;
  onPick: (option: string) => void;
}

function OptionRow({ texts, row, options, current, onPick }: OptionRowProps) {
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
export function Creator({ texts, controls, initial, pieces, onPreview, onTurn, onDone, onCancel }: CreatorProps) {
  const panel = useRef<HTMLDivElement>(null);
  const latestCancel = useRef(onCancel);
  latestCancel.current = onCancel;
  const facing = useRef(0);
  const dragFrom = useRef<number | null>(null);
  const [look, setLook] = useState<AvatarLook>(() => ({ ...DEFAULT_OPTIONAL_LOOK, ...(initial?.look ?? DEFAULT_LOOK) }));
  const [name, setName] = useState(initial?.name ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('body');
  const animals = completeAnimals(pieces);
  const tabs = TABS.filter(({ id }) => id !== 'costumes' || animals.length > 0);

  function wear(changes: Partial<Record<Field, string>>): void {
    const next = { ...look, ...changes } as AvatarLook;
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
        <div class={tabs.length > 3 ? 'creator-tabs creator-tabs-stacked' : 'creator-tabs'}>
          {tabs.map(({ id, text }) => (
            <PanelButton key={id} look="creator-tab" isPressed={tab === id} onTap={() => setTab(id)}>
              <svg class="creator-tab-icon" viewBox="0 0 24 24" aria-hidden="true">
                {TAB_ICONS[id]}
              </svg>
              {texts[text]}
            </PanelButton>
          ))}
        </div>
        <div class="creator-content">
          {tab === 'costumes' ? (
            <div class="creator-row creator-costumes">
              {animals.map((animal) => (
                <PanelButton
                  key={animal}
                  look="creator-choice"
                  isPressed={look.headPiece === animal && look.bodyPiece === animal && look.backPiece === animal}
                  onTap={() => wear({ headPiece: animal, bodyPiece: animal, backPiece: animal })}
                >
                  {texts[`animal-${animal}`]}
                </PanelButton>
              ))}
            </div>
          ) : (
            SECTIONS[tab].map(({ title, rows }: Section) => {
              const shown = rows.map((row) => ({ row, options: optionsOf(row, pieces) })).filter(({ options }) => options.length > 1);
              return (
                shown.length > 0 && (
                  <section key={title} class="creator-section">
                    <h3>{texts[title]}</h3>
                    {shown.map(({ row, options }) => (
                      <OptionRow key={row.field} texts={texts} row={row} options={options} current={look[row.field] as string} onPick={(option) => wear({ [row.field]: option })} />
                    ))}
                  </section>
                )
              );
            })
          )}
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
