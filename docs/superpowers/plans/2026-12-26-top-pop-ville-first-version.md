# Top Pop Ville: piano di sviluppo della prima versione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Le caselle si spuntano solo nel file del repository, mai nella copia su Workspace.

**Goal:** pubblicare la prima versione di Top Pop Ville: città di partenza, bosco e spiaggia da srotolare, tre storie, finale comune, casa, album, pesca, stagioni e giornate speciali.

**Architecture:** un motore TypeScript legge schede JSON. La logica pura (`src/core`) non conosce né la pagina né il 3D; scena (`src/scene`, Three.js) e interfaccia (`src/ui`, Preact) leggono lo stato da un unico archivio (`src/app/game.ts`), che salva sul dispositivo. Un pezzo nuovo è una scheda nuova, verificata prima di ogni build.

**Tech Stack:** Node 22.24.0, Vite 8, TypeScript 6, Preact 11, Three.js 0.188, Vitest 4, ESLint 9, zod (solo in sviluppo), vite-plugin-pwa 2.

**Spec:** `docs/superpowers/specs/2026-12-26-top-pop-ville-design.md` (approvata il 26 dicembre 2026). In caso di dubbio vince la spec.

Stato: **approvato da Mara il 26 dicembre 2026**. Modificato il 27 dicembre 2026 con le sue decisioni: case degli amici viste da fuori, indizio della "A", joystick sul telefono, lavoro su `main`. Lo stesso giorno Mara le ha riviste e ha dato il sì alla F1. Alla chiusura della F1 sono cambiati i Task 7, 10, 11, 12, 16, 17, 20, 22, 23 e 30 (joystick a destra, lampioni, rotoli, pappagallino, armadio, balconata, vista telefono su PC, pulsante del Lab, fascia "gioco in sviluppo"): queste modifiche sono state riviste prima della F2, partita lo stesso giorno con il sì di Mara. Alla chiusura della F2, il 28 dicembre 2026, il testo dei Task 8-14, 15, 17, 19 e 23 è stato allineato a quello che esiste: queste modifiche vanno riviste prima della F3. Task: TOP-5, epica TOP-1.

## In breve, per Mara

Ogni fase finisce con una prova tua sul Pocophone. La fase dopo comincia solo con il tuo sì.

| Fase | Che cosa vedi e provi | Task |
|---|---|---|
| **F0** Velocità | Il mockup sul tuo Pocophone, con un contatore. Decide quanta grafica possiamo usare | 1 |
| **F1** Città | La città vera: ci giri in monopattino e a piedi, con il joystick sul telefono, e i progressi restano salvati | 2-7 |
| **F2** Nilo e il bosco | Una storia completa, dal primo segno allo srotolamento. Giorno e notte. Prova con un bambino di 7 anni | 8-14 |
| **F3** Ines e Teo | Videoteca, schermo intero e invito a installare, bosco completo, torretta con la vista | 14b-16 |
| **F4** Spiaggia e finale | La cassetta sulla tele di casa, la spiaggia, la pesca, il cinema sulla sabbia. Seconda prova di velocità | 17-19 |
| **F5** Schermate | Inizio con il tappeto da srotolare, personaggio, mappa, bacheca, console su PC, impostazioni | 20-22 |
| **F6** Cose da fare dopo | Casa da arredare, stagioni, sorprese del giorno, album, quattro giornate speciali | 23-26 |
| **F7** Uscita | Suoni, installazione, gioco senza rete, controlli finali, pubblicazione | 27-30 |
| **F8** Dopo l'uscita | Prova su iPhone | 31 |

**Quando servirà una tua risposta**

- F0: il sì per cominciare la F1. Modello del telefono e misure sono arrivati il 27 dicembre 2026.
- F2: l'aspetto del bosco e una prova con un bambino che non ha mai visto il gioco.
- F4 e F6: il sì agli elenchi di pesca, oggetti, sorprese e giornate, prima che vengano scritti nelle schede.
- F7: il sì a tutti i testi, il controllo del nome e il sì a pubblicare. Il repository è già pubblico, con il tuo sì del 26 dicembre 2026.

**Scelte del piano dove la spec lasciava libertà**

1. "Portami lì" è sempre presente sul biglietto della missione, non solo dopo il secondo hint: nessun bambino resta fermo.
2. Il fioraio si sposta di pochi metri per far passare la strada verso il rotolo della spiaggia, a ovest. Il bosco è a est, dov'era il rotolo del mockup.
3. Il rotolo "Il prossimo pezzo è ancora in lavorazione" compare in fondo a una strada nuova a nord, quando i due pezzi sono aperti.
4. La casa si visita già dalla F2: Mara ha chiesto di anticiparla (Task 12b). Ha già la balconata e l'armadio. L'armadio cambia il personaggio dalla F5 e la casa si arreda dalla F6.
5. I progressi stanno in `localStorage`, lo spazio semplice del browser: sono pochi dati.
6. Le case degli amici sono sette casette. Si vedono dalla F1 con le persiane chiuse; quelle di Nilo, Teo e Ines si aprono quando finisce la loro storia, le altre quattro restano vuote. Non si entra: gli interni arrivano con il primo aggiornamento.
7. Sul telefono ci si muove con un joystick virtuale, deciso da Mara il 27 dicembre 2026. Dettagli approvati lo stesso giorno, tranne il lato: dopo la prima prova Mara ha trovato scomodo il joystick a sinistra, quindi sta in basso a destra e il pulsante monopattino/a piedi in basso a sinistra (lato del joystick confermato da Mara dopo la prova sul telefono; posto del pulsante da confermare). Toccare un luogo, una persona o un segno porta ancora lì il personaggio, toccare la strada no; le frecce sullo schermo ci sono solo nella console su PC.
8. La balconata, costruita nel Task 12b, è una seconda zona piatta della casa, raggiunta toccando la scala, perché il movimento conosce un solo piano per zona. Il pappagallino sta su un ramo del bosco dalla fine del capitolo 2 alla fine del capitolo 3 di Teo.

## Global Constraints

Valgono per ogni task.

**Lavoro**

- Tutto il lavoro si fa su `main`, per decisione di Mara del 26 dicembre 2026. Il repository è pubblico: ogni push è online dopo circa 2 minuti su `https://lab.maramelchiori.it/top-pop/`.
- Prima il codice, poi i test, poi una sola esecuzione. Niente TDD: regola di Mara, prevale sulla skill.
- **Chiusura di ogni task**, in quest'ordine: `npx vitest related --run <file cambiati>` con i test nuovi (più `npx vitest run src/sheets` se è cambiato un JSON); `npm run lint`; `npm run typecheck`; `npm run build`; commit con il messaggio indicato. Atteso: zero errori.
- **Chiusura di ogni fase:** suite intera, lint, tipi e build con l'agente `gate-runner`; prova con l'agente `browser`; `docs/game-notes.md`, MEMORY.md e Archivist aggiornati; commento in inglese sulla storia della board; push; prova di Mara sul Pocophone e suo sì. Nessun push senza la suite intera verde.
- Misure per il browser: 390x844, 390x664, 375x553, 360x640, 844x390, 568x320, 1440x900. Il riquadro browser dell'app desktop rallenta le animazioni: lì non si misura la velocità.
- Revisione di sicurezza automatica per nome del giocatore, codice dei progressi incollato, service worker.
- Commit senza Claude come coautore. Nessun commento nel codice, salvo la documentazione delle funzioni pubbliche. Identificativi in inglese, testi del gioco in italiano.

**Strumenti**

- Node 22.24.0 in `.nvmrc` (`nvm use 22.24.0`): 22.10.0 fallisce con Vite 8 e Vitest 4. Prima installazione con `npx npm@11 install`. Python non c'è: usare node.
- Versioni esatte, senza `^`. dependencies: `preact` 11.3.0, `three` 0.188.0, `@fontsource/bagel-fat-one` 6.0.0, `@fontsource/lexend` 6.0.0, `workbox-precaching` 7.4.1. devDependencies: `vite` 8.4.6, `vitest` 4.1.12, `typescript` 6.0.3 (non 7: typescript-eslint non lo accetta), `typescript-eslint` 8.74.0, `eslint` e `@eslint/js` 9.39.5, `globals` 17.15.0, `@types/node` 24.19.4, `@types/three` 0.188.0, `tsx` 4.23.15, `jsdom` 29.1.1, `@preact/preset-vite` 2.10.6, `@testing-library/preact` 3.2.6, `zod` 4.6.7, `vite-plugin-pwa` 2.0.0.
- In Git Bash i comandi con `PUBLISH_BASE_PATH` vogliono davanti `MSYS_NO_PATHCONV=1`.
- Il Wi-Fi in http non è un contesto sicuro: niente service worker, appunti o `crypto.randomUUID`. Per provarli dal telefono: inoltro porta USB di Chrome (`chrome://inspect`) verso `localhost`.
- Il Lab esegue `publish.json` su Node 22 con `CI=true`, in 10 minuti al massimo, e non manda `Cache-Control`.

**Prodotto**

