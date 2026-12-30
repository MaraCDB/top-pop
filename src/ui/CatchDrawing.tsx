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
  'giggle-puffer': (
    <>
      <path d="M76 47c8-13 18-18 30-18-6 11-6 25 0 36-12 0-22-5-30-18z" fill="#ef4f3c" />
      <path d="M76.5 58.8L82.3 67L72.3 65.5A29 29 0 0 1 70 68L72.3 77.8L63.7 72.6A29 29 0 0 1 60.6 74L59 83.9L52.9 75.9A29 29 0 0 1 49.6 76L44.3 84.6L41.8 74.8A29 29 0 0 1 38.6 73.7L30.5 79.6L31.9 69.6A29 29 0 0 1 29.3 67.4L19.6 69.7L24.6 61A29 29 0 0 1 23.2 58L13.2 56.5L21.2 50.4A29 29 0 0 1 21 47L12.4 41.8L22.1 39.2A29 29 0 0 1 23.2 36L17.1 28L27.1 29.2A29 29 0 0 1 29.3 26.6L26.8 16.9L35.6 21.8A29 29 0 0 1 38.6 20.3L39.9 10.4L46.2 18.3A29 29 0 0 1 49.6 18L54.6 9.3L57.4 19A29 29 0 0 1 60.6 20L68.6 13.8L67.5 23.8A29 29 0 0 1 70 26L79.7 23.4L74.9 32.2A29 29 0 0 1 76.5 35.2A29 29 0 0 1 76.5 58.8z" fill="#ffc629" />
      <path d="M26 62a28 28 0 0 0 48 0q-24 9-48 0z" fill="#ffe08a" stroke="none" />
      <path d="M32 38q5-8 10 0M52 38q5-8 10 0" fill="none" />
      <path d="M35 47h24c0 9-5 14-12 14s-12-5-12-14z" fill="#23264d" />
      <path d="M40 58q7-6 14 0-7 6-14 0z" fill="#ef4f3c" stroke="none" />
      <circle cx="29" cy="47" r="3.5" fill="#ffb3a0" stroke="none" />
      <circle cx="65" cy="47" r="3.5" fill="#ffb3a0" stroke="none" />
      <path d="M59 59c5-4 11-1 11 5-5 3-10 1-11-5z" fill="#ef4f3c" />
    </>
  ),
  'pocket-sardine': (
    <>
      <path d="M80 47l16-10q-4 10 0 20z" fill="#7f93b2" />
      <path d="M52 39q8-9 16-6l2 7z" fill="#7f93b2" />
      <path d="M24 48c10-12 40-13 60-1-20 12-50 13-60 1z" fill="#d9dde6" />
      <path d="M26 46c12-9 38-9 56 1-18-2-38-3-56-1z" fill="#8fd0ee" stroke="none" />
      <path d="M24 48c10-12 40-13 60-1-20 12-50 13-60 1z" fill="none" />
      <path d="M44 41q4 7 0 14" fill="none" />
      <path d="M52 50h2M60 50h2M68 49h2" fill="none" stroke="#7f93b2" />
      <circle cx="35" cy="45" r="4" fill="#fff" stroke-width="2" />
      <circle cx="34.5" cy="45" r="1.8" fill="#23264d" stroke="none" />
      <path d="M29 51q4 2 7 0" fill="none" stroke-width="2" />
    </>
  ),
  'carpet-sole': (
    <>
      <path d="M103 30h10M103 36h10M103 42h10M103 48h10M103 54h10M103 60h10M103 66h10" fill="none" />
      <path d="M28 28q6-22 12 0q6-22 12 0q6-22 12 0q6-22 12 0zM28 68q6 22 12 0q6 22 12 0q6 22 12 0q6 22 12 0z" fill="#6a48b8" />
      <path d="M82 42l20-15v42L82 54z" fill="#6a48b8" />
      <path d="M34 26h42c6 0 10 4 10 10v24c0 6-4 10-10 10H34C18 70 7 60 7 48s11-22 27-22z" fill="#ef4f3c" />
      <path d="M36 34h42v28H36c-12 0-20-6-20-14s8-14 20-14z" fill="#ffe08a" />
      <path d="M52 34l6 7-6 7 6 7-6 7M66 34l6 7-6 7 6 7-6 7" fill="none" stroke="#16918d" />
      <circle cx="27" cy="41" r="5" fill="#fff" />
      <circle cx="40" cy="41" r="5" fill="#fff" />
      <circle cx="28" cy="42" r="2" fill="#23264d" stroke="none" />
      <circle cx="41" cy="42" r="2" fill="#23264d" stroke="none" />
      <path d="M28 53q5 5 10 0" fill="none" />
    </>
  ),
  'waving-octopus': (
    <>
      <path d="M45 46C30 50 24 34 14 38S8 20 16 16M44 50C30 58 20 52 8 58M48 53C40 66 28 64 20 76M54 55C52 70 44 74 42 84M75 46C90 50 96 34 106 38S112 20 104 16M76 50C90 58 100 52 112 58M72 53C80 66 92 64 100 76M66 55C68 70 76 74 78 84" fill="none" stroke-width="11" />
      <path d="M45 46C30 50 24 34 14 38S8 20 16 16M44 50C30 58 20 52 8 58M48 53C40 66 28 64 20 76M54 55C52 70 44 74 42 84M75 46C90 50 96 34 106 38S112 20 104 16M76 50C90 58 100 52 112 58M72 53C80 66 92 64 100 76M66 55C68 70 76 74 78 84" fill="none" stroke="#6a48b8" stroke-width="5" />
      <path d="M60 8c15 0 24 10 24 24 0 13-8 24-24 24S36 45 36 32C36 18 45 8 60 8z" fill="#6a48b8" />
      <circle cx="51" cy="32" r="6.5" fill="#fff" />
      <circle cx="69" cy="32" r="6.5" fill="#fff" />
      <circle cx="52" cy="33" r="2.5" fill="#23264d" stroke="none" />
      <circle cx="68" cy="33" r="2.5" fill="#23264d" stroke="none" />
      <path d="M53 43q7 7 14 0" fill="none" />
      <circle cx="43" cy="41" r="3" fill="#ffb3a0" stroke="none" />
      <circle cx="77" cy="41" r="3" fill="#ffb3a0" stroke="none" />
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
  'floppy-disk': (
    <>
      <path d="M90 30C88 18 94 10 104 7M96 31c0-9 7-14 18-14" fill="none" />
      <path d="M84 56l-6 6M88 63l-6 6" fill="none" />
      <path d="M90 74l-12 3q0 6 3 10l10-4 7 5q5-5 4-11z" fill="#ef4f3c" />
      <path d="M72 38c8-10 24-12 34-2 11 11 9 32-6 42l-10-3c4-8 5-16-2-19-5-2-10 0-16 0z" fill="#ffb3a0" />
      <path d="M96 57l16-4M95 66l14 2" fill="none" />
      <circle cx="90" cy="41" r="5" fill="#fff" />
      <circle cx="91" cy="41" r="2" fill="#23264d" stroke="none" />
      <path d="M10 8h48l14 14v58a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="#2f6fd0" />
      <path d="M18 8h34v20H18z" fill="#d9dde6" />
      <path d="M39 12h7v12h-7z" fill="#2f6fd0" />
      <path d="M15 42h48v42H15z" fill="#fff" />
      <path d="M15 42h48v10H15z" fill="#ffc629" />
      <path d="M23 63h32M23 73h32" fill="none" stroke="#8fd0ee" />
    </>
  ),
  'phone-card': (
    <>
      <g transform="rotate(-6 60 44)">
        <path d="M16 14h60a10 10 0 0 0 15 11 10 10 0 0 0 19 12v29a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#ffe08a" />
        <circle cx="28" cy="29" r="7" fill="#ffc629" />
        <path d="M10 50q8-7 17 0t17 0 17 0 16 0 16 0 17 0v16a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#16918d" />
        <path d="M22 62q6-5 12 0t12 0M66 62q6-5 12 0t12 0" fill="none" stroke="#8fd0ee" />
        <path d="M42 48c-4-5-2-11 3-15 10-8 24-8 34 0 5 4 7 10 3 15l-9-2-2-7q-9-4-18 0l-2 7z" fill="#ef4f3c" />
      </g>
      <path d="M30 78c5 7 4 10 0 10s-5-3 0-10zM46 77c4 5 3 8 0 8s-4-3 0-8z" fill="#8fd0ee" />
    </>
  ),
  'lost-skate': (
    <>
      <circle cx="51" cy="73" r="8" fill="#d99f0c" />
      <circle cx="95" cy="73" r="8" fill="#d99f0c" />
      <circle cx="35" cy="76" r="9" fill="#ffc629" />
      <circle cx="79" cy="76" r="9" fill="#ffc629" />
      <circle cx="35" cy="77" r="2" fill="#23264d" />
      <circle cx="79" cy="77" r="2" fill="#23264d" />
      <path d="M28 10h34l3 24c4 8 12 10 24 12 9 2 13 6 14 12H27c0-14 4-34 1-48z" fill="#ef4f3c" />
      <path d="M27 9h36l2 12H28z" fill="#fff" />
      <path d="M87 45.7c9 1.3 15 5.3 16 12.3H85c-2-5-1-9 2-12.3z" fill="#fff" />
      <path d="M26 58h78v9H26z" fill="#16918d" />
      <path d="M50 29l14 2M51 37l16 2M56 46l15-1" fill="none" stroke="#ffe08a" />
      <path d="M66 30c10-10 16 4 24-4M68 38c10-4 12 4 22-2" fill="none" />
    </>
  ),
  'yo-yo': (
    <>
      <path d="M48 44C42 16 58 4 70 14s6 26-5 24 2-22 26-18" fill="none" />
      <circle cx="100" cy="21" r="9" fill="none" />
      <circle cx="58" cy="62" r="25" fill="#16918d" />
      <circle cx="36" cy="64" r="25" fill="#ef4f3c" />
      <circle cx="36" cy="64" r="17" fill="#ffc629" />
      <path d="M36 53l3.5 7 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1z" fill="#fff" />
    </>
  ),
  'pocket-game': (
    <>
      <path d="M60 15V5M50 16l-5-8M70 16l5-8" fill="none" />
      <path d="M18 30c0-20 26-20 26 0zM76 30c0-20 26-20 26 0z" fill="#6a48b8" />
      <path d="M22 24h76c12 0 16 12 16 32 0 18-4 28-14 28-8 0-10-8-18-8H38c-8 0-10 8-18 8C10 84 6 74 6 56c0-20 4-32 16-32z" fill="#ffc629" />
      <path d="M40 32h40a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6V38a6 6 0 0 1 6-6z" fill="#8fd65a" />
      <path d="M44 48h4v-4h16v4h4v-4h6v14h-6v-4h-4v4H48v-4h-4z" fill="#23264d" stroke="none" />
      <path d="M50 48h3v3h-3z" fill="#8fd65a" stroke="none" />
      <circle cx="20" cy="50" r="7" fill="#ef4f3c" />
      <circle cx="100" cy="42" r="4" fill="#fff" />
      <circle cx="100" cy="56" r="4" fill="#fff" />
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
