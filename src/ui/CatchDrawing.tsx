import type { JSX } from 'preact';
import type { CatchDrawingName } from '../core/sheets';

const DRAWINGS: Record<CatchDrawingName, JSX.Element> = {
  'pajama-fish': (
    <>
      <path d="M84 46c8-14 18-20 28-20-5 12-5 28 0 40-10 0-20-6-28-20z" fill="#8fd0ee" />
      <path d="M44 17c8-12 22-14 32-8-2 6-4 10-8 13z" fill="#6a48b8" />
      <path d="M50 76c4 8 12 10 20 8-1-6-4-9-8-11z" fill="#6a48b8" />
      <circle cx="54" cy="47" r="34" fill="#fff" />
      <g fill="#8fd0ee" stroke="none">
        <path d="M43 15.5q9 31 0 63l-9.5-5q8-27 0-53z" />
        <path d="M60 14q10 33 0 66l10-3q9-30 0-60z" />
        <path d="M80 26q6 21 0 42 8-9 8-21t-8-21z" />
      </g>
      <circle cx="54" cy="47" r="34" fill="none" />
      <path d="M58 50c8-4 15 0 15 7-7 4-14 1-15-7z" fill="#ffc629" />
      <path d="M31 42c3 4 9 4 12 0M25 58c4 4 9 4 12 1" fill="none" />
      <circle cx="42" cy="54" r="3.5" fill="#ffb3a0" stroke="none" />
    </>
  ),
  'sideways-crab': (
    <>
      <path d="M36 66l-15 5-6 11M43 74l-10 6-3 8M84 66l15 5 6 11M77 74l10 6 3 8" fill="none" />
      <path d="M34 52C22 50 17 42 20 33M86 52c12-2 17-10 14-19" fill="none" stroke-width="7" stroke="#23264d" />
      <path d="M34 52C22 50 17 42 20 33M86 52c12-2 17-10 14-19" fill="none" stroke-width="2.5" stroke="#ef4f3c" />
      <path d="M22 36C8 34 4 18 14 8l7 11L31 8c8 10 5 26-9 28z" fill="#ef4f3c" />
      <path d="M98 36c-14-2-17-18-9-28l10 11 7-11c10 10 6 26-8 28z" fill="#ef4f3c" />
      <path d="M50 42V29M70 42V29" fill="none" />
      <path d="M60 38c20 0 32 9 32 20S78 80 60 80 28 69 28 58s12-20 32-20z" fill="#ef4f3c" />
      <circle cx="50" cy="26" r="7" fill="#fff" />
      <circle cx="70" cy="26" r="7" fill="#fff" />
      <circle cx="52.5" cy="26" r="2.5" fill="#23264d" />
      <circle cx="72.5" cy="26" r="2.5" fill="#23264d" />
      <path d="M51 62c5 6 13 6 18 0" fill="none" />
      <circle cx="41" cy="60" r="4" fill="#ffc629" stroke="none" />
      <circle cx="79" cy="60" r="4" fill="#ffc629" stroke="none" />
    </>
  ),
  'music-tape': (
    <>
      <path d="M46 60c-6 14-26 6-28 16s14 12 18 4-6-12-12-6M70 60c4 16 22 6 30 14s-2 16-10 12-2-14 6-12" fill="none" />
      <path d="M22 8h76a7 7 0 0 1 7 7v42a7 7 0 0 1-7 7H22a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7z" fill="#16918d" />
      <path d="M25 16h70v30H25z" fill="#ffe08a" />
      <path d="M25 16h70v8H25z" fill="#ef4f3c" />
      <path d="M40 28h40a7 7 0 0 1 0 14H40a7 7 0 0 1 0-14z" fill="#6a48b8" />
      <circle cx="42" cy="35" r="5" fill="#fff" />
      <circle cx="78" cy="35" r="5" fill="#fff" />
      <path d="M54 35h12" stroke="#ffe08a" />
      <path d="M36 64l5-12h38l5 12z" fill="#ffc629" />
      <circle cx="50" cy="58.5" r="1.5" fill="#23264d" />
      <circle cx="70" cy="58.5" r="1.5" fill="#23264d" />
    </>
  ),
};

/**
 * The flat drawing of a catch or, with `isOutline`, only its dark silhouette, for what is still in the sea. It says nothing to a screen reader: the words are near it.
 */
export function CatchDrawing({ name, isOutline = false }: { name: CatchDrawingName; isOutline?: boolean }) {
  return (
    <svg class={isOutline ? 'catch-drawing outline' : 'catch-drawing'} viewBox="0 0 120 92" aria-hidden="true">
      {DRAWINGS[name]}
    </svg>
  );
}