- Testi: massimo 140 caratteri per battuta, parole comuni, nelle schede e mai nel codice.
- Prima apertura sotto i 5 MB scaricati. Almeno 30 fotogrammi al secondo stabili sul Pocophone. Nessuna richiesta a siti esterni.
- Niente soldi veri, pubblicità, attese, account, tracciamento, punizioni, missioni ripetibili (salvo rigiocare una giornata dall'album).
- Nessuna informazione solo con il suono o solo con il colore. Si rispetta "riduci movimento".
- Nomi, personaggi e disegni originali. `reference/` resta fuori da git e non si copia. Mai abbreviare il nome in "Popville".
- Chiavi di salvataggio con prefisso `top-pop:` (dominio condiviso con gli altri giochi del Lab). Un identificativo pubblicato non cambia mai.
- Il codice del mockup non si copia in blocco: si riprendono valori, proporzioni e regole citati qui.

## Review Focus

Situazioni che la spec non nomina, dalla più probabile. Ognuna ha un test nel task indicato.

1. **Doppio tocco veloce** mentre cambia la schermata: il secondo tocco non preme un pulsante della schermata nuova (attesa di 400 ms). Task 7.
2. **Pagina chiusa a metà** di un capitolo o dello srotolamento: si riparte dallo stesso passo, e il pezzo risulta aperto. Task 8 e 12.
3. **Gioco aperto in due schede:** la scheda vecchia non cancella i progressi di quella nuova. Task 6.
4. **Ritorno dallo sfondo** dopo ore: la grafica può essere persa e la data cambiata. La città si ridisegna, stagione e sorpresa si aggiornano. Task 7 e 25.
5. **Codice dei progressi incollato** con spazi e a capo aggiunti dalla chat, oppure tagliato: i primi si ignorano, il secondo si rifiuta senza toccare i progressi. Task 28.

## Mappa dei file

| Cartella | Responsabilità |
|---|---|
| `src/app/` | avvio, archivio dello stato (`game.ts`), ciclo dei fotogrammi, caricamento delle schede (`catalog.ts`) |
| `src/core/` | logica pura: niente pagina, niente scena |
| `src/save/` | salvataggi, convalida, versioni vecchie, codice dei progressi |
| `src/scene/` | tutto il 3D, con le forme in `shapes/` |
| `src/ui/` | schermate e pannelli Preact, `use-tap-settle.ts`, CSS accanto al componente |
| `src/audio/` | effetti e musiche fatti con il codice |
| `src/sheets/` | `pieces/ places/ residents/ stories/ seasons/ days/ surprises/ catches/ items/ texts/`, un file `<id>.json` per scheda |
| `src/preview/` | anteprima per Mara, solo in sviluppo, assente da `dist` |
| `tools/` | controllo delle schede e di `dist`, testi da approvare, icone, versione, id pubblicati |

I test stanno accanto al file: `story.ts` e `story.test.ts`. Nei task la riga `Test:` dà solo il nome quando il test è accanto al suo file, il percorso intero negli altri casi.

## Tipi condivisi

Definiti nel Task 3 (schede) e nel Task 6 (stato). Tutti i task usano questi nomi.

```ts
type Time = 'day' | 'night';
type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
interface Point { x: number; z: number }
interface Spot extends Point { area: string }
interface Anchor extends Point { angle: 0 | 90 | 180 | 270 }
interface Condition { cityLevel?: number; stars?: Record<string, 1 | 2 | 3>; unrolled?: string }
interface Line { text: string; when?: { time?: Time; season?: SeasonId; day?: string; storyDone?: string; stars?: { resident: string; atLeast: 1 | 2 | 3 } } }
type Block = { radius: number } | { halfWidth: number; halfDepth: number };
interface SceneNode extends Point { id: string; shape: ShapeName; angle?: number; scale?: number; color?: SlotName; label?: string; variant?: string; block?: Block; lines?: Line[] }
interface Change { node: string; variant: string }
interface UnrollShow { pop: string[]; finish: 'birds' | 'wave' | 'gulls' }

interface PieceSheet { id: string; name: string; anchor: Anchor; outline: [number, number][]; streets: { id: string; points: [number, number][]; closed?: boolean }[]; nodes: SceneNode[]; opens: Condition; lockedLine: string; show?: UnrollShow; winterShow?: UnrollShow; tune?: string }
interface PlaceSheet { id: string; name: string; kind: 'room' | 'shop' | 'lookout' | 'closed' | 'soon'; at: Spot; door: Point; shape: ShapeName; opens: Condition; lockedLine?: string; lines: Line[]; interior?: { nodes: SceneNode[]; entry: Point; balcony?: { nodes: SceneNode[]; entry: Point } }; tune?: string; boardNote?: string }
interface ResidentSheet { id: string; name: string; look: AvatarLook; presence: Time | 'always'; home: string | null; at: Spot; onlyInStory?: boolean; lines: Line[]; boardNotes: Line[] }
interface StorySheet { id: string; kind: 'resident' | 'finale' | 'day'; leader: string; signObject: ShapeName; signAt?: Spot; chapters: Chapter[] }
interface Chapter { id: string; title: string; condition: Condition; time?: Time; cast?: string[]; steps: Step[]; changes: Change[]; rewards: string[] }
interface StepBase { id: string; goal: string; hints: [string, string]; guide: Spot; time?: Time; cast?: { resident: string; at: Spot }[] }
type Step = StepBase & (
  | { kind: 'talk'; resident: string; lines: string[] }
  | { kind: 'find'; object: string; shape: ShapeName; at: Spot; line: string }
  | { kind: 'deliver'; object: string; resident: string; lines: string[] }
  | { kind: 'choose'; resident: string; question: string; options: { id: string; text: string; reply: string; change?: Change }[] }
  | { kind: 'use'; node: string; line: string }
  | { kind: 'order'; prompt: string; pieces: { id: string; text: string }[] });

type Crown = 'green' | 'blossom' | 'autumn' | 'snow';
interface LightLook { sky: string; hemisphere: number; sun: number; sunColor: string }
interface LookLayer { palette?: Partial<Record<SlotName, string>>; glow?: Partial<Record<SlotName, number>>; variants?: Record<string, string>; crown?: Crown; shopWindow?: string; particles?: 'none' | 'petals' | 'leaves' | 'snow'; light?: Partial<LightLook> }
type Look = Required<Omit<LookLayer, 'palette' | 'glow' | 'light'>> & { palette: Record<SlotName, string>; glow: Record<SlotName, number>; light: LightLook };
interface SeasonSheet { id: SeasonId; layer: LookLayer }
interface DaySheet { id: string; name: string; date: string; firstDate: string; layer: LookLayer; story: string; boardNote: string }
interface SurpriseSheet { id: string; at: Spot; time: Time | 'always'; node: SceneNode; lines: string[]; sticker: string; item?: string; boardNote: string }
interface CatchSheet { id: string; name: string; shape: ShapeName; text: string }
interface ItemSheet { id: string; name: string; shape: ShapeName; footprint: { width: number; depth: number }; surface: 'floor' | 'wall'; earnedBy: { chapter: string } | { day: string } | { surprise: string } }

interface StoryProgress { done: string[]; step: string | null; hint: 1 | 2; choices: Record<string, string> }
interface PlacedItem { item: string; level: 'room' | 'balcony'; column: number; row: number; turn: 0 | 1 | 2 | 3 }
interface GameState {
  version: 1; revision: number;
  player: { name: string; look: AvatarLook } | null;
  time: Time; riding: boolean; where: Spot; unrolled: string[];
  stories: Record<string, StoryProgress>; followed: string | null; items: string[];
  home: { wall: SlotName; floor: SlotName; placed: PlacedItem[] };
  album: { stickers: string[]; catches: string[]; days: string[] }; albumDay: string | null;
  surprises: { today: { date: string; id: string; found: boolean } | null; seen: string[] };
  settings: { volume: number; muted: boolean; calm: boolean; largeText: boolean };
  installInvited: boolean;
}
```

- `ShapeName`, `SlotName` e `AvatarLook` nascono dagli elenchi di `src/core/names.ts` (Task 3).
- `Spot.area` è l'id di un pezzo (coordinate locali del pezzo), di un luogo con interno (coordinate della stanza) oppure `home-balcony` (coordinate della balconata).
- `cast` di un passo dice dove stanno gli abitanti durante quel passo; `cast` del capitolo dice solo chi c'è.
- `interior.balcony` c'è dal Task 12b; `PlacedItem.level` arriva con il Task 23. I salvataggi fatti prima hanno `home.placed` vuoto, quindi restano validi.
- L'id di un nodo è unico in tutto il catalogo. `variant: 'hidden'` è riservato: il nodo non si vede e non blocca.
- `Catalog` ha un campo per tipo di scheda (`pieces`, `places`, `residents`, `stories`, `seasons`, `days`, `surprises`, `catches`, `items`), ognuno `Record<id, scheda>`, più `texts: Record<string, string>` per le scritte dell'interfaccia.

**Identificativi della prima versione**

- Pezzi: `town`, `wood`, `beach`.
- Luoghi: `home`, `park`, `video-shop`, `tower`, `school`, `boat`, `pizzeria`, `newsstand`, `bakery`, `flower-shop`.
- Abitanti: `nilo`, `ines`, `teo`, `baker`, `pizza-maker`, `newsagent`, `florist`.
- Storie: `nilo`, `ines`, `teo`, `finale`, più una per giornata.

---

## F0. Velocità sul telefono vero

### Task 1: Contatore usa e getta e prova sul Pocophone

Chiude la casella aperta di TOP-3. Codice usa e getta: nessun test, nessuna build.

**Files:**
- Create: `mockup/fps.js`
- Modify: `mockup/serve.mjs` (voce `/fps.js` nella mappa `files`), `mockup/main.js` (riga 9 e fine file), `mockup/kit.js` (`part`), `mockup/city.js` (ciclo degli alberi), `docs/game-notes.md`

**Interfaces:**
- Produces: la tabella delle misure in `docs/game-notes.md` e il livello di partenza di `quality.ts` (Task 7).

- [ ] **Step 1: `watchFrames(renderer)` in `mockup/fps.js`,** attivo solo con `?fps`. Un proprio `requestAnimationFrame` raccoglie gli ultimi 3000 intervalli. Un riquadro in alto a sinistra mostra media, p95 e peggiore in ms, `renderer.info.render.calls` e `.triangles`, pixel ratio, scheda grafica (`WEBGL_debug_renderer_info`). Un tocco sul riquadro azzera la misura.
- [ ] **Step 2: interruttori nell'indirizzo.** `&shadows=off` spegne `renderer.shadowMap.enabled`; `&dpr=1` sostituisce il 2 in `Math.min(devicePixelRatio, 2)`; `&trees=30` sostituisce il 95 in `planted.length < 95`; `&outlines=off` salta la mesh del contorno in `part`.
- [ ] **Step 3: prova sul PC.** `node mockup/serve.mjs`, poi `http://localhost:4173/?fps&shadows=off&trees=30` con l'agente `browser`. Atteso: riquadro visibile, nessun errore in console, meno triangoli che con `?fps`. Commit: `chore: add a throwaway frame counter to the mockup`.
- [ ] **Step 4: telefono di prova.** Il Pocophone di Mara è un POCO M4 Pro 4G con Android 13 e Chrome 159.
- [ ] **Step 5: prova sul telefono,** su `https://lab.maramelchiori.it/top-pop/?fps`. Quattro misure, azzerando ogni volta: giro completo dell'anello in monopattino; mappa aperta; srotolamento dopo la missione di Nilo; dentro il parco.
- [ ] **Step 6: decidere.** Riuscita: p95 al massimo 34 ms in tutte e quattro. Altrimenti ripetere con gli interruttori nell'ordine della spec 6.5 (ombre, pixel, alberi, contorni) e fermarsi al primo insieme che basta. Se non basta nessuno, mostrare a Mara un aspetto più semplice prima del Task 2.
- [ ] **Step 7: risultati** (modello, tabella, decisione) in `docs/game-notes.md` e in un commento su TOP-3, poi spuntare la sua casella. Commit: `docs: record the speed test on the Pocophone`, poi **chiusura della fase F0**, senza suite: il progetto nasce nel Task 2.

**Esito sulle pause (27 dicembre 2026).** In due misure sul telefono, alle 0:43 e alle 0:44, l'intervallo peggiore è di circa 4,2 s. Nella prova nel browser del PC, anche con il processore rallentato di sei volte, mappa e parco non danno blocchi di secondi. L'unico intervallo di secondi è il caricamento della pagina, che `fps.js` conta: la città e gli oggetti nascono in un blocco solo. Sul telefono la causa resta ignota: probabilmente è il caricamento, ma non è provato. Rimedi: la città si costruisce a pezzi dietro una schermata di caricamento (Task 7) e il contatore parte a caricamento finito (Task 19).

---

## F1. La città

### Task 2: Progetto e controlli

**Files:**
- Create: `package.json`, `.nvmrc`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `src/app/fonts.css`, `src/test/setup.ts`, `tools/build/build-version.ts`
- Modify: `publish.json` (oggi pubblica la cartella `mockup`: da qui pubblica la build; il campo `card` resta com'è)
- Test: `App`, `build-version`

**Interfaces:**
- Produces: script `dev`, `build`, `preview`, `lint`, `typecheck`, `test`; costante globale `__APP_VERSION__`.

- [ ] **Step 1: preparare.** Restare su `main` e passare a Node 22.24.0.
- [ ] **Step 2: configurazione.** Riprendere da `../la-scatola-dei-giochi` i tre tsconfig, ESLint, `vite.config.ts`, `src/test/setup.ts` e `tools/build/build-version.ts`. Differenze: `tsconfig.node.json` ha `lib: ["ES2023", "DOM"]`, perché gli strumenti importano da `src/core`; ESLint ignora anche `mockup` e `reference`; `strict: true` ovunque. Script: `dev` = `vite --host`, `build` = `tsc -b && vite build`, `lint` = `eslint .`, `typecheck` = `tsc -b --noEmit`, `test` = `vitest run`. `base` = `process.env.PUBLISH_BASE_PATH ?? '/'`. In `publish.json` cambiano solo due campi: `"build": "npm ci && npm run build"` e `"output": "dist"`. Non copiare il file da `../la-scatola-dei-giochi`, che non ha `card`: senza `card` e `assets/logo-card.webp` Top Pop Ville sparisce dalla pagina iniziale del Lab.
- [ ] **Step 3: pagina minima.** `index.html` con `lang="it"`, titolo "Top Pop Ville", `viewport-fit=cover`. `App` mostra un `<h1>` "Top Pop Ville". `fonts.css` dichiara solo i file latin: Bagel Fat One 400 per titoli e insegne, Lexend 400 e 600 per i testi.
- [ ] **Step 4: test.** `getByRole('heading', { name: 'Top Pop Ville' })` esiste; `formatBuildVersion('abc1234\n', new Date('2027-01-02'))` vale `'abc1234 2027-01-02'`; con `null` comincia con `'dev '`.
- [ ] **Step 5: percorso di pubblicazione.** `MSYS_NO_PATHCONV=1 PUBLISH_BASE_PATH=/top-pop/ npm run build`. Atteso: in `dist/index.html` tutti gli indirizzi cominciano con `/top-pop/`; `git diff publish.json` non tocca `card`.
- [ ] **Step 6: chiusura.** `chore: set up the game project`

### Task 3: Schede, catalogo e controllo

**Files:**
- Create: `src/core/names.ts`, `src/core/schema.ts`, `src/core/sheets.ts`, `src/core/check-catalog.ts`, `src/app/catalog.ts`, `tools/check-sheets.ts`, `src/sheets/pieces/town.json`, `src/sheets/texts/interface.json`
- Test: `schema`, `check-catalog`, `src/sheets/sheets.test.ts`, `src/test/tiny-catalog.ts`

**Interfaces:**
- Produces: tutti i tipi delle schede da `src/core/sheets.ts`; `SHAPE_NAMES`, `SLOT_NAMES`, `AVATAR_OPTIONS` (`names.ts`, elenchi `as const`); `parseSheets(files: Record<string, unknown>): { catalog: Catalog; errors: string[] }`; `checkCatalog(catalog: Catalog, releasedIds?: string[]): string[]`; `loadCatalog(): Catalog`; `tinyCatalog(): Catalog` per i test (un pezzo, un luogo, un abitante, una storia di due passi).

- [ ] **Step 1: tipi.** `schema.ts` contiene gli schemi zod; `sheets.ts` esporta i tipi con `z.infer` e soli `import type`, così zod non entra nel gioco. `AvatarLook = { skin; hairStyle; hairColor; top; bottom; accessory }`, valori ammessi in `AVATAR_OPTIONS`: 5 pelli `#f6d3b8 #f0c19c #c98a5e #9a6240 #6b3f2a`; capelli `curly bob ponytail spiky`; colori capelli `#3a2420 #b7512c #f2c14e #16918d #c39bff`; vestiti `#ffc629 #ef4f3c #16918d #2f6fd0 #6a48b8 #ffffff`; accessorio `headphones glasses cap none`.
- [ ] **Step 2: caricamento.** `loadCatalog` usa `import.meta.glob('../sheets/**/*.json', { eager: true, import: 'default' })`: una scheda nuova non richiede codice. La cartella dà il tipo, il nome del file è uguale a `id`.
- [ ] **Step 3: `checkCatalog`** restituisce un messaggio in italiano per errore, con file e campo: id doppio o diverso dal nome del file; riferimento a scheda, nodo, forma o colore inesistente; testo vuoto o oltre 140 caratteri; luogo `room` o `lookout` senza interno; luogo `closed` senza `lockedLine`; passo senza i due hint; storia senza `signObject`; guida di un passo `find` a meno di 3 unità dall'oggetto; ricompensa il cui oggetto dice un'altra provenienza; id di `releasedIds` sparito. I numeri della prima versione (25 oggetti, 40 sorprese) non stanno qui, ma nei test sulle schede vere.
- [ ] **Step 4: strumento.** `tools/check-sheets.ts` legge i JSON dal disco, stampa gli errori ed esce con 1 se ce ne sono. Script `check:sheets`; `build` diventa `tsc -b && npm run check:sheets && vite build`.
- [ ] **Step 5: test.**

```ts
expect(checkCatalog(tinyCatalog())).toEqual([]);
expect(checkCatalog(withDuplicateNodeId)[0]).toContain('doppio');
expect(checkCatalog(withUnknownResident)[0]).toContain('nobody');
expect(checkCatalog(withLineOf(141))[0]).toContain('140');
expect(checkCatalog(withGuideAt(2.9))[0]).toContain('guide');
expect(checkCatalog(tinyCatalog(), ['pieces/gone'])[0]).toContain('pieces/gone');
expect(parseSheets({ 'pieces/a.json': { id: 'b' } }).errors).not.toEqual([]);
```

  `sheets.test.ts`: il catalogo vero ha zero errori.
- [ ] **Step 6: chiusura.** `feat: add the sheets, the catalog and their check`

### Task 4: Strade, percorsi e movimento

**Files:**
- Create: `src/core/geometry.ts`, `src/core/streets.ts`, `src/core/movement.ts`
- Modify: `src/core/check-catalog.ts`, `src/sheets/pieces/town.json` (strade e contorno)
- Test: `geometry`, `streets`, `movement`, `src/core/trips.test.ts`

**Interfaces:**
- Consumes: `PieceSheet`, `Point`, `Spot`, `Anchor`.
- Produces: `toWorld(anchor, point): Point`, `toLocal(anchor, point): Point`, `isInside(outline, point, scale?): boolean`; `sampleStreet(street, spacing): StreetPoint[]` (`{ x, z, tx, tz }`); `buildStreetGraph(pieces: PieceSheet[]): StreetGraph`; `findRoute(graph, from, to): Point[]`; `buildCityArea(catalog, unrolled: string[], variants: Record<string, string>): CityArea`; `buildRoomArea(place): RoomArea`; `createWalker(at: Point): Walker` (il viaggio comincia riempiendo `route`); `stepWalker(walker, input: { direction: Point | null; speed: number }, area: CityArea | RoomArea, dt): { walker: Walker; moved: number; ended: 'arrived' | 'stalled' | null }`.

```ts
interface StreetGraph { nodes: Point[]; links: { to: number; length: number }[][] }
interface CityArea { kind: 'city'; pieces: { anchor: Anchor; outline: [number, number][] }[]; obstacles: (Point & Block)[] }
interface RoomArea { kind: 'room'; obstacles: (Point & { radius: number })[] }
interface Walker { at: Point; route: Point[]; stall: { from: Point; seconds: number; nearest: number; sinceNearest: number } }
```

Regole ricavate dal mockup, da rispettare alla lettera:

- Curve Catmull-Rom centripete (`CatmullRomCurve3` di three, ammessa in `src/core`: è solo matematica). Nodi ogni 2 unità, collegati tra strade diverse sotto 1,6. Sotto 9 unità si va dritti. Punto intermedio raggiunto sotto 1,5; meta sotto 3. Percorso minimo con Dijkstra, solo sui pezzi aperti.
- Raggio del giocatore 0,7. Velocità in città 13 in monopattino e 7 a piedi, nelle stanze 8,5 e 4,5. `dt` al massimo 0,05.
- I rettangoli spingono fuori lungo l'asse con lo scarto minore, poi i cerchi. Poi si resta sul tappeto: si prova solo x, poi solo z, altrimenti si torna al punto di prima. Contorno ridotto a 0,96.
- Scivolamento attorno ai cerchi, nel verso del movimento:

```js
const side = dx * moveZ < dz * moveX ? -1 : 1, slide = (side * step * 0.7) / distance;
spot.x = item.x + (dx / distance) * limit - dz * slide;
spot.z = item.z + (dz / distance) * limit + dx * slide;
```

- Nelle stanze: solo ostacoli tondi, con il raggio che comprende già il giocatore; x tra -6,8 e 6,8, z tra 0,6 e 9,8; `deadEnd = z - radius < 0.6 && dz < 0`; `side = (deadEnd ? dx < 0 : dx * moveZ < dz * moveX) ? -1 : 1`.
- Il viaggio finisce con `stalled` se un passo sposta meno del 10% del voluto, se in 0,3 s lo spostamento netto è sotto il 15% di tempo per velocità, o se per 1 s la distanza minima dalla meta non migliora di 0,05. Servono tutte e tre; sotto 1 s si tagliano giri validi nelle stanze.
- Vicolo cieco già provato: spostare la meta sul bordo dell'ostacolo (420 viaggi infiniti su 4752).

- [ ] **Step 1: i tre moduli** e le strade in `town.json`. Anello, rotonda (centro -10,0, raggio 5,5) e strade interne: `mockup/city.js`, righe 13-24. In più: strada ovest `[-36,0] [-43,0] [-50,0]`, strada nord `[2,-20] [2,-33]`. Il contorno (riga 146) diventa dritto anche a ovest: `[-50,15] [-50,0] [-50,-15]` al posto di `[-51,13] [-48.5,-3] [-51,-18]`.
- [ ] **Step 2: estendere `checkCatalog`:** strada non collegata alle altre; porta, guida, oggetto o abitante irraggiungibile (simulazione con `stepWalker` dalla casa).
- [ ] **Step 3: test.**

```ts
expect(toWorld({ x: -50, z: 0, angle: 180 }, { x: 10, z: 3 })).toEqual({ x: -60, z: -3 });
expect(toLocal(anchor, toWorld(anchor, point))).toEqual(point);
expect(findRoute(graph, home, nearHome)).toHaveLength(1);
expect(findRoute(townOnly, home, park).every((point) => point.x <= 50)).toBe(true);
expect(checkCatalog(withDetachedStreet)[0]).toContain('strada');
```

  `trips.test.ts`: viaggi da ogni porta a ogni porta, più 300 punti a caso con seme fisso, in città e in una stanza con quattro ostacoli, a 60, 30 e 20 fotogrammi al secondo. Attesi: zero viaggi oltre `3 × lunghezza / velocità + 5` secondi; tutti quelli verso una porta finiscono con `arrived`.
- [ ] **Step 4: chiusura.** `feat: add streets, routes and movement`

### Task 5: Forme, colori e contorni

**Files:**
- Create: `src/scene/kit.ts`, `src/scene/bake.ts`, `src/scene/palette.ts`, `src/scene/shapes/{index,nature,buildings,street,toys,props}.ts`, `src/scene/sign-texture.ts`
- Test: `bake`, `palette`, `shapes`

**Interfaces:**
- Consumes: `SHAPE_NAMES`, `SLOT_NAMES`, `SceneNode`.
- Produces: `shapes: Record<ShapeName, ShapeBuilder>` con `type ShapeBuilder = (options: { color?: SlotName; label?: string; variant?: string; crown: Crown }) => Part[]`; `interface Part { geometry: BufferGeometry; slot: SlotName; outline: boolean }`; `bakeParts(parts: Part[]): { fill: BufferGeometry; outline: BufferGeometry }`; `createPalette(): Palette` con `interface Palette { material: MeshToonMaterial; apply(colors: Record<SlotName, string>, glow: Record<SlotName, number>): void }`; `outlineMaterial`.

- [ ] **Step 1: tavolozza.** Ogni vertice punta a una casella di una piccola texture (una per `SlotName`); una seconda texture dà la luce propria di finestre, lampioni e insegne. Stagione, giornata e notte cambiano solo le due texture. Colori di giorno: `mockup/city.js`, righe 4-6. Gradiente a tre toni 135/205/255.
- [ ] **Step 2: contorni.** Copia della geometria con vertici fusi, disegnata dal retro in `#23264d`, spessore 0,06-0,16 secondo la distanza della camera (`distanza × 0,0016`).
- [ ] **Step 3: forme di base:** alberi, pini, cespugli, fiori, colline, recinto, casetta con tetto e tenda, casa degli amici (`friend-house`: `closed` con persiane chiuse e cassetta della posta senza nome, `lived-in` con persiane aperte e `label` sulla cassetta), automobile, pala eolica, stella della rotonda, laghetto, campo da basket, lampione, panchina, bacheca, rotolo, e i quattro oggetti-luogo: televisore (casa), cestino della merenda (parco), videocassetta gigante (videoteca), torretta. Proporzioni in `mockup/city.js` e `mockup/kit.js`; disegni originali. Insegne: testo su canvas in Bagel Fat One.
- [ ] **Step 4: test.** Ogni `ShapeName` costruisce almeno una parte, senza `NaN`, sotto i 6000 triangoli; `bakeParts` conserva il numero di triangoli; `apply` cambia i pixel della casella giusta e non le altre; una casetta con `variant: 'hidden'` non produce parti; `friend-house` ha parti con il colore delle finestre solo in `lived-in`, quindi di notte si illuminano solo le case abitate.
- [ ] **Step 5: chiusura.** `feat: add the cartoon shapes and the colour palette`

### Task 6: Stato e salvataggi

**Files:**
- Create: `src/core/state.ts`, `src/app/game.ts`, `src/save/storage.ts`, `src/save/validate.ts`, `src/save/migrate.ts`, `src/save/fixtures/v1.json`
- Test: `storage`, `validate`, `game`

**Interfaces:**
- Consumes: `Catalog`.
- Produces: `GameState` e gli altri tipi dello stato; `newGame(): GameState`; `openStorage(): Storage | null`; `loadGame(storage): { status: 'empty' | 'ok' | 'unreadable'; state: GameState; canOverwrite: boolean }`; `saveGame(storage, state): 'saved' | 'stale' | 'failed'`; `readState(value: unknown): GameState | null` (migra e valida); `createGame(catalog, storage, now: () => Date): Game` con

```ts
interface Game {
  readonly catalog: Catalog; readonly state: GameState; readonly saveStatus: 'saved' | 'stale' | 'failed';
  now(): Date;
  change(update: (state: GameState) => GameState): void;
  subscribe(listener: () => void): () => void;
}
```

- [ ] **Step 1: stato iniziale.** `newGame()`: `time: 'day'`, `riding: true`, `where: { area: 'town', x: -22, z: 0.6 }`, `player: null`, volume 0,7, il resto vuoto. `settings.calm` parte da `prefers-reduced-motion`.
- [ ] **Step 2: salvataggio.** Chiavi `top-pop:save` e `top-pop:broken-<ms>`. Si salva a ogni `change`; la posizione al massimo ogni 5 s e quando la pagina va in sfondo (`visibilitychange`). Un salvataggio illeggibile si copia nella chiave `broken` e si ricomincia; se la copia non riesce non si sovrascrive (schema di `../la-scatola-dei-giochi/src/data/storage.ts`).
- [ ] **Step 3: due schede.** `revision` cresce a ogni salvataggio. Se quella sul dispositivo è più alta di quella letta, `saveGame` risponde `'stale'` e non scrive; l'interfaccia mostra "Il gioco è aperto in un'altra scheda" con il pulsante "Continua qui", che rilegge i progressi.
- [ ] **Step 4: lettura.** `readState` accetta ogni versione da 1 in poi, conserva nel salvataggio gli id sconosciuti ma non li usa, riporta ai valori iniziali solo le impostazioni rotte. Una versione più alta di quella nota dà `null`.
- [ ] **Step 5: test.**

```ts
expect(loadGame(emptyStorage).status).toBe('empty');
expect(loadGame(storageWith(v1)).state).toEqual(v1);
expect(loadGame(storageWith('{oops')).status).toBe('unreadable');
expect(brokenCopies(storage)).toEqual(['{oops']);
expect(saveGame(storage, secondTabState)).toBe('saved');
expect(saveGame(storage, firstTabState)).toBe('stale');
expect(loadGame(storage).state.items).toEqual(secondTabState.items);
expect(saveGame(fullStorage, state)).toBe('failed');
```

- [ ] **Step 6: chiusura.** `feat: add the game state and safe saves`

### Task 7: La città che si gira

**Files:**
- Create: `src/scene/{world,city,avatar,camera,lights,traffic,pick,quality}.ts`, `src/app/loop.ts`, `src/app/device.ts`, `src/core/joystick.ts`, `src/ui/{Hud,Joystick,LoadingScreen,StaleNotice}.tsx`, `src/ui/use-tap-settle.ts`, `src/sheets/places/{home,park,video-shop,school,pizzeria,newsstand,bakery,flower-shop}.json`
- Modify: `src/app/App.tsx`, `src/sheets/pieces/town.json`
- Test: `world`, `quality`, `camera`, `traffic`, `use-tap-settle`, `joystick`, `Joystick`, `Hud`, `LoadingScreen`

**Interfaces:**
- Consumes: Task 3-6.
- Produces: `createWorld(canvas, game, quality, onProgress: (done: number, total: number) => void): Promise<World>`; `World` ha `goTo(spot: Spot): void`, `steer(direction: Point | null): void`, `enter(place: string): void`, `leave(): void`, `unroll(piece: string): Promise<void>`, `setView(view: 'city' | 'map' | 'place' | 'creator' | 'home'): void`, `project(spot: Spot, height: number): { left: number; top: number; visible: boolean }`, `frame(ms: number): void`, `resize(): void`, `dispose(): void`, `on(listener: (event: WorldEvent) => void): () => void`; `type WorldEvent = { type: 'arrived' | 'tapped'; target: Target }`, `type Target = { kind: 'place' | 'resident' | 'node' | 'roll' | 'object' | 'surprise'; id: string }`; `Quality = { pixelRatio: number; shadows: 'static' | 'drawn'; trees: number; outlines: 'all' | 'near' | 'none' }`; `useTapSettle(view: string): (handler: () => void) => () => void`; `readJoystick(offset: Point, radius: number): { direction: Point | null; knob: Point }`; `hasTouch(): boolean` in `src/app/device.ts`.

- [ ] **Step 1: disporre la città.** Casa (-25,-7.5), parco (13,-5.5), scuola (-13.5,-13.5), videoteca (6.5,12), pizzeria (25,-12), edicola (6,-14), forno (-29.5,8.5), fioraio (-44,8.5). Tipo: `soon` la scuola, `shop` i quattro negozi; casa, parco e videoteca sono `closed` con una `lockedLine` finché non ricevono l'interno (Task 17, 11 e 15). Torretta e barca nascono con i loro pezzi (Task 16 e 17). Piazza con bacheca, centro (3,7.2), 6x4. Prato al posto della discoteca (-21,14). Case degli amici: nodi `friend-house` larghi 4,4 e profondi 3,4, tutti `closed`: `house-1` (14,-14.5) di Nilo, `house-2` (16,14) di Ines, `house-3` (44,10) di Teo, `house-4` (22,14), `house-5` (-24,-14.6), `house-6` (-42.5,-20) e `house-7` (42.5,-23) vuote. `house-2` e `house-4` stanno sul prato del luna park; le altre sono le casette senza nome del mockup. Gli id non dicono di chi è la casa. Frase libera: "Persiane chiuse. Chissà chi verrà ad abitare qui." Collina (-6,-29) spostata a x = -8 per la strada nord. Gli alberi sono nodi della scheda, scritti una volta con un seme fisso.
- [ ] **Step 2: scena.** Strade larghe 5,4, tappeto spesso 2, pixel ratio al massimo 2. Camera con campo 32, inquadrature di `mockup/main.js` righe 814-830. Personaggio in scala 0,72. Ombre 2048 calcolate solo quando la città cambia; sotto persone e automobili un'ombra disegnata. Due automobili sull'anello, che si fermano a 3,4 unità dal giocatore. Il tempo viene dal `requestAnimationFrame`, non da `Clock`.
  La città si costruisce a pezzi (suolo e strade, edifici, alberi, oggetti): dopo circa 12 ms di lavoro `createWorld` lascia passare un fotogramma e poi riprende. Intanto `LoadingScreen` mostra il nome del gioco e una barra che avanza con `onProgress`. Sparisce dopo il primo disegno completo, che prepara anche gli shader. Così il telefono non resta bloccato per secondi su una pagina ferma.
- [ ] **Step 3: comandi.** Ovunque: tocco su un luogo o una persona per andarci; pulsante monopattino/a piedi. Oltre 10 px è un trascinamento, non un tocco. Su PC: anche tocco sulla strada, frecce della tastiera, Invio = A, Esc = B.
  Sugli schermi a tocco (`hasTouch`, da `pointer: coarse`): `Joystick` in basso a destra, dentro le aree sicure, base di 112 px; pulsante monopattino/a piedi in basso a sinistra. `readJoystick` trasforma lo spostamento del dito dal centro in una direzione di lunghezza 1 (destra = x, basso = z), qualunque angolo; sotto il 20% del raggio dà `null`; `knob` non esce dal raggio, ma il dito può uscire e continua a guidare. La velocità è sempre quella piena. La direzione va a `World.steer`, la stessa strada delle frecce, e da lì a `stepWalker` (Task 4). Muovere il joystick annulla il viaggio in corso. `Joystick` segue un solo dito con `setPointerCapture` e `touch-action: none`: l'altra mano può premere i pulsanti. Al rilascio, con `pointercancel`, con la pagina in sfondo o quando sparisce, la direzione torna `null`.
- [ ] **Step 4: qualità.** `quality.ts` parte dal livello deciso nel Task 1. `lowerQuality(quality): Quality` segue l'ordine: ombre, pixel, alberi, contorni. Scatta se la media supera 34 ms per 3 s, mai durante uno srotolamento.
- [ ] **Step 5: ritorno dallo sfondo.** Su `webglcontextlost` si blocca il ciclo, su `webglcontextrestored` la scena si ricostruisce dallo stato, sempre a pezzi e dietro `LoadingScreen`.
- [ ] **Step 6: test.** `lowerQuality` applicata quattro volte dà la sequenza attesa, poi resta ferma; camera dentro i limiti a 390x844 e 844x390; automobile ferma davanti al giocatore; `town.json` ha sette `friend-house`, tutte `closed`, e nessuna tocca una strada o un altro ostacolo; con `useTapSettle` un tocco a 399 ms dal cambio di vista non fa nulla, a 400 ms sì. `readJoystick`: al centro e al 19% del raggio `direction` è `null`; in diagonale e oltre il raggio ha lunghezza 1 e `knob` resta sul bordo. `Joystick`: un secondo dito non cambia la direzione; `pointerup`, `pointercancel` e la rimozione dalla pagina mandano `null`. `createWorld` lascia passare almeno un fotogramma tra un pezzo e l'altro e `onProgress` arriva a `total` una volta sola; `LoadingScreen` sparisce solo dopo il primo disegno.
- [ ] **Step 7: agente `browser`:** girare con il joystick a 390x844 e 844x390, e con tocco e frecce a 1440x900; sul telefono un tocco sulla strada non sposta il personaggio; ricaricare e ritrovarsi nello stesso posto; forzare la perdita della grafica con `WEBGL_lose_context` e vedere la città tornare. Zero errori in console.
- [ ] **Step 8: chiusura.** `feat: add the city to drive around`, poi **chiusura della fase F1**.

---

## F2. Nilo e il bosco che si srotola

Ordine seguito: frasi alle porte chiuse (11a), 8, 10, 11, 9, 12, 12b, 13, 14. Il Task 12b è la casa, anticipata dal Task 17 su richiesta di Mara.

### Task 8: Motore delle storie

**Files:**
- Create: `src/core/rules.ts`, `src/core/story.ts`, `src/core/playthrough.ts`
- Modify: `src/core/check-catalog.ts`, `src/app/game.ts`
- Test: `rules`, `story`, `playthrough`

**Interfaces:**
- Consumes: `GameState`, `Catalog`, `Step`, `Condition`.
- Produces:

```ts
starsOf(state, catalog, resident: string): 0 | 1 | 2 | 3
cityLevel(state, catalog): number
isMet(state, catalog, condition: Condition): boolean
nextHelp(state, catalog, condition: Condition): { resident: string } | { roll: string } | null
availableChapter(state, catalog, story: string): Chapter | null
currentStep(state, catalog, story: string): Step | null
requiredTime(state, catalog, story: string): Time | null
helpTarget(state, catalog, story: string): { time: Time | null; spot: Spot } | null
advanceStory(state, catalog, action: StoryAction): { state: GameState; events: GameEvent[] }
rollStatus(state, catalog, piece: string): 'locked' | 'ready' | 'open'
unrollPiece(state, catalog, piece: string): GameState
activeChanges(state, catalog): Change[]
playUntil(catalog, state, target: { story: string; chapter: string; step?: string }): GameState
allOrders(catalog): { story: string; chapter: string }[][]

type StoryAction =
  | { type: 'start' | 'follow' | 'moreHelp'; story: string }
  | { type: 'talk' | 'give'; resident: string }
  | { type: 'take'; object: string } | { type: 'use'; node: string }
  | { type: 'choose'; option: string } | { type: 'order'; pieces: string[] };
type GameEvent =
  | { type: 'chapterStarted' | 'stepDone' | 'chapterDone' | 'storyDone'; story: string; id: string }
  | { type: 'reward'; item: string } | { type: 'wrongOrder'; story: string } | { type: 'rollReady'; piece: string };
```

- `Game` guadagna `story(action: StoryAction): void` e `onEvent(listener: (event: GameEvent) => void): () => void`.

- [ ] **Step 1: regole.** `cityLevel` conta solo i capitoli delle storie `resident`. `nextHelp` risale la catena: per il capitolo 3 di Ines risponde Nilo finché il bosco non è pronto, poi il rotolo del bosco, poi Teo.
- [ ] **Step 2: passi.** `start` imposta passo, storia seguita e ora richiesta. Entrare in un passo con un'ora diversa la cambia. `requiredTime` = ora del passo, poi del capitolo, poi presenza dell'abitante del passo (`null` se sempre). Un'azione che non serve a nessuna storia aperta non cambia nulla; se serve a più di una vince quella seguita. L'ordine sbagliato dà `wrongOrder` e si riprova. Ogni scelta porta avanti.
- [ ] **Step 3: fine capitolo.** Aggiunge il capitolo a `done` e gli oggetti a `items` una volta sola, azzera passo e hint. Se un passo salvato non esiste più nella scheda, si riparte dal primo del capitolo.
- [ ] **Step 4: estendere `checkCatalog`** con `allOrders`: ogni ordine permesso arriva in fondo a tutte le storie; altrimenti il messaggio nomina storia e passo bloccati.
- [ ] **Step 5: test.**

```ts
expect(cityLevel(finaleDone, catalog)).toBe(cityLevel(beforeFinale, catalog));
expect(nextHelp(start, catalog, { stars: { teo: 3 } })).toEqual({ resident: 'nilo' });
expect(nextHelp(niloDone, catalog, { stars: { teo: 3 } })).toEqual({ roll: 'wood' });
expect(nextHelp(woodOpen, catalog, { stars: { teo: 3 } })).toEqual({ resident: 'teo' });
expect(advanceStory(state, catalog, wrongOrder).state).toEqual(state);
expect(currentStep(readState(JSON.parse(JSON.stringify(midChapter)))!, catalog, 'nilo')).toEqual(currentStep(midChapter, catalog, 'nilo'));
expect(itemsAfterReplay.filter((item) => item === 'ice-cream-lamp')).toHaveLength(1);
```

  Catalogo di prova con le tre storie ridotte a un passo per capitolo: `allOrders`, che scioglie ogni rotolo appena è pronto e lascia fuori finale e giornate, dà esattamente 21 ordini, tutti completi. Seconda prova: prima di ogni passo si mette l'ora sbagliata e si usa `helpTarget`; i 21 ordini finiscono lo stesso.
- [ ] **Step 6: chiusura.** `feat: add the story engine`

### Task 9: Segni, hint e biglietto della missione

**Files:**
- Create: `src/core/signs.ts`, `src/core/hints.ts`, `src/ui/{Signs,MissionNote,TalkPanel,ChoicePanel,OrderPanel}.tsx`
- Modify: `src/app/App.tsx`, `src/scene/world.ts`
- Test: `signs`, `hints`, `MissionNote`, `TalkPanel`, `OrderPanel`

**Interfaces:**
- Consumes: Task 8, `World.project`.
- Produces: `visibleSigns(state, catalog): Sign[]` con `Sign = { story: string; object: ShapeName; spot: Spot; isFollowed: boolean; needs: Time | null }`; `HINT_DELAY_SECONDS = 60`; `createHintClock(): { tick(dt: number, isPlaying: boolean): boolean; reset(): void }`; `missionNotes(state, catalog): { story; resident; title; goal; hint; isFollowed }[]`.

- [ ] **Step 1: segni.** Uno per ogni storia con un capitolo da cominciare o un abitante che aspetta (passi `talk`, `deliver`, `choose`). Posizione: `signAt`, poi casa dell'abitante, poi l'abitante. Durante `find`, `use` o `order` non c'è segno: non indica mai un oggetto da cercare. `needs` è l'ora mancante, mostrata con un piccolo sole o una piccola luna.
  Quando il nastro di un rotolo è pronto, sul rotolo c'è un segno, finché non lo si scioglie; se nessuna storia è seguita, è il rotolo quello seguito.
- [ ] **Step 2: tocco sul segno.** Il personaggio ci va, anche sul telefono. Il viaggio porta alla guida del passo, non sotto il segno. Che cosa succede quando si tocca o si usa qualcosa sta in `src/app/interactions.ts`. Con un pannello aperto il joystick sparisce e il personaggio si ferma. Se manca l'ora giusta, un pannello la propone ("Qui di notte non c'è nessuno. Facciamo giorno?") con "Sì" e "Non ora".
- [ ] **Step 3: hint.** Il primo arriva con il passo; il secondo dopo 60 secondi di gioco vero (fermi con un pannello aperto o la pagina in sfondo). Resta visibile cambiando luogo.
- [ ] **Step 4: biglietto.** Pulsante sempre presente. Elenca le storie aperte, dice chi aiutare quando una aspetta (`nextHelp`), permette di seguirne un'altra. "Portami lì" usa `helpTarget`: cambia l'ora se serve e porta alla guida del passo.
- [ ] **Step 5: test.** A un passo `find`, `visibleSigns` è vuoto per quella storia; con due storie aperte una sola ha `isFollowed`; il capitolo 3 di Ines senza Teo non ha segno e il biglietto nomina chi aiutare; `tick` risponde `true` a 60 s e mai con `isPlaying` falso; "Portami lì" su Nilo di notte porta l'ora a `day`; `OrderPanel` funziona con soli tocchi e da tastiera; aprire `TalkPanel` toglie il joystick e la direzione torna `null`.
- [ ] **Step 6: chiusura.** `feat: add story signs, hints and the mission note`

### Task 10: Aspetto a strati, giorno e notte

**Files:**
- Create: `src/core/look.ts`, `src/core/calendar.ts`, `src/sheets/seasons/{spring,summer,autumn,winter}.json`, `src/ui/ClockButton.tsx`
- Modify: `src/scene/{city,lights,palette,world}.ts`, `src/sheets/pieces/town.json`
- Test: `look`, `calendar`, `ClockButton`, `src/sheets/town.test.ts`

**Interfaces:**
- Consumes: `activeChanges`, `LookLayer`.
- Produces: `seasonOf(date: Date): SeasonId`; `dayKey(date: Date): string` (`YYYY-MM-DD`, ora locale); `layersFor(state, catalog, date: Date): LookLayer[]`; `resolveLook(layers: LookLayer[]): Look`; `isPresent(resident: ResidentSheet, state, catalog): boolean` e `residentSpot`, tutti e due in `src/core/story.ts`; `World.applyLook(look: Look): void`.

- [ ] **Step 1: strati** nell'ordine base, stagione, giornata, cambiamenti permanenti, ora. Vince l'ultimo, campo per campo.
- [ ] **Step 2: stagioni.** Inizio il 21 marzo, 21 giugno, 23 settembre e 21 dicembre. Qui le schede contengono solo la tavolozza; il resto è del Task 24. Prato: primavera `#8fd65a`, estate `#7ccf4f`, autunno `#c9b458`, inverno `#eef4f7`.
- [ ] **Step 3: notte.** Cielo da `#bfe6ee` a `#27305f`, luce diffusa da 1,7 a 0,9, sole da 1,9 a 0,5 con colore `#a9b8ff`. Finestre, lampioni e insegne si accendono con la texture della luce; sotto i lampioni un alone disegnato. Nessuna luce puntiforme. Nella scheda della città i lampioni non ci sono ancora: aggiungerli a `town.json` con la forma `street-lamp`, lungo i marciapiedi, senza toccare strade, porte e altri ostacoli. Un lampione sta attaccato a un altro ostacolo oppure ad almeno 1,5 unità, altrimenti il personaggio si incastra. Dopo, `town.test.ts` e `trips.test.ts` restano verdi.
- [ ] **Step 4: orologio.** Pulsante a forma di orologio digitale, sempre visibile in città tranne durante un dialogo, etichetta "È giorno. Passa alla notte" e viceversa.
- [ ] **Step 5: presenza.** Nilo e negozianti di giorno, Teo di notte, Ines sempre; chi è nel `cast` del capitolo in corso c'è comunque; `onlyInStory` solo quando un passo o un `cast` lo nomina.
- [ ] **Step 6: test.** `seasonOf` ai confini: 20 e 21 marzo, 20 e 21 giugno, 22 e 23 settembre, 20 e 21 dicembre, 1 gennaio; `resolveLook` con una giornata e un cambiamento sullo stesso nodo tiene il cambiamento; la notte vince sulla luce della stagione; nel finale ci sono tutti.
- [ ] **Step 7: chiusura.** `feat: add look layers with day and night`

### Task 11: Luoghi in cui si entra e negozi

**Files:**
- Create: `src/scene/place-view.ts`, `src/core/lines.ts`, `src/ui/Curtain.tsx`, `src/sheets/residents/{nilo,baker,pizza-maker,newsagent,florist}.json`
- Modify: `src/sheets/places/*.json`, `src/sheets/texts/interface.json`, `src/scene/{world,camera}.ts`, `src/core/spots.ts`, `src/ui/Hud.tsx`, `src/app/App.tsx`
- Test: `lines`, `place-view`, `spots`, `Hud`, `App`

**Interfaces:**
- Consumes: `isPresent`, `buildRoomArea`, `dayKey`.
- Produces: `pickLine(lines: Line[], state, catalog, date: Date): string`; `createPlaceView(place: PlaceSheet): PlaceView` con `open(): void`, `close(): void`, `setLook(look: Look): void`.

- [ ] **Step 1: apertura.** L'oggetto anni 90 sta chiuso, la facciata si abbassa e diventa il pavimento, poi salgono gli arredi. Stanza 16 x 11, profondità 4 più il pavimento. Con movimento ridotto è immediata.
  Prima di aggiungere il primo interno, correggere la ripartenza: `findSafeSpot` (`src/core/spots.ts`) accetta già un luogo con interno, ma `inCity` (`src/scene/world.ts`) cerca solo tra i pezzi e va in errore. Ricaricare la pagina dentro un luogo deve funzionare.
- [ ] **Step 2: parco,** che diventa `room`: chiosco, congelatore, fontana, panchine, lavagna. Tra due ostacoli, o tra ostacolo e parete, almeno 1,4 unità oppure nessun passaggio.
- [ ] **Step 3: frasi.** `pickLine` alterna, un giorno sì e uno no, le frasi con più condizioni soddisfatte e le altre adatte; una frase di una giornata speciale vince sempre. Ogni negozio ha almeno 6 frasi: 2 libere, 1 di notte, 1 di stagione, 2 dopo storie finite. Un tocco sulla scuola mostra una frase senza data. Un tocco su una casa degli amici mostra la sua frase, scelta con la stessa regola.
  Le frasi tornano anche avvicinandosi, come nel mockup: entro 3,4 unità da un luogo, un negozio, la scuola o una casa degli amici compare un pulsante con il nome, "Entra: Parco" o "Guarda: Forno", e sparisce allontanandosi. Il pulsante, Invio e A fanno la stessa cosa del tocco: entrano, oppure mostrano la frase. Un luogo ancora chiuso mostra `lockedLine`. A non porta più alla porta più vicina, come nella F1.
- [ ] **Step 4: negozianti** sulla porta solo quando una storia li chiede.
- [ ] **Step 5: test.** Un salvataggio con `where` dentro un luogo con interno riparte da lì, senza errori. Nei giorni delle frasi più precise quella con due condizioni vince su quella con una; stesso giorno stessa frase, giorno dopo un'altra; il pulsante compare entro 3,4 unità e sparisce oltre, tra due luoghi vicini vince il più vicino, A e Invio aprono lo stesso luogo del pulsante; nel parco i viaggi tra tutti i punti toccabili finiscono con `arrived` a 60, 30 e 20 fotogrammi al secondo.
- [ ] **Step 6: chiusura.** `feat: add places to enter and shop phrases`

### Task 12: Srotolamento e base del bosco

**Files:**
- Create: `src/scene/roll.ts`, `src/scene/particles.ts`, `src/sheets/pieces/{wood,beach}.json`, `src/sheets/residents/ines.json`
- Modify: `src/scene/{world,city,camera}.ts`, `src/app/game.ts`, `src/sheets/pieces/town.json`
- Test: `roll`, `src/app/unroll.test.ts`, `src/sheets/town.test.ts`

**Interfaces:**
- Consumes: `rollStatus`, `unrollPiece`, `UnrollShow`.
- Produces: `rollPose(progress: number, length: number): { front: number; radius: number; turn: number; rise: number }`; `popTimes(count: number): number[]`; `World.unroll(piece)`.

- [ ] **Step 1: bosco.** Aggancio `{ x: 50, z: 0, angle: 0 }`, lungo circa 36, mezza larghezza 16: strada interna, alberi, pini, sentiero e spazio per la torretta. Condizione `{ stars: { nilo: 3 } }`. La base entra di 0,6 sotto la città e non ha contorno sul lato di aggancio: niente riga scura nella giunzione.
- [ ] **Step 2: rotolo.** Raggio 2,6, largo quanto il pezzo, con nastro. Dalla F1 i due rotoli chiusi con lucchetto ci sono già, solo da vedere: nodi `roll-east` e `roll-west` di `town.json`, forma `roll` in `props.ts` (gruppi `carpet`, `ribbon`, `lock`). Qui si tolgono da `town.json`, con il loro test, e li sostituiscono i rotoli dei pezzi. Il disegno appoggia sul tavolo (y -2), non sul tappeto: la posa parte da lì. Chiuso: un tocco mostra `lockedLine`. Vicino a un rotolo compare lo stesso pulsante "Guarda" del Task 11. Pronto: il nastro si muove e il tocco lo scioglie. I due rotoli si vedono dall'inizio: per ora `beach.json` ha solo base, aggancio `{ x: -50, z: 0, angle: 180 }`, condizione `{ stars: { ines: 3 } }` e frase; `ines.json` solo aspetto e posizione.
- [ ] **Step 3: srotolamento** in 3 secondi: 75% rotola (raggio fino al 30%), 25% salgono i contenuti. `show`: alberi uno dopo l'altro, poi lo stormo di uccelli. Con movimento ridotto il pezzo appare subito aperto. `createWorld` legge pezzi aperti, strade, piante e ostacoli una volta sola: quando un pezzo si srotola questi dati vanno ricalcolati, senza ricaricare la pagina.
- [ ] **Step 4: salvare prima di mostrare.** `unrollPiece` e il salvataggio avvengono al tocco, l'animazione dopo: chi chiude la pagina a metà trova il pezzo aperto.
- [ ] **Step 5: test.** `rollPose(0, 36)` e `rollPose(1, 36)` agli estremi; `popTimes(5)` crescente e sotto 1; con `rollStatus` `locked` `unrollPiece` non cambia lo stato; stato riletto dal dispositivo subito dopo il tocco: `unrolled` contiene `wood` e i percorsi passano x = 50.
  Fatto così: `src/scene/unroll-show.ts` guida lo spettacolo e `skipShow()`, o un tocco, lo chiude quando i contenuti sono già in piedi; `loadPieces` ricalcola strade, piante e ostacoli quando un pezzo si apre.
- [ ] **Step 6: chiusura.** `feat: unroll the wood`

### Task 12b: Casa del personaggio

Anticipato dal Task 17 il 27 dicembre 2026, su richiesta di Mara. Prima della F4 la casa è vuota: si visita e basta.

- [ ] **Step 1: stanza.** `home` diventa `room`: il televisore si apre su una stanza con televisore (`home-television`), finestra, porta (`home-door`), armadio (`wardrobe`) e scala (`home-stairs`). Fino al Task 20 un tocco sull'armadio mostra una frase.
- [ ] **Step 2: balconata,** `interior.balcony`, area `home-balcony`: una zona piatta con la ringhiera, sopra una parte della stanza. La scala porta da una zona all'altra (`home-stairs-down` per scendere); con movimento ridotto il passaggio è immediato. Un salvataggio fatto lassù riparte da lassù.
- [ ] **Step 3: spazi liberi per il Task 23.** Pavimento 12x8: x da -7 a 5, z da 0,8 a 8,8. Parete 12x3: x da -7 a 5, z -3,4, y da 6,3 a 9,3. Balconata 12x3: x da -7 a 5, z da -3,3 a -0,3, y 5. L'angolo x 5,2-7,2 e z 5,8-8,2 è riservato alla cesta di Top-Pet.
- [ ] **Step 4: test.** Dalla porta si arriva ad armadio, scala e televisore, e dalla balconata si torna giù, a 60, 30 e 20 fotogrammi al secondo.

### Task 13: Anteprima per Mara

**Files:**
- Create: `src/preview/{index.ts,PreviewPanel.tsx,preview.css,session.ts}`, `tools/check-dist.ts`, `tools/build/find-forbidden.ts`
- Modify: `src/main.tsx`, `package.json`
- Test: `preview`, `check-dist`

**Interfaces:**
- Consumes: `playUntil`, `Game`.
- Produces: `openPreview(game: Game): void`; `findForbidden(files: { name: string; text: string; bytes: number }[]): string[]`.

- [ ] **Step 1: pannello** con `?preview`: data, stagione, giorno o notte, punto della storia (capitolo e passo), pezzi aperti, giornata. Usa la chiave `top-pop:preview`: i progressi veri non si toccano. Si apre da PC e telefono sulla stessa Wi-Fi con `npm run dev`.
- [ ] **Step 2: assente dal gioco pubblicato.** Importazione dinamica dentro `if (import.meta.env.DEV)`.
- [ ] **Step 3: `check-dist.ts`** fallisce se in `dist` c'è `top-pop:preview`, `ZodError`, un file esterno (`src`, `href`, `fetch`, `url()` verso un altro sito) o più di 5 MB in tutto. `build` diventa `tsc -b && npm run check:sheets && vite build && npm run check:dist`.
- [ ] **Step 4: test.** Scegliere "Ines, capitolo 2" porta lo stato a quel capitolo e lascia intatto `top-pop:save`; `findForbidden` segnala ognuno dei quattro casi e tace su un elenco pulito. (Per Ines si usa il catalogo di prova del Task 8.)
- [ ] **Step 5: chiusura.** `feat: add the preview for the author`

### Task 14: La storia di Nilo

**Files:**
- Create: `src/sheets/stories/nilo.json`, `src/sheets/items/{ice-cream-lamp,flavour-poster,mini-kiosk}.json`, `src/scene/shapes/prizes.ts`, `tools/export-texts.ts`, `tools/build/{export-texts,read-catalog}.ts`
- Modify: `src/sheets/places/park.json`, `src/sheets/pieces/town.json`, `src/scene/shapes/props.ts`
- Test: `src/sheets/nilo.test.ts`, `export-texts`

**Interfaces:**
- Consumes: Task 8-13.
- Produces: `exportTexts(catalog): string` (Markdown con tutti i testi, per scheda), script `texts` che scrive `docs/content/texts.md`.

| Capitolo (sempre di giorno) | Passi | Cambia per sempre | Premio |
|---|---|---|---|
| 1. Il barattolo viola | talk Nilo; use congelatore (gocce viola); find cucchiaio viola in piazza; talk edicolante (ha visto rotolare qualcosa); find barattolo dietro la fontana del parco; deliver a Nilo | barattolo sul chiosco | `ice-cream-lamp` |
| 2. Il sapore del sabato mattina | talk Nilo; talk fornaio (latte e biscotti); talk pizzaiolo (mandarino); talk edicolante (carta di fumetti); order la mattina del sabato; choose il nome del gusto, tre opzioni | lavagna dei gusti con il nome scelto | `flavour-poster` |
| 3. La festa del gusto nuovo | talk Nilo; find scatola dei festoni vicino al laghetto; use chiosco (festoni); order le palline del cono; deliver l'assaggio al fioraio; talk Nilo alla festa con i quattro negozianti | chiosco nuovo con festoni; `house-1` diventa `lived-in`; nastro pronto sul rotolo del bosco | `mini-kiosk` |

- [ ] **Step 1: scheda e forme.** Segno: barattolo viola. Due hint per passo: il primo dice la zona, il secondo un punto di riferimento, nessuno la soluzione. Condizioni: capitolo 1 `{}`, 2 `{ cityLevel: 1 }`, 3 `{ stars: { nilo: 2 } }`.
- [ ] **Step 2: dopo la storia.** Nilo ha almeno 6 frasi: 4 per le stagioni e 2 libere. Quelle su Teo e Ines arrivano con i Task 16 e 17. Non ridà missioni. La sua casa ha `label` "Nilo" e una frase nuova con `when: { storyDone: 'nilo' }`; il segno resta sul parco.
- [ ] **Step 3: test.** `playUntil` fino alla fine dà 3 stelle, i tre oggetti e `rollStatus(..., 'wood') === 'ready'`; `house-1` è `closed` prima del capitolo 3 e `lived-in` dopo; le tre scelte del nome danno tre lavagne diverse; dopo la fine `availableChapter` per Nilo è `null`; `exportTexts` contiene ogni battuta del capitolo 1.
  Il premio dice "Hai vinto: …!": "Ti aspetta a casa" sarà vero solo dal Task 23, quando gli oggetti si vedono in casa. I negozianti restano alla festa finché non si chiude il pannello finale.
- [ ] **Step 4: agente `browser`:** storia intera a 390x844 con joystick e tocchi e a 1440x900 con la sola tastiera, ricaricando a metà del capitolo 2.
- [ ] **Step 5: chiusura.** `feat: add Nilo's story`, poi **chiusura della fase F2**. Oltre alla prova di Mara: un bambino di 7 anni che non ha mai visto il gioco finisce il primo capitolo senza aiuto di un adulto. Mara annota dove si ferma; quei punti si correggono prima della F3.

---

## F3. Ines e Teo

### Task 14b: Stanze più grandi e vista più lontana

Chiesto da Mara il 28 dicembre 2026, dopo la prova sul telefono: nelle stanze c'è poco posto, nel parco non ci si muove e si esce subito. Oggi si entra a z 7,4 e l'uscita scatta a z 8,5. Viene prima del Task 15, perché la videoteca è una stanza.

**Files:**
- Modify: `src/core/{schema,sheets,movement,spots,check-catalog}.ts`, `src/scene/{camera,place-view,world,home-case}.ts`, `src/sheets/places/{park,home}.json`, `src/sheets/stories/nilo.json` se serve
- Test: quelli dei file toccati

- [ ] **Step 1: misura della stanza nella scheda.** `interior.size?: { width, depth }`, facoltativa; senza, la stanza resta 16 x 11. Da lì vengono pavimento, giocattolo che si apre, limiti di movimento, zerbino e uscita. La balconata non cambia.
- [ ] **Step 2: parco** 24 x 16. Chiosco, lavagna, congelatore e posti della storia di Nilo restano dove sono; fontana e panchine vanno verso i bordi. Davanti al chiosco resta un prato libero.
- [ ] **Step 3: vista.** Fissa, senza pinch: due dita sullo schermo disturbano il joystick. Sul telefono in verticale si vede una larghezza doppia rispetto a oggi (metà larghezza da 5,6 a circa 11); la casa si vede tutta senza spostare la vista. Su PC la stanza intera sta nello schermo.
- [ ] **Step 4: uscita.** Chi entra parte ad almeno 3 unità dal punto in cui l'uscita scatta, in tutte le stanze. `checkCatalog` lo controlla.
- [ ] **Step 5: test.** Dall'ingresso, un secondo di monopattino verso ognuno dei due lati e verso il fondo non fa uscire; camminando sullo zerbino si esce; una stanza senza `size` ha i limiti di oggi; un salvataggio fatto nel parco vecchio riparte in un punto libero; la storia di Nilo si finisce ancora.
- [ ] **Step 6: chiusura.** `feat: give the rooms more space and a wider view`

### Task 15: Videoteca e primi due capitoli di Ines

**Files:**
- Create: `src/sheets/stories/ines.json`, `src/sheets/items/{tape-stack,city-poster}.json`
- Modify: `src/sheets/places/video-shop.json`, `src/sheets/residents/ines.json`, `src/scene/shapes/props.ts`, `src/sheets/pieces/town.json`
- Test: `src/sheets/ines.test.ts`

| Capitolo (a qualunque ora) | Passi | Cambia per sempre | Premio |
|---|---|---|---|
| 1. Il nastro a pezzi, `{ cityLevel: 1 }` | talk Ines; find tre pezzi di nastro (scaffale, dietro l'edicola, vicino alla rotonda), un passo per pezzo; order i pezzi; use videoregistratore | il televisore del negozio mostra la città dall'alto | `tape-stack` |
| 2. I posti della cassetta, `{ stars: { ines: 1 } }` | talk Ines; use stella della rotonda; use campo da basket; use pala eolica; choose che cosa manca (ogni risposta porta al mare); talk Ines | parete con le tre foto | `city-poster` |

- [ ] **Step 0: prima della scheda.** Due controlli nuovi in `checkCatalog`: ogni cosa che si può guardare ha almeno una frase senza `when`; la guida di un passo sta vicino all'abitante anche quando il `cast` del passo lo sposta. Decidere che cosa fa `talk` o `give` quando due storie aperte aspettano lo stesso abitante. Dividere `src/app/interactions.ts` se la seconda storia lo fa crescere.
- [ ] **Step 1: videoteca,** che diventa `room`: videocassetta gigante che si apre, scaffali, bancone, videoregistratore, angolo ancora coperto da un telo. Apre con `{ cityLevel: 1 }`; prima, un tocco mostra `lockedLine`.
- [ ] **Step 2: scheda.** Segno: videocassetta. Hint e frasi come nel Task 14.
- [ ] **Step 3: test.** Prima della fine del capitolo 1 di Nilo la videoteca è chiusa e il segno non c'è, dopo sì; i due capitoli si finiscono anche con Nilo fermo a 1 stella e con l'orologio sulla notte.
- [ ] **Step 4: chiusura.** `feat: add the video shop and the first chapters of Ines`

### Task 15b: Schermo intero e installazione

Chiesto da Mara il 28 dicembre 2026. Anticipa dal Task 28 il manifest e l'invito a installare; il gioco senza rete resta nel Task 28, perché Chrome installa anche senza. Il pulsante "Schermo intero" c'è già in Top-Pet (`site/cornice.js`) e nel gioco dei fiori (`site/frame.js`): stesse regole, codice nuovo. Su iPhone, per ora, solo l'icona per la schermata Home: il gioco installato non vede i progressi salvati in Safari, quindi l'invito passa al Task 28 con la copia dei progressi (sì di Mara, 28 dicembre 2026).

**Files:**
- Create: `public/manifest.json`, `public/icons/*`, `tools/make-icons.ts` e le sue funzioni in `tools/build/`, `src/app/install.ts`, `src/ui/FullScreenButton.tsx`
- Modify: `index.html`, `src/main.tsx`, `src/app/{App.tsx,device.ts,panels.ts,use-story.ts}`, `src/ui/StoryPanels.tsx`, `src/sheets/texts/interface.json`, `src/ui/interface.css`, `tools/check-dist.ts`. L'invito si ricorda in `installInvited`, che c'è già nel salvataggio
- Test: `install`, `FullScreenButton`, `device`, pannello dell'invito, icone e controllo di `dist`

- [ ] **Step 1: schermo intero.** Un pulsante sul telefono e sul tablet, in ogni schermata, che non copre joystick, orologio, biglietto e "Torna al Lab". Si vede solo se il browser lo permette. Sparisce a schermo intero, nel gioco installato e sul PC, dove ci sono le cornici.
- [ ] **Step 2: manifest.** Nome; `id` assoluto, `/top-pop/`, perché uno relativo darebbe al gioco la stessa identità di Top-Pet; `start_url` e `scope` relativi; `display` a schermo intero; colori del gioco; icone 192, 512 e 512 mascherabile, ricavate dal logo di Mara con uno script. Icona per iPhone in `index.html`.
- [ ] **Step 3: invito.** Uno solo, dopo il primo capitolo finito e a pannelli chiusi; chi il capitolo l'ha già finito lo vede poco dopo la prima apertura. Due pulsanti: "Installa", che apre la richiesta del browser, e "Non ora". Si ricorda nel salvataggio, e un salvataggio vecchio si apre senza perdite. Se il browser non offre l'installazione, l'invito non compare e non si consuma. Su iPhone nessun invito fino al Task 28. Nel gioco già installato non compare mai. Dopo la risposta, `navigator.storage.persist()`.
- [ ] **Step 4: test.** Pulsante presente e assente nei casi dello Step 1; rifiuto del browser senza errori; invito una volta sola, dopo un ricaricamento e con un salvataggio vecchio; percorsi del manifest giusti con `PUBLISH_BASE_PATH=/top-pop/`; il manifest e le icone sono in `dist`.
- [ ] **Step 5: prova online,** dopo il commit dello Step 6 e il push. Chrome riconosce il gioco come installabile; Mara lo installa sul Pocophone e controlla che i progressi ci siano ancora.
- [ ] **Step 6: chiusura.** `feat: add the full screen button and the install invite`

### Task 16: Teo, il bosco completo e la torretta

**Files:**
- Create: `src/scene/lookout.ts`, `src/sheets/residents/teo.json`, `src/sheets/stories/teo.json`, `src/sheets/places/tower.json`, `src/sheets/items/{leaf-rug,small-lantern,tower-model}.json`
- Modify: `src/sheets/pieces/{town,wood}.json`, `src/sheets/residents/nilo.json`, `src/scene/shapes/{nature,props}.ts`
- Test: `src/sheets/teo.test.ts`, `lookout`

**Interfaces:**
- Produces: `lookoutPieces(state, catalog): { piece: string; status: 'locked' | 'ready' | 'open' }[]`, che la vista usa per disegnare rotoli o pezzi aperti.

| Capitolo (sempre di notte) | Passi | Cambia per sempre | Premio |
|---|---|---|---|
| 1. La luce tra gli alberi, `{ unrolled: 'wood' }` | talk Teo; use tre tracce, una alla volta; find vetro della lanterna; deliver a Teo | cartelli sul sentiero | `leaf-rug` |
| 2. La vecchia lanterna, `{ stars: { teo: 1 } }` | talk Teo; find manico; find pila vicino all'edicola; order i pezzi; use lanterna | la lanterna illumina il bosco; `wood-parrot` diventa `perched` | `small-lantern` |
| 3. La torretta, `{ stars: { teo: 2 } }` | talk Teo; use porta; use lampada; choose il colore della luce; use cannocchiale; talk Teo | lampada accesa del colore scelto; custodia vuota `tower-case` in vista, con una "A" cucita su un'etichetta di stoffa; `house-3` diventa `lived-in`; `wood-parrot` torna `hidden` | `tower-model` |

- [ ] **Step 1: torretta.** Luogo `lookout`, apre con `{ stars: { teo: 2 } }` e resta aperta. La vista dall'alto mostra la città com'è: rotolo o mare a ovest, stagione, ora.
- [ ] **Step 2: Teo non ha casa finché la sua storia non finisce:** `home` è `null` e il segno (lanterna) sta sempre sopra di lui. Alla fine si sistema in `house-3`, con `label` "Teo" e una frase con `when: { storyDone: 'teo' }`. La sua storia non nomina la cassetta, Ines né Adele; la custodia è solo "vuota, con una A cucita sopra. Chissà di chi è". Nessuno spiega la "A": è il primo indizio del filo di Adele (`docs/content/world-ideas.md`). Le frasi su Ines hanno `when: { storyDone: 'ines' }`.
- [ ] **Step 3: pappagallino.** Forma nuova `parrot` in `props.ts` e nodo `wood-parrot` in `wood.json`, su un ramo vicino alla lanterna, all'inizio `hidden`. Si vede solo tra la fine del capitolo 2 e la fine del capitolo 3. Muove la testa ogni tanto, fermo con "riduci movimento". Nessuna frase, nessun ostacolo, nessun personaggio ne parla.
- [ ] **Step 4: test.** `wood-parrot` è `hidden` prima della fine del capitolo 2, `perched` dopo e di nuovo `hidden` a storia finita; nessun testo delle schede contiene `pappagall`. Nessun testo di `stories/teo.json` contiene `cassetta`, `Ines` o `Adele`; la frase di `tower-case` nomina la "A"; `house-3` è `lived-in` solo a storia finita; con l'orologio sul giorno Teo non c'è, il segno mostra la luna e "Portami lì" lo fa trovare; `lookoutPieces` passa da `locked` a `open` per la spiaggia.
- [ ] **Step 5: chiusura.** `feat: add Teo, the wood and the tower`, poi **chiusura della fase F3**.

---

## F4. Spiaggia e finale

### Task 17: Il mare sotto il tappeto

**Files:**
- Create: `src/scene/sea.ts`, `src/sheets/places/boat.json`, `src/sheets/items/video-recorder.json`
- Modify: `src/sheets/stories/ines.json`, `src/sheets/pieces/{beach,town}.json`, `src/sheets/places/{home,video-shop}.json`, `src/sheets/residents/{nilo,teo}.json`, `src/scene/{roll,city,place-view}.ts`, `src/scene/shapes/props.ts`, `src/core/{rules,names,schema,spots,check-catalog}.ts`
- Test: `src/sheets/beach.test.ts`, `sea`, `place-view`, `spots`, `check-catalog`

**Interfaces:**
- Produces: `foamBands(time: number, count: number): number[]`; `isNextRollVisible(state, catalog): boolean` in `src/core/rules.ts`.

- [x] **Step 1: capitolo 3 di Ines,** `{ stars: { ines: 2, teo: 3 } }`: talk Ines; use `tower-case` (la cassetta ci sta giusta, ma la "A" non è di Ines: resta un mistero); use cannocchiale (azzurro sotto il rotolo a ovest); talk Ines; use televisore di casa. Cambia: angolo cinema in videoteca, `house-2` diventa `lived-in` (`label` "Ines", frase con `when: { storyDone: 'ines' }`), nastro pronto sul rotolo. Premio `video-recorder`.
- [x] **Step 2: casa.** Stanza, armadio, scala e balconata ci sono già dal Task 12b. Qui il televisore di casa mostra la cassetta di Ines quando il passo lo chiede.
- [x] **Step 3: spiaggia,** stesse misure del bosco: sabbia, porticciolo, ombrelloni e la barca in riparazione, luogo `soon` con una frase senza data. Il mare è piatto, con strisce di schiuma che si muovono. `show`: ombrelloni, poi `wave`; `winterShow`: `gulls`, ombrelloni chiusi.
- [x] **Step 4: rotolo futuro** a nord con il cartello "Il prossimo pezzo è ancora in lavorazione", solo quando tutti i pezzi sono aperti.
- [x] **Step 5: test.** I 21 ordini di `allOrders` sulle schede vere finiscono tutti, anche con l'orologio sbagliato; in nessuno la spiaggia si apre prima del bosco; `isNextRollVisible` è vero solo con `wood` e `beach` aperti; in dicembre parte `winterShow`; finite le tre storie, `house-1`, `house-2` e `house-3` sono `lived-in` e le altre quattro `closed`; nessun testo delle schede contiene `Adele`; dalla porta di casa si arriva ad armadio, scala e televisore, e dalla balconata si torna giù, a 60, 30 e 20 fotogrammi al secondo.
- [x] **Step 6: chiusura.** `feat: unroll the beach with Ines's last chapter`

### Task 18: Pesca

**Files:**
- Create: `src/core/fishing.ts`, `src/ui/FishingPanel.tsx`, `src/sheets/catches/*.json` (12), `docs/content/proposals.md`
- Test: `fishing`, `FishingPanel`

**Interfaces:**
- Produces: `type Fishing = { phase: 'idle' | 'waiting' | 'bite' | 'caught' | 'missed'; left: number; catchId: string | null }`; `cast(random: () => number): Fishing`; `tickFishing(fishing, dt): Fishing`; `pull(fishing, state, catalog, random): Fishing`; `addCatch(state, id): GameState`.

- [x] **Step 1: proposta** delle 12 catture (nome, forma, testo dell'album) in `docs/content/proposals.md`, tra pesci e oggetti buffi anni 90. **Aspettare il sì di Mara** prima dei JSON.
- [x] **Step 2: regole.** Attesa da 2 a 5 s, poi 1,2 s per tirare (2,4 s con movimento ridotto). Con probabilità 0,6 esce una cosa mai pescata. La prima volta entra nell'album, poi si ributta. Funziona in ogni stagione e ora.
- [x] **Step 3: test.** `pull` durante `bite` pesca, dopo dà `missed` e si rilancia subito; una seconda cattura uguale non raddoppia l'album; con casualità a seme fisso le 12 escono tutte entro 200 lanci; il galleggiante che affonda ha anche la scritta "Tira!".
- [x] **Step 4: chiusura.** `feat: add fishing at the harbour`

### Task 19: Finale comune e seconda prova di velocità

**Files:**
- Create: `src/sheets/stories/finale.json`, `src/sheets/items/directors-chair.json`
- Modify: `src/sheets/pieces/beach.json`, `src/scene/quality.ts`, `docs/game-notes.md`
- Test: `src/sheets/finale.test.ts`

- [x] **Step 1: storia `finale`,** `{ unrolled: 'beach' }`, notte, guida Ines, `signAt` sopra la spiaggia, segno schermo, `cast` con i tre abitanti e i quattro negozianti. Passi: talk Ines; use telo dello schermo; find la prolunga; order le file di sedie; choose lo spuntino; use proiettore. Cambia: `beach-screen` resta. Premio `directors-chair`.
- [x] **Step 2: test.** Stelle e livello della città uguali prima e dopo; schermo presente anche di giorno; il finale parte solo con il tocco sul segno: oggi un tocco su chi guida la storia la fa partire, quindi qui serve un'eccezione.
- [ ] **Step 3: prova di velocità** sul Pocophone con i due pezzi aperti, di giorno e di notte. In sviluppo `?fps` mostra il riquadro del Task 1, dentro `src/preview`. Il contatore parte quando `LoadingScreen` è sparita, così l'intervallo del caricamento non finisce tra i valori; il tempo di caricamento si scrive a parte. Riuscita: p95 al massimo 34 ms in città, sulla mappa e durante gli srotolamenti. Altrimenti ordine della spec 6.5 (mare già piatto) e aggiornamento del livello di partenza.
- [ ] **Step 4: chiusura.** `feat: add the shared finale`, poi **chiusura della fase F4**.

---

## F5. Schermate

### Task 20: Titolo, inizio e personaggio

**Files:**
- Create: `src/ui/{TitleScreen,Creator}.tsx`, `src/assets/logo.webp`
- Modify: `src/app/App.tsx`, `src/core/state.ts`, `src/scene/{avatar,roll,camera}.ts`, `src/sheets/places/home.json`
- Test: `TitleScreen`, `Creator`

**Interfaces:**
- Produces: `cleanName(text: string): string` in `src/core/state.ts`.

- [ ] **Step 1: titolo.** Tappeto arrotolato con il logo (da `assets/logo-TopPop.png`, 2 MB, ridotto a 512 px WebP sotto 80 KB; `sharp` non è tra le dipendenze, il modo si sceglie in questo task). Un tocco lo srotola e appare la città. Chi ha già giocato vede "Continua".
- [ ] **Step 2: personaggio:** pelle, capelli, colore dei capelli, sopra, sotto, accessorio, nome. `cleanName` toglie spazi doppi e caratteri di controllo e taglia a 12 caratteri; vuoto diventa "Pop". Ogni colore ha un nome leggibile. "Fatto" sempre visibile senza scorrere. Si riapre dall'armadio di casa, con un tocco, e dalle impostazioni; "Fatto" riporta dove si era.
- [ ] **Step 3: partenza** davanti a casa in monopattino, primo hint verso Nilo.
- [ ] **Step 4: test.** `cleanName('  Anna   Maria Rossi')` vale `'Anna Maria R'`; un nome con `<b>` appare come testo; cambiare personaggio dall'armadio non tocca storie, oggetti e posizione.
- [ ] **Step 5: chiusura,** con revisione di sicurezza. `feat: add the title screen and the character`

### Task 21: Mappa e bacheca

**Files:**
- Create: `src/core/board.ts`, `src/ui/{MapView,BoardPanel}.tsx`
- Modify: `src/scene/camera.ts`, `src/ui/Signs.tsx`, `src/sheets/places/{school,boat}.json` (`boardNote`)
- Test: `board`, `MapView`, `BoardPanel`

**Interfaces:**
- Produces: `boardNotes(state, catalog, date: Date): BoardNote[]` con `BoardNote = { id: string; kind: 'resident' | 'surprise' | 'day' | 'soon'; text: string; spot: Spot | null }` (`null` se il pezzo è ancora chiuso); `placePins(targets: Pin[], size: { width: number; height: number }, buttons: Box[]): Pin[]` con `Box = { left: number; top: number; width: number; height: number }` e `Pin = Box & { id: string }`.

- [ ] **Step 1: mappa.** Tocco su un luogo: il personaggio ci va per strada, anche sul telefono. Sulla mappa il joystick non c'è. Segni visibili, quello seguito si muove. `placePins` sposta le etichette che si coprono e le tiene fuori dai pulsanti. Elenco dei luoghi per tastiera e lettori di schermo.
- [ ] **Step 2: bacheca** in piazza dall'inizio. Raccoglie i biglietti dalle schede; tocco su un biglietto: mappa centrata sul posto. Mai una data per scuola e barca.
- [ ] **Step 3: test.** A 390x664, 568x320 e 844x390 nessuna etichetta si sovrappone a un'altra o a un pulsante; `boardNotes` contiene scuola e barca già a partita nuova e nessun testo `soon` contiene cifre; i 21 ordini si finiscono senza mai chiamare `boardNotes`.
- [ ] **Step 4: chiusura.** `feat: add the map and the notice board`

### Task 22: Console su PC e impostazioni

**Files:**
- Create: `src/ui/{ConsoleFrame,Arrows,SettingsPanel}.tsx`
- Modify: `src/app/{App.tsx,device.ts}`
- Test: `ConsoleFrame`, `SettingsPanel`, `device`

**Interfaces:**
- Produces: `frameFor(size: { width: number; height: number }, hasTouch: boolean): 'console' | 'phone'`.

  Già fatto nella F1: `ConsoleFrame` con croce, A e B; scelta "Telefono"/"Console" (`FrameSwitch`, `useFrame`, `src/save/frame-choice.ts`, chiave `top-pop:frame`, console all'inizio); pulsante "Torna al Lab" (`BackToLab`). Non rifarli: `frameFor` serve solo se manca ancora la scelta automatica per i tablet, dove oggi si vedono insieme croce e joystick. Pannelli e impostazioni non devono coprire "Torna al Lab" né la scelta della vista.
- [ ] **Step 1: console** sul PC: cornice originale, croce direzionale (`Arrows`, verso `World.steer`), A e B cliccabili, tastiera attiva. A = usa o avanti, B = indietro. La croce c'è solo qui: sul telefono resta il joystick.
- [ ] **Step 2: impostazioni** della spec 5.9, più muto, personaggio e crediti. Testo più grande: da 18 a 22 px. "Ricomincia da capo" ha due conferme diverse. "Ricomincia da capo" cancella anche la seconda copia dei fiori, con la chiave `top-pop:flower-shop` (`FLOWER_SHOP_KEY`). Dopo, alla prima apertura, i fiori ripartono dal banco vuoto: dal 29 dicembre 2026 la città non legge più il gioco del Lab (`fiori.v1`), che non va né letto né cancellato. Quando in città c'è Top Parking, vale lo stesso per il parcheggio: si svuota il campo `topParking` e si toglie la seconda copia, chiave `top-pop:top-parking` (`TOP_PARKING_KEY`); il gioco del Lab (`top-parking-v1`) non va né letto né cancellato. La copia dei progressi arriva nel Task 28.
- [ ] **Step 3: test.** Con la vista `phone` c'è il joystick e non la croce, con `console` il contrario. Croce, A e B mandano gli stessi comandi della tastiera; ricominciare chiede due conferme e la prima da sola non cancella nulla. Con l'agente `browser`: un capitolo si finisce con soli clic su croce, A e B; con testo grande nessun pannello esce dallo schermo a 375x553; a 844x390 il dialogo non copre chi parla.
- [ ] **Step 4: chiusura.** `feat: add the console frame and the settings`, poi **chiusura della fase F5**.

---

## F6. Cose da fare dopo

### Task 23: Casa e oggetti

**Files:**
- Create: `src/core/home.ts`, `src/ui/HomeEditor.tsx`
- Modify: `src/scene/place-view.ts`, `src/core/state.ts`, `src/save/validate.ts`
- Test: `home`, `HomeEditor`, `validate`

**Interfaces:**
- Produces: `canPlace(state, catalog, placed: PlacedItem): boolean`; `placeItem(state, catalog, placed: PlacedItem)`, `turnItem(state, catalog, item: string)`, `removeItem(state, item: string)`, che restituiscono `GameState`.

- [ ] **Step 1: griglia** 12x8 a pavimento e 12x3 a parete nella stanza, 12x3 a pavimento sulla balconata (`level` dice dove sta l'oggetto). Si sceglie, si tocca dove, si ruota, si toglie. Niente sovrapposizioni; porta, televisore, armadio e scala restano sempre raggiungibili, sopra e sotto. Colori di pareti e pavimento a scelta. Gli spazi liberi sono quelli del Task 12b. Restano vuote la prima fila del pavimento e l'ultima colonna vicino alla scala; il tappeto già presente sta dentro la griglia. Il testo del premio torna a dire che l'oggetto aspetta a casa. Gli oggetti sono i 10 già guadagnabili (capitoli e finale); gli altri arrivano con i Task 25 e 26.
- [ ] **Step 2: test.** Due oggetti sulla stessa casella: `canPlace` falso; una fila di mobili che chiude il televisore, l'armadio o la scala: falso; la stessa casella nella stanza e sulla balconata non è una sovrapposizione; ruotare un oggetto 3x1 contro la parete quando non ci sta lascia lo stato uguale; togliere un oggetto lo rimette nell'inventario; ricaricando, la casa è uguale.
- [ ] **Step 3: chiusura.** `feat: add the home to decorate`

### Task 24: Stagioni complete

**Files:**
- Modify: `src/sheets/seasons/*.json`, `src/scene/{particles,city}.ts`, `src/scene/shapes/{nature,buildings}.ts`, `src/sheets/places/*.json`
- Test: `src/sheets/seasons.test.ts`, `particles`

- [ ] **Step 1:** chiome (`blossom`, `green`, `autumn`, `snow`), particelle (petali, nessuna, foglie, neve; al massimo 150, ferme con movimento ridotto), vetrine e una frase per stagione in ogni negozio. In inverno neve e ombrelloni chiusi anche sulla spiaggia.
- [ ] **Step 2: test.** Ogni stagione definisce tutti i campi dell'aspetto; ogni negozio ha una frase per ognuna delle quattro; bosco e spiaggia cambiano senza schede proprie per stagione.
- [ ] **Step 3: anteprima** con l'agente `browser`: 4 stagioni x 3 pezzi x giorno e notte, 24 immagini da mostrare a Mara.
- [ ] **Step 4: chiusura.** `feat: complete the four seasons`

### Task 25: Sorprese del giorno e album

**Files:**
- Create: `src/core/surprises.ts`, `src/ui/AlbumScreen.tsx`, `src/sheets/surprises/*.json` (40), `src/sheets/items/*.json` (gli 11 delle sorprese)
- Modify: `src/app/game.ts`, `src/core/board.ts`, `src/sheets/sheets.test.ts`, `docs/content/proposals.md`
- Test: `surprises`, `AlbumScreen`

**Interfaces:**
- Produces: `refreshToday(state, catalog, date: Date): GameState`; `findSurprise(state, catalog): { state: GameState; events: GameEvent[] }`.

- [ ] **Step 1: proposta** delle 40 sorprese (posto, ora, scenetta, figurina, biglietto, che dice se è di notte) e degli 11 oggetti che alcune danno. Almeno 25 nella città di partenza, così non mancano a chi ha solo quella. **Aspettare il sì di Mara.**
- [ ] **Step 2: regole** della spec 5.8. In più: si sceglie solo nei pezzi aperti, e una sorpresa non trovata torna tra quelle da vedere. `refreshToday` gira all'avvio e al ritorno in primo piano.
- [ ] **Step 3: album:** figurine, pesca, giornate. Le caselle vuote mostrano una sagoma e un numero, senza conti alla rovescia.
- [ ] **Step 4: test.** 40 giorni a pezzi aperti danno 40 sorprese diverse; il quarantunesimo una già vista e nessun oggetto; dieci giorni saltati non consumano niente; la data spostata indietro non toglie figurine; tornando in primo piano il giorno dopo cambiano sorpresa e stagione. In `sheets.test.ts`: le schede vere hanno 40 sorprese, 11 con oggetto.
- [ ] **Step 5: chiusura.** `feat: add daily surprises and the album`

### Task 26: Quattro giornate speciali

**Files:**
- Create: `src/sheets/days/*.json`, `src/sheets/stories/<giornata>.json`, `src/sheets/items/<premio>.json` (4 ciascuno)
- Modify: `src/core/{calendar,look,rules,board}.ts`, `src/ui/AlbumScreen.tsx`, `src/sheets/{places,residents}/*.json` (frasi), `docs/content/proposals.md`
- Test: `calendar`, `src/sheets/days.test.ts`

**Interfaces:**
- Produces: `activeDay(state, catalog, date: Date): DaySheet | null`; `albumDays(state, catalog, date: Date): DaySheet[]`; `openAlbumDay(state, day: string | null): GameState`.

- [ ] **Step 1: scelta** delle quattro giornate che cadono dopo l'uscita, ognuna con data controllata su una fonte ufficiale (indirizzo nella proposta), trama e premio. **Aspettare il sì di Mara.**
- [ ] **Step 2: regole** della spec 5.8. `date` è `MM-DD`, `firstDate` è `YYYY-MM-DD`. La storia usa solo la città di partenza, Nilo e i negozianti. Una frase in più per abitanti e negozi in ogni giornata.
- [ ] **Step 3: test.** Prima di `firstDate` la giornata non è nell'album, dal giorno stesso sì, anche a partita nuova; rigiocata due volte dà un solo oggetto; aperta dall'album in un altro giorno `activeDay` la restituisce e `openAlbumDay(state, null)` toglie il tema; stelle e livello non cambiano; le schede vere hanno esattamente 25 oggetti (9 + 1 + 4 + 11).
- [ ] **Step 4: chiusura.** `feat: add four special days`, poi **chiusura della fase F6**.

---

## F7. Uscita

### Task 27: Suoni e crediti

**Files:**
- Create: `src/audio/{synth,tunes,player}.ts`, `src/ui/CreditsPanel.tsx`, `CREDITS.md`
- Modify: `src/app/App.tsx`, `src/ui/Hud.tsx`, `src/sheets/{pieces,places}/*.json` (`tune`)
- Test: `player`, `tunes`

**Interfaces:**
- Produces: `type EffectName = 'tap' | 'talk' | 'take' | 'wrong' | 'stepDone' | 'chapterDone' | 'unroll' | 'splash' | 'catch'`; `createPlayer(settings: () => GameState['settings']): Player` con `effect(name: EffectName): void`, `tune(name: string | null): void`, `unlock(): void`.

- [ ] **Step 1:** effetti e musiche scritti con il codice (WebAudio), una musica per ogni pezzo e ogni luogo in cui si entra. Partono dopo il primo tocco, tacciono in sfondo, pulsante muto sempre visibile. Crediti: caratteri, librerie, licenze.
- [ ] **Step 2: test.** Nessun suono prima di `unlock`; con `muted` volume 0; senza `AudioContext` il gioco va avanti; ogni `tune` delle schede esiste; ogni effetto ha un segno visibile corrispondente.
- [ ] **Step 3: chiusura.** `feat: add sounds and credits`

### Task 28: Copia dei progressi, installazione, gioco senza rete

**Files:**
- Create: `src/save/progress-code.ts`, `src/app/progress-file.ts`, `src/ui/ProgressCopy.tsx`, `src/service-worker.ts`
- Modify: `vite.config.ts`, `src/ui/SettingsPanel.tsx`, `src/app/device.ts`
- Test: `progress-code`, `progress-file`, `ProgressCopy`, `service-worker`

**Interfaces:**
- Produces: `encodeProgress(state): Promise<string>`; `decodeProgress(text: string): Promise<{ status: 'ok'; state: GameState } | { status: 'broken' | 'newer' }>`; `isUsable(request: Request, response: Response): boolean`; `saveProgressFile(code: string, date: Date): Promise<'shared' | 'downloaded' | 'cancelled'>`; `readProgressFile(file: File): Promise<string | null>`.

- [ ] **Step 1: codice:** `TPV1-` + base64url di CRC32 (4 byte) e JSON compresso con `deflate-raw`. Spazi, a capo e apici attorno si ignorano. Limite 200 KB prima e dopo la decompressione. Il risultato passa da `readState`; `installInvited` resta quello del telefono che riceve. Prima di sostituire i progressi si chiede conferma; senza appunti (http) si mostra il testo da selezionare.
- [ ] **Step 2: file.** Accanto al codice, "Salva una copia" e "Apri una copia". Il file si chiama `top-pop-ville-AAAA-MM-GG.txt` e contiene lo stesso codice `TPV1-`, quindi tutto il salvataggio, giochi ospiti compresi. Il codice si prepara quando si apre il pannello, perché `navigator.share` va chiamato subito dopo il tocco. Se `navigator.canShare({ files })` dice di sì si apre la condivisione del telefono, dove si sceglie Drive o la memoria; altrimenti, o se la condivisione fallisce, il file si scarica. Chi chiude la condivisione non vede errori. "Apri una copia" usa un `<input type="file">`, rifiuta un file sopra i 200 KB prima di leggerlo e poi segue la strada del codice incollato: stessi controlli, stessa conferma, stessi messaggi. Aprire una copia, da file o da codice, sostituisce o toglie anche la seconda copia dei fiori, chiave `top-pop:flower-shop`, e, quando c'è, quella del parcheggio, chiave `top-pop:top-parking`. Nessun accesso con Google e nessuna richiesta ad altri siti.
- [ ] **Step 3: installazione.** Manifest, icone, invito e richiesta `navigator.storage.persist()` sono anticipati al Task 15b. Qui si controlla che funzionino ancora con il service worker e si aggiunge "Installa" alle impostazioni. Su iPhone arriva qui l'invito: spiega Condividi e poi "Aggiungi alla schermata Home", e offre prima la copia dei progressi, perché il gioco installato non vede quelli salvati in Safari.
- [ ] **Step 4: senza rete.** `vite-plugin-pwa` in modalità `injectManifest`. Il Lab risponde con `index.html` ai file mancanti: `isUsable` rifiuta una risposta HTML per js, css, caratteri e immagini. Il gioco dei fiori è una pagina in un iframe, quindi la sua richiesta è una navigazione: `flower-shop/` resta fuori dalla risposta di riserva della città, tutti i file di `public/flower-shop` si salvano per l'uso senza rete e `isUsable` accetta HTML da quella cartella solo per la pagina del gioco. Quando c'è, `top-parking/` segue le stesse regole. Nessun `skipWaiting`: l'aggiornamento vale dall'apertura dopo.
- [ ] **Step 5: test.**

```ts
expect(await decodeProgress(await encodeProgress(state))).toEqual({ status: 'ok', state });
expect((await decodeProgress(` ${code.slice(0, 20)}\n ${code.slice(20)} `)).status).toBe('ok');
expect((await decodeProgress(code.slice(0, -5))).status).toBe('broken');
expect((await decodeProgress('ciao')).status).toBe('broken');
expect(isUsable(scriptRequest, htmlResponse)).toBe(false);
```

  Un codice rotto lascia `top-pop:save` identico e mostra "Questo codice è rovinato. I tuoi progressi non sono cambiati". Per il file: condivisione riuscita, chiusa e fallita; telefono o PC senza condivisione; file salvato e riaperto con lo stesso stato; file troppo grande, vuoto o di un altro tipo rifiutato senza toccare `top-pop:save`; conferma negata, niente cambia.
- [ ] **Step 6: prova sul Pocophone** via USB su `localhost`: salvare una copia su Drive e una nella memoria e riaprirle; installare, spegnere la rete, giocare; poi pubblicare in locale una build nuova e vederla alla seconda apertura.
- [ ] **Step 7: chiusura,** con revisione di sicurezza. `feat: add the progress copy, install and offline play`

### Task 29: Controlli finali

**Files:**
- Create: `src/preview/test-piece/{pieces,residents,stories}/*.json` (un pezzo, un abitante, una storia di un capitolo), `src/sheets/growth.test.ts`, `docs/content/release-check.md`
- Modify: `src/preview/index.ts`

- [ ] **Step 1: pezzo di prova** con le sole schede, caricabile in anteprima con `?preview&extra=test-piece`. `git diff --stat` non tocca file fuori da `src/preview` e dai test. Test: catalogo con il pezzo aggiunto senza errori; `fixtures/v1.json` e un salvataggio di fine gioco si leggono uguali; il rotolo nuovo risulta pronto per chi ha finito tutto; assente da `dist`.
- [ ] **Step 2: accessibilità** con l'agente `browser`: sola tastiera, ordine del fuoco, nomi dei pulsanti, contrasto almeno 4,5, bersagli di almeno 44 px, movimento ridotto, testo grande, alle sette misure.
- [ ] **Step 3: criteri della spec 7** in `release-check.md`, uno per riga, ognuno con la sua prova. Le tre storie e il finale li gioca Mara, dall'inizio alla fine, sul Pocophone.
- [ ] **Step 4: chiusura.** `test: check the first version against the design doc`

### Task 30: Pubblicazione

**Files:**
- Create: `tools/released-ids.json`
- Modify: `README.md`, `CLAUDE.md`, `docs/game-notes.md`, `tools/check-sheets.ts`
- Delete: `mockup/`

- [ ] **Step 1: testi.** `npm run texts` e consegna di `docs/content/texts.md` a Mara. **Aspettare il sì a tutti i testi.**
- [ ] **Step 2: nome.** Cercare "Top Pop Ville" e "Top Pop" su Google Play, UIBM ed EUIPO; risultati a Mara, che decide.
- [ ] **Step 3: preparare.** `released-ids.json` con tutti gli id, passato a `checkCatalog`; togliere il mockup e aggiornare README e CLAUDE.md; controllare che nella storia di git non ci siano segreti né `reference/`. Commit: `chore: prepare the first release`. **Chiusura della fase F7.**
- [ ] **Step 4: sì alla pubblicazione.** `MaraCDB/top-pop` è già pubblico con argomento `lab`, con il sì di Mara del 26 dicembre 2026. Chiedere a Mara il sì alla versione finale. Senza quel sì ci si ferma qui.
- [ ] **Step 5: pubblicare.** In `publish.json` togliere `inDevelopment` da `card`: è la scritta "in sviluppo" nella pagina iniziale del Lab. Nello stesso commit togliere la fascia: `src/ui/DevelopmentRibbon.tsx` con il suo test, i suoi stili in `interface.css`, i testi `development-notice` e `development-site`, e il suo uso in `App.tsx` e `App.test.tsx`. La fascia dà anche lo spazio per la tacca: spostare `env(safe-area-inset-top)` sulla prima riga di pulsanti. Push su `main`. Dopo circa 2 minuti controllare `https://lab.maramelchiori.it/top-pop/`: si apre senza la fascia, meno di 5 MB, nessuna richiesta esterna, un capitolo giocabile, funziona senza rete alla seconda apertura.
- [ ] **Step 6: chiudere** le storie sulla board, aggiornare MEMORY.md e Archivist.

---

## F8. Dopo l'uscita

### Task 31: Prova su iPhone

**Files:**
- Modify: `docs/game-notes.md`

- [ ] **Step 1:** quando Mara ha un iPhone a disposizione: velocità, tocchi, suono, orientamento, installazione sulla schermata Home.
- [ ] **Step 2:** verificare se il gioco installato vede i progressi fatti in Safari e se la copia dei progressi li porta da uno all'altro.
- [ ] **Step 3:** scrivere i risultati e aprire un task per ogni problema. Serve per un'eventuale uscita sugli store. Commit: `docs: record the iPhone test`, poi **chiusura della fase F8**.

---

## Dove sta ogni requisito

| Spec | Task |
|---|---|
| 5.1 Inizio; armadio | 20; 17, 20 |
| 5.2 Città, luoghi, negozi, scuola, piazza | 5, 7, 11 |
| 5.2 Case degli amici, da fuori | 5, 7, 11, 14, 16, 17 |
| 5.2 Bosco, torretta, pappagallino; spiaggia e pesca | 12, 16; 17, 18 |
| 5.2 Mappa | 21 |
| 5.3 Movimento; joystick sul telefono | 4, 7; 7, 9, 22 |
| 5.4 Storie, ordine, finale | 8, 14-17, 19 |
| 5.4 Giorno e notte | 9, 10 |
| 5.5 Livelli, relazioni, srotolamento, rotolo futuro | 8, 12, 17 |
| 5.6 Segno, hint, biglietto; bacheca | 9; 21 |
| 5.7 Casa, balconata e 25 oggetti | 14-17, 19, 23, 25, 26 |
| 5.8 Stagioni; giornate; sorprese; album | 10, 24; 26; 25 |
| 5.9 Schermi e impostazioni | 7, 20-22, 28 |
| 5.10 Testi, suoni, accessibilità | 3, 27, 29, 30 |
| 6.1 Schede e controllo; 6.2 pezzo nuovo e anteprima | 3, 4, 8, 10; 13, 29 |
| 6.3 Salvataggi | 6, 28 |
| 6.4 Pubblicazione | 2, 28, 30 |
| 6.5 Velocità | 1, 7, 19 |
| 7 Criteri di riuscita | 14, 17, 21, 29 |
| 8 Proposte da approvare; qualità | 18, 25, 26; ogni task |
| 5.11 Dopo l'uscita | solo iPhone: 31. Il resto non è in questo piano |
