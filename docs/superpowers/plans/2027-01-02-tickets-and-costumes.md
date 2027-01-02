# Fase 2: biglietti e travestimenti, piano di costruzione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dare al gioco un quadro scelto dal giocatore, un biglietto al giorno in ora italiana, un portatile su una scrivania dove spenderlo e sei travestimenti di animali (tre pezzi ciascuno) da indossare nel pannello del personaggio.

**Architecture:** tre parti, ognuna pubblicabile da sola (ordine B del disegno). Logica pura in `src/core` (biglietti, pezzi) con campi di salvataggio tolleranti; pezzi del personaggio come campi facoltativi del look, disegnati in `src/scene/costumes.ts` dentro la costruzione di `createAvatar`; pannelli Preact nuovi aperti da nodi della stanza con un nuovo campo `opensPanel`.

**Tech Stack:** TypeScript, Preact 11, three 0.188, zod 4, vitest 4 (jsdom, `@testing-library/preact`).

**Spec:** `docs/superpowers/specs/2027-01-02-tickets-and-costumes-design.md` (sezioni 4, 5, 6). Leggerla prima di ogni task: questo piano non ripete le sue decisioni.

## Global Constraints

- Testi del gioco in italiano, in `src/sheets/texts/interface.json`; dopo ogni modifica ai testi `npm run texts` (rigenera `docs/content/texts.md`, mai a mano). Codice, nomi di file e identificatori in inglese. Nessun commento nel codice, salvo sulle funzioni pubbliche.
- Un biglietto al giorno, cambio giorno a mezzanotte `Europe/Rome`; ogni pezzo costa 2 biglietti (`PIECE_COST = 2`); il biglietto di un giorno saltato si perde; i biglietti non hanno limite (solo un tetto di sicurezza di 99999 nel lettore del salvataggio).
- Un giorno ricordato più di 2 giorni nel futuro rispetto alla data del telefono si riporta a oggi senza biglietto.
- I campi nuovi del salvataggio sono tolleranti (come `settings` e `flowerShop`): nessuna versione nuova, nessuna voce in `UPGRADES`, un valore sbagliato non rende nullo il salvataggio.
- I campi nuovi di `avatarLookSchema` sono facoltativi. I conteggi `DEFAULT_LOOK_VERTICES` (54760), `BAKER_VERTICES` (51625), `INES_VERTICES` (34119) in `src/scene/avatar.test.ts` restano uguali.
- La stanza di casa resta 16x11. La forma `house-door` resta in `SHAPE_NAMES` (la usa `check-catalog.test.ts`).
- Gate: sempre dal `gate-runner`, in PowerShell con Node 22.24.0 primo nel PATH, mai vitest da Git Bash. "Gate mirato" (ogni commit di un task) = test nuovi e `--findRelatedTests` dei file toccati, più lint, type check (`npm run typecheck`) e build (`npm run build`), perché la regola globale chiede type check e build prima di ogni commit. La suite completa si lancia solo nel task di chiusura di ogni parte e prima di ogni push.
- Commit con file specifici, mai `git add -A`, nessun `Co-Authored-By` che nomini Claude o Anthropic. Nessun push senza un nuovo sì esplicito di Mara (il push pubblica su `main`).
- Prima di ogni commit una riga di avanzamento in `C:\Users\Mara\.claude\projects\c--Users-Mara-Workspace-top-pop\memory\phase2-state.md` (esiste già, indicizzato in `MEMORY.md`); nel task di chiusura di ogni parte anche Archivist (`memory_append` alla keyword `character-creator`, slug `top-pop`) e `docs/game-notes.md`.
- In una stanza i blocchi dei nodi sono solo rotondi (`{ "radius": n }`): `check-catalog.ts` rifiuta i rettangoli.
- Parete della stanza di casa: la faccia sta a z -1.6 (`LOWER_WALL_FRONT` in `src/scene/home-case.ts`); i nodi a parete hanno z -0.85 e disegnano le parti a z locale -0.6 (vedi `houseDoor` in `src/scene/shapes/home.ts`). Larghezza interna 14,4 (x da -7,2 a 7,2); la scala occupa x da 5,35 a 7,05.
- Elenchi di nodi di casa nei test: l'ordine nel JSON decide l'ordine in `view.bodies`, in `listVisitables` e in `room.nodes`. Ordine finale: `wardrobe`, `home-television`, `home-desk`, `home-picture`, `home-stairs` (e `home-stairs-down` sul balcone). Ogni task che aggiunge un nodo aggiorna i tre elenchi: `src/scene/place-view.test.ts:162`, `src/sheets/town.test.ts:266`, `src/core/spots.test.ts:436`.
- Mai toccare le porte 4173, 4178, 5199. Un server di sviluppo avviato da te si ferma a fine lavoro.
- La prova `?fps` sul telefono si chiede solo se una modifica aumenta il carico 3D (decisione nel task P3-T2).

## Review Focus

1. **Salvataggio vecchio:** un salvataggio della fase 1 (senza `picture`, `wardrobe`, pezzi nel look) si legge ancora, con valori di partenza. Test in P1-T2, P2-T1, P2-T3.
2. **Fuso e orologio:** telefono in un altro fuso (a New York alle 19:00 a Roma è già il giorno dopo), data spostata indietro, in avanti di 1 giorno, in avanti di 3 giorni e poi rimessa giusta, doppia apertura nello stesso giorno. Test in P2-T1.
3. **Valori rovinati:** biglietti negativi, `NaN`, enormi, `pieces` non lista o con id sconosciuti o doppi, `picture` sconosciuto, `lastTicketDay` non valido. Test in P1-T2 e P2-T1.
4. **Acquisto:** meno di 2 biglietti, pezzo già preso, id sconosciuto, doppio tocco su "Prendi" (il secondo non spende). Test in P2-T1 e P2-T5.
5. **Frase del biglietto:** arriva durante viaggio, pannello, schermata del personaggio, storia o film: non compare, e compare dopo la chiusura, una volta sola. Test in P2-T2.

## Mappa dei file

| File | Compito |
|---|---|
| `src/core/names.ts` | `PICTURE_NAMES`, `ANIMALS`, `PIECE_PLACES`, opzioni di look per i pezzi, forme `desk` e `picture-frame` |
| `src/core/pictures.ts` (nuovo) | `repairPicture` |
| `src/core/tickets.ts` (nuovo) | giorno italiano, biglietti, acquisto, `repairWardrobe` |
| `src/core/state.ts`, `src/save/validate.ts` | campi `picture`, `wardrobe`, look dei pezzi |
| `src/core/schema.ts`, `spots.ts`, `lines.ts`, `check-catalog.ts` | campo `opensPanel` dei nodi |
| `src/app/use-visits.ts`, `App.tsx` | apertura dei pannelli di stanza |
| `src/app/use-daily-ticket.ts`, `src/ui/TicketNote.tsx` (nuovi), `src/ui/interface.css` | arrivo del biglietto e frase |
| `src/ui/Pictures.tsx`, `src/ui/Laptop.tsx` (nuovi) | pannelli quadro e portatile |
| `src/ui/Creator.tsx` | quarta scheda, righe dei pezzi |
| `src/scene/shapes/home.ts`, `shapes/index.ts` | forme `desk`, `picture-frame` |
| `src/scene/costumes.ts` (nuovo), `avatar.ts` | pezzi indossati |
| `src/sheets/places/home.json`, `src/sheets/texts/interface.json` | stanza e testi |

---

# Parte 1: quadro e porta

### Task P1-T1: togliere la porta sulla parete

**Files:**
- Modify: `src/sheets/places/home.json:37` (nodo `home-door`)
- Modify: `src/app/interactions.test.ts:22`, `src/core/spots.test.ts:436`, `src/scene/place-view.test.ts:162-163`, `src/sheets/town.test.ts:135,266` (i soli riferimenti a `home-door` fuori da `docs` e `.superpowers`, verificati il 2 gennaio 2027)

**Interfaces:**
- Produces: la stanza ha i nodi `wardrobe`, `home-television`, `home-stairs` (e `home-stairs-down` sul balcone). Il posto libero a x 2.9, z -0.85 (parete da x 1,75 a 4,05) lo usa P2-T5.

- [ ] **Step 1:** togliere il nodo `home-door`. Prima `Grep` di `home-door` in `src` e `tools`: i soli riferimenti sono i cinque sopra, le storie non lo nominano.
- [ ] **Step 2:** aggiornare i test: in `place-view.test.ts` la lista dei corpi (l.162) diventa `['wardrobe','home-television','home-stairs','home-stairs-down']` e il ciclo di l.163 perde `'home-door'`; in `interactions.test.ts:22` l'input perde `'home-door'` e l'atteso diventa `['home','park','home-balcony','home']`; in `town.test.ts:135` e `:266` la voce si toglie; in `spots.test.ts:436` si toglie la riga `['home-door','home','town',undefined]`. L'uscita dalla stanza attraverso lo zerbino è già coperta da `spots.test.ts:416` (`passageTo('town', inRoom, real)` dà `{ front: exitOf(home), … }`): non aggiungere un test uguale.
- [ ] **Step 3:** `npm run texts`, poi gate mirato sui cinque file più `src/core/check-catalog.test.ts`.
- [ ] **Step 4:** commit `fix: remove the wall door of the home room, the doormat is the way out`.

### Task P1-T2: campo `picture` nel salvataggio

**Files:**
- Modify: `src/core/names.ts`, `src/core/state.ts`, `src/save/validate.ts`
- Create: `src/core/pictures.ts`, `src/core/pictures.test.ts`
- Test: `src/save/validate.test.ts`

**Interfaces:**
- Produces:
  - `names.ts`: `export const PICTURE_NAMES = ['wood', 'beach', 'city'] as const; export type PictureName = (typeof PICTURE_NAMES)[number]; export const DEFAULT_PICTURE: PictureName = 'wood'`
  - `state.ts`: `GameState.picture: PictureName`; `newGame().picture === 'wood'`
  - `pictures.ts`: `export function repairPicture(value: unknown): PictureName` (nome valido o `DEFAULT_PICTURE`)
  - `validate.ts`: `readProgress` è `recordOf<Omit<GameState, 'settings' | 'flowerShop' | 'picture'>>`; `validateState` aggiunge `picture: repairPicture(save.picture)`.

- [ ] **Step 1:** implementare come da Interfaces.
- [ ] **Step 2:** test. `pictures.test.ts`: `repairPicture('beach')` è `'beach'`; `repairPicture('sea')`, `repairPicture(3)`, `repairPicture(undefined)`, `repairPicture(null)` sono `'wood'`. In `validate.test.ts`: `it('reads a save of the previous phase without picture and gives the wood')` (il fixture `v1` senza `picture` dà `picture: 'wood'` e il resto identico); `it('keeps the save readable when picture is broken')` (`picture: 42` dà `'wood'`, salvataggio non nullo); `it('reads the chosen picture')`. Aggiornare il test "reads a full save of version 1 without changing it" se confronta l'oggetto intero.
- [ ] **Step 3:** gate mirato (`validate.test.ts`, `pictures.test.ts`, `state.test.ts`, `game.test.ts`), poi commit `feat: save the chosen picture with a tolerant reader`.

### Task P1-T3: nodi che aprono un pannello (`opensPanel`)

**Files:**
- Modify: `src/core/schema.ts` (`sceneNode`), `src/core/spots.ts` (`Visitable`, `visitUsableNode`, filtro a l.232), `src/core/lines.ts` (`describeVisit`), `src/core/check-catalog.ts` (l.175-180, 297-300, 377), `src/app/use-visits.ts`, `src/app/App.tsx`
- Test: `src/core/schema.test.ts`, `src/core/check-catalog.test.ts`, `src/core/spots.test.ts`, `src/core/lines.test.ts`

**Interfaces:**
- Produces:
  - `names.ts`: `export const ROOM_PANELS = ['pictures', 'laptop'] as const; export type RoomPanel = (typeof ROOM_PANELS)[number]`
  - `sceneNode` (`schema.ts:55-60`): `opensPanel: z.enum(ROOM_PANELS).optional()`
  - `Visitable.opensPanel?: RoomPanel` (`spots.ts:16`); `visitUsableNode` (l.172-175) lo copia come fa con `changesLook`
  - `describeVisit` (`lines.ts:62-82`) per un nodo con `opensPanel`: `{ label: texts[`open-${opensPanel}`], title: name, line: null }`, con testi `open-pictures` ("Guarda i quadri") e `open-laptop` ("Apri il portatile")
  - `useVisits(game, world, controls, screen, onStory, onGame, onPier, onWardrobe, onRoomPanel: (panel: RoomPanel) => void): Visits` (oggi 8 parametri, `use-visits.ts:34-42`): in `open()` un ramo `visitable.opensPanel` chiama `onRoomPanel(panel)` accanto a `changesLook` (l.65)
  - `App.tsx`: `type CityPanel = PierPanel | 'flower-bench' | RoomPanel` (l.48); `isAtCityPanel` (l.97) include `'pictures'` e `'laptop'`, così il mondo continua a girare e la frase dei nodi resta interrotta (`Visits isInterrupted`); `setCityPanel` è passato anche come `onRoomPanel`.

- [ ] **Step 1:** implementare come da Interfaces. `check-catalog.ts` (l.175-180, 297-300): un nodo con `opensPanel` conta come nodo utilizzabile (come `changesLook`, anche per `isWithinReachInside`) e `opensPanel` è permesso solo dentro una stanza (come `LOOK_ONLY_INSIDE`). Il filtro di `spots.ts:232` include `node.opensPanel`.
- [ ] **Step 2:** test: `schema.test.ts` accetta `opensPanel: 'pictures'` e rifiuta `'shop'`; `check-catalog.test.ts` segnala `opensPanel` fuori da una stanza e non segnala un nodo senza `lines` ma con `opensPanel`; `spots.test.ts` elenca il nodo come visitabile con `opensPanel`; `lines.test.ts` dà la sua etichetta e `line: null`. Il tocco che apre il pannello si prova in `App.test.tsx` in P1-T5, quando il pannello esiste.
- [ ] **Step 3:** aggiungere a `interface.json` `open-pictures` e `open-laptop`; `npm run texts`; gate mirato; commit `feat: let a room node open a panel`.

### Task P1-T4: cornice con tre immagini, e la stanza mostra quella scelta

**Files:**
- Modify: `src/core/names.ts` (`SHAPE_NAMES` + `'picture-frame'`, `VARIANT_NAMES['picture-frame'] = PICTURE_NAMES`), `src/scene/shapes/home.ts`, `src/scene/shapes/index.ts`, `src/sheets/places/home.json`, `src/scene/place-view.ts`, `src/scene/world.ts`
- Test: `src/scene/shapes/shapes.test.ts` (mappa locale `VARIANTS`), `src/scene/place-view.test.ts`, `src/scene/world.test.ts`, `src/sheets/town.test.ts`, `src/core/spots.test.ts`

**Interfaces:**
- Produces:
  - `export const pictureFrame: ShapeBuilder` in `home.ts`: cornice di legno appesa alla parete (parti a z locale -0.6 come `houseDoor`, faccia verso +z, a quota da parete: centro a circa y 2.5) con l'immagine piatta scelta dal `variant` (`wood`, `beach`, `city`), disegnata con parti `flat: true` a colori della tavolozza. Immagini originali: bosco (alberi e sole), spiaggia (mare, sabbia, ombrellone), città (tetti e finestre). Larghezza totale al massimo 1,1 (il posto libero della parete è tra la scrivania, fino a x 4,05, e la scala, da x 5,35). Sotto `MAX_TRIANGLES` (6000) di `shapes.test.ts`.
  - Nodo in `home.json`, dopo `home-television` (nel posto dove era `home-door`): `{ "id": "home-picture", "name": "Quadro", "shape": "picture-frame", "variant": "wood", "x": 4.7, "z": -0.85, "block": { "radius": 0.5 }, "opensPanel": "pictures" }`. Il blocco è rotondo perché in una stanza i rettangoli sono vietati. I numeri sono un punto di partenza: verificare nel browser che la cornice non tocchi la scrivania né la scala, che il tocco sia facile da trovare a 3 dimensioni di schermo, e che `npm run check:sheets` non segnali il nodo irraggiungibile.
  - `createPlaceView(place, palette, pieces = [], picture: PictureName = DEFAULT_PICTURE): PlaceView` (oggi `(place, palette, pieces: LookoutPiece[] = [])`, `place-view.ts:145`; chiamata in `world.ts:428`): il nodo `home-picture` usa `picture` al posto del suo `variant`. Il mondo ricostruisce la vista della stanza quando `game.state.picture` cambia (stessa via di `followPlayerLook`, `world.ts:467`), senza spostare il giocatore.

- [ ] **Step 1:** leggere `world.ts` (`createPlaceView` e dove la stanza si costruisce e si libera) e scegliere il punto in cui ricostruire la vista quando cambia `picture`, senza ricostruirla a ogni fotogramma.
- [ ] **Step 2:** implementare forma, nodo e passaggio di `picture`.
- [ ] **Step 3:** test: `shapes.test.ts` copre la forma nuova da sé (aggiornare la mappa `VARIANTS`); `place-view.test.ts`: aggiornare l'elenco dei corpi (l.162, `home-picture` dopo `home-television`), `it('draws the chosen picture in the frame')` con i tre nomi (tre mesh diverse per colore o conteggio di vertici) e `it('has a solid for the frame')` (`bodies` contiene `home-picture`); aggiornare gli elenchi di `town.test.ts:266` e `spots.test.ts:436`; `world.test.ts`: `it('redraws the room picture when the saved picture changes')` e `it('keeps the player where it stands when the picture changes')`.
- [ ] **Step 4:** gate mirato e controllo nel browser (agente `browser`, server di sviluppo su una porta libera diversa dalle vietate): le tre immagini si vedono in cornice a 3 dimensioni di schermo, il tocco c'è. Commit `feat: hang a picture frame with three drawn pictures in the home room`.

### Task P1-T5: pannello dei quadri

**Files:**
- Create: `src/ui/Pictures.tsx`, `src/ui/Pictures.test.tsx`
- Modify: `src/app/App.tsx`, `src/sheets/texts/interface.json`
- Test: `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `PICTURE_NAMES`, `PictureName`, `GameState.picture`, `PanelFrame` (`{ controls, title, closeLabel, onClose, children }`, `closeLabel={texts.close}` come nel pannello dei fondali a `App.tsx:209`), `CityPanel` con `'pictures'`.
- Produces: `export function Pictures({ texts, controls, current, onPick, onClose }: { texts: Catalog['texts']; controls: PanelControls; current: PictureName; onPick: (picture: PictureName) => void; onClose: () => void })` dentro `PanelFrame` (titolo `texts['pictures-title']`); un pulsante per quadro (`PanelButton`, come in `Creator.tsx`) con il nome `texts['picture-' + name]` e `isPressed` sul quadro scelto. In `App.tsx`: `{screen === 'pictures' && <Pictures … onPick={(picture) => game.change((state) => state.picture === picture ? state : { ...state, picture })} onClose={closeCityPanel} />}`.
- Testi: `pictures-title` "Quadri", `picture-wood` "Bosco", `picture-beach` "Spiaggia", `picture-city` "Città".

- [ ] **Step 1:** implementare pannello, wiring e testi; `npm run texts`.
- [ ] **Step 2:** test `Pictures.test.tsx` (stile di `Creator.test.tsx`: `createControls`, `render`, `fireEvent.click`): `it('lists the three pictures and marks the current one')`; `it('tells which picture was picked')`; `it('closes with the close button and with Escape')`. In `App.test.tsx`, sul modello del test dell'armadio (`App.test.tsx:1582-1600`, helper `frontOfId`, `visitButton`): `it('opens the pictures panel from the frame and saves the picked picture')` (tocco sul nodo `home-picture`, il pulsante dei quadri è "Guarda i quadri", nessuna frase, scelta salvata in `game.state.picture`).
- [ ] **Step 3:** gate mirato; commit `feat: pick the room picture from a panel`.

### Task P1-T6: chiusura della parte 1

- [ ] **Step 1:** gate completo dal `gate-runner`: lint, type check, suite completa, build (`check:sheets` inclusa). Tutto verde, altrimenti correggere e rieseguire.
- [ ] **Step 2:** controllo nel browser su un salvataggio vecchio: si apre senza errori in console, il quadro è il bosco, si sceglie la spiaggia, si ricarica e resta; la stanza non ha più la porta e lo zerbino porta in città.
- [ ] **Step 3:** aggiornare `docs/game-notes.md` (stato della parte 1; correggere le righe 68-76: la fase 1 è pubblicata), `MEMORY.md`, `phase2-state.md` e Archivist (`memory_append` a `character-creator`). Commit `docs: record phase 2 part 1`.
- [ ] **Step 4:** chiedere a Mara il sì al push e di provare sul telefono a `https://lab.maramelchiori.it/top-pop/` (indirizzo vero, `docs/game-notes.md:15`) dopo il deploy (circa 2 minuti). Nessun `?fps` (nessun carico 3D nuovo di rilievo: una cornice). Push solo dopo il sì.

---

# Parte 2: il percorso completo con il Gattino

### Task P2-T1: biglietti, giorno italiano, acquisto

**Files:**
- Create: `src/core/tickets.ts`, `src/core/tickets.test.ts`
- Modify: `src/core/names.ts`, `src/core/state.ts`, `src/save/validate.ts`
- Test: `src/save/validate.test.ts`

**Interfaces:**
- Produces:
  - `names.ts`: `export const ANIMALS = ['cat'] as const; export type Animal = (typeof ANIMALS)[number]; export const PIECE_PLACES = ['head', 'body', 'back'] as const; export type PiecePlace = (typeof PIECE_PLACES)[number]`
  - `tickets.ts`:
    - `export const PIECE_COST = 2`
    - `export interface Wardrobe { tickets: number; lastTicketDay: string | null; pieces: string[] }` (id pezzo: `'cat-head'`, cioè `` `${Animal}-${PiecePlace}` ``)
    - `export const NEW_WARDROBE: Wardrobe` (0, `null`, `[]`)
    - `export const pieceId = (animal: Animal, place: PiecePlace): string`
    - `export const ALL_PIECES: readonly string[]` (ogni animale per ogni posto)
    - `export function romeDayKey(date: Date): string` (`YYYY-MM-DD` in `Europe/Rome`, via `Intl.DateTimeFormat`)
    - `export const MAX_TICKETS = 99999`
    - `export function collectTicket(state: GameState, date: Date): GameState` (stesso riferimento se non cambia niente; regole in Global Constraints; i biglietti non superano `MAX_TICKETS`)
    - `export function buyPiece(state: GameState, id: string): GameState` (stesso riferimento se `id` sconosciuto, già preso, o biglietti < `PIECE_COST`)
    - `export function completeAnimals(pieces: readonly string[]): Animal[]` (animali con tutti e tre i pezzi)
    - `export function repairWardrobe(value: unknown): Wardrobe`
  - `GameState.wardrobe: Wardrobe`; `newGame().wardrobe` è `NEW_WARDROBE`.
  - `validate.ts`: `Omit<GameState, 'settings' | 'flowerShop' | 'picture' | 'wardrobe'>` e `wardrobe: repairWardrobe(save.wardrobe)` in `validateState`.

- [ ] **Step 1:** implementare. `repairWardrobe`: `tickets` intero tra 0 e `MAX_TICKETS` (altrimenti 0); `lastTicketDay` solo se stringa `YYYY-MM-DD` di un giorno reale (altrimenti `null`); `pieces` solo id di `ALL_PIECES`, senza doppi (altrimenti `[]`).
- [ ] **Step 2:** test in `tickets.test.ts` (date costruite con `new Date('...Z')` così il fuso del computer non conta):
  - `romeDayKey(new Date('2027-01-02T22:59:00Z'))` è `'2027-01-02'` e `romeDayKey(new Date('2027-01-02T23:01:00Z'))` è `'2027-01-03'` (mezzanotte di Roma, inverno); un caso estivo (`2027-07-01T21:59:00Z` → `'2027-07-01'`, `22:01Z` → `'2027-07-02'`).
  - `collectTicket`: primo avvio (`lastTicketDay: null`) dà 1 biglietto e il giorno; stesso giorno: stesso riferimento; giorno dopo: +1; salto di 5 giorni: +1 solo; con `tickets: 99999` e giorno nuovo i biglietti restano 99999; data indietro di 1 o 2 giorni: stesso riferimento; data indietro di 3 giorni: `lastTicketDay` di oggi, `tickets` invariati; dopo quel riporto, il giorno seguente dà +1.
  - `buyPiece`: con 2 biglietti prende `'cat-head'` (biglietti 0, pezzo nella lista); con 1 biglietto, con id `'cat-wing'`, o col pezzo già preso restituisce lo stesso riferimento.
  - `completeAnimals(['cat-head','cat-body'])` è `[]`, con anche `'cat-back'` è `['cat']`.
  - `repairWardrobe` su `{tickets:-3}`, `{tickets:NaN}`, `{tickets:1e9}`, `{tickets:2.5}`, `{pieces:'cat-head'}`, `{pieces:['cat-head','cat-head','x']}`, `{lastTicketDay:'2027-13-40'}`, `null`, `undefined`: valori di partenza o filtrati come da Step 1, mai eccezioni.
  - `validate.test.ts`: `it('reads a save of the previous phase without wardrobe')` dà `NEW_WARDROBE`; `it('keeps the save readable when wardrobe is broken')`; `it('reads the wardrobe it saved')`.
- [ ] **Step 3:** gate mirato (`tickets`, `validate`, `state`, `game`); commit `feat: add the daily ticket and the pieces bought with it`.

### Task P2-T2: arrivo del biglietto e frase

**Files:**
- Create: `src/app/use-daily-ticket.ts`, `src/app/use-daily-ticket.test.tsx`, `src/ui/TicketNote.tsx`, `src/ui/TicketNote.test.tsx`
- Modify: `src/app/App.tsx`, `src/sheets/texts/interface.json`, `src/ui/interface.css` (dove vive lo stile di `HintLine`, `src/ui/HintLine.tsx`: è anche il modello di un testo di una riga)

**Interfaces:**
- Consumes: `collectTicket`, `Game.change`, `Game.now`.
- Produces:
  - `export function useDailyTicket(game: Game): { hasTicket: boolean; dismiss: () => void }`: controlla il giorno (a) al montaggio, (b) su `visibilitychange` quando il documento torna visibile, (c) ogni 60 secondi; `hasTicket` diventa vero solo se `wardrobe.tickets` è aumentato, e resta vero finché `dismiss()`. Il nome è `hasTicket` perché `App.tsx:75` ha già un `hasNews` (di `useUnrolling`). Il listener di `game.ts:85` (salvataggio in background) è un'altra cosa e non si tocca.
  - `export function TicketNote({ texts, onGone }: { texts: Catalog['texts']; onGone: () => void })`: una riga (`role="status"`) con `texts['ticket-arrived']` che chiama `onGone` dopo 4 secondi.
  - `App.tsx`: `const { hasTicket, dismiss: dismissTicket } = useDailyTicket(game)`, e `{screen === 'playing' && !isCovered && !world?.status.isTravelling && hasTicket && <TicketNote texts={texts} onGone={dismissTicket} />}`: è la stessa condizione "libero" che `useInstallInvite` riceve come `isFree` (`App.tsx:96`) più il viaggio. Testo: `ticket-arrived` "È arrivato un biglietto!".

- [ ] **Step 1:** implementare. Gli ascoltatori e l'intervallo si tolgono allo smontaggio.
- [ ] **Step 2:** test con `vi.useFakeTimers()` e un `createGame(..., () => clock)` dove `clock` si sposta: `it('gives a ticket when the game loads on a new day')`; `it('gives one ticket when the page becomes visible on a later day')`; `it('gives one ticket when the day changes while the game is open')` (avanza 60 s dopo aver spostato `clock` oltre la mezzanotte di Roma); `it('gives nothing on a second opening the same day')`; `it('does not flag news when the stored day was reset without a ticket')`. `TicketNote.test.tsx`: `it('says a ticket arrived and goes away after four seconds')`. Nel test di `App` (o dell'hook con uno schermo finto): `it('keeps the note back while the creator, a panel, a story or a trip is on and shows it once after')`.
- [ ] **Step 3:** `npm run texts`, gate mirato, commit `feat: tell the player when the daily ticket arrives`.

### Task P2-T3: pezzi nel look

**Files:**
- Modify: `src/core/names.ts` (`AVATAR_OPTIONS`), `src/core/schema.ts` (`avatarLookSchema`), `src/save/validate.ts` (`readLook`), `src/ui/Creator.tsx` (stato di partenza)
- Test: `src/save/validate.test.ts`, `src/core/schema.test.ts`, `src/scene/avatar.test.ts`

**Interfaces:**
- Produces:
  - `AVATAR_OPTIONS.headPiece`, `.bodyPiece`, `.backPiece`: ciascuno `['none', ...ANIMALS]` (con `as const`)
  - `avatarLookSchema`: `headPiece`, `bodyPiece`, `backPiece` con `z.enum(AVATAR_OPTIONS.<campo>).optional()`
  - `readLook`: ogni campo `(v) => oneOf(AVATAR_OPTIONS.<campo>)(v) ?? 'none'`
  - `export const DEFAULT_PIECE = 'none'` in `names.ts`.
- Le schede degli abitanti non cambiano (campi facoltativi, assenti).

- [ ] **Step 1:** implementare. Il tipo `AvatarLook` ha i tre campi facoltativi; dove il codice li legge, `undefined` vale `'none'`.
- [ ] **Step 2:** test: `validate.test.ts`: `it('reads a look without pieces as no pieces')`, `it('reads a worn cat head')`, `it('falls back to no piece when a piece name is broken')` (salvataggio leggibile); `schema.test.ts`: lo schema accetta un look senza i campi, e con `headPiece: 'cat'`, rifiuta `headPiece: 'dragon'`; `avatar.test.ts`: i tre conteggi di vertici di partenza restano 54760, 51625, 34119 (i test esistenti passano senza modifica).
- [ ] **Step 3:** gate mirato (`validate`, `schema`, `avatar`, `Creator`, `sheets/town`, `check-catalog`); commit `feat: add optional costume pieces to the look`.

### Task P2-T4: il Gattino sul personaggio

**Files:**
- Create: `src/scene/costumes.ts`
- Modify: `src/scene/avatar.ts` (`legOf`, `armOf`, `torso`, `head`, `buildBody`)
- Test: `src/scene/avatar.test.ts`, `src/scene/costumes.test.ts`

**Interfaces:**
- Consumes: `ColoredPart` (tipo non esportato, `avatar.ts:25`), `paint` (non esportato, `avatar.ts:54`), `Animal`. Esportarli da `avatar.ts` crea un import circolare con `costumes.ts`: spostarli in `src/scene/kit.ts` o in un file nuovo condiviso e importarli da entrambi.
- Produces in `costumes.ts`:
  - `export const SUIT_COLORS: Record<Animal, { torso: string; arms: string; legs: string }>` (Gattino: arancione `#f28c28` ovunque)
  - `export const COVERS_HAIR: Record<Animal, boolean>` (solo la Tartaruga `true`; Gattino `false`)
  - `export const headPieceParts: Record<Animal, ColoredPart[]>` in coordinate della testa (orecchie a punta per il Gattino)
  - `export const backPieceParts: Record<Animal, ColoredPart[]>` in coordinate del torso (coda alzata per il Gattino, dietro, z negativo)
- Regole in `avatar.ts` (`torso` l.140, `armOf` l.145, `legOf` l.147, `head` l.222, `buildBody` l.299): con `bodyPiece !== 'none'` torso, braccia e gambe sono la tuta: una forma sola con maniche e gambe lunghe, uguale per ogni `topShape` e `bottomShape` (il disegno dice "una tuta, ricolorata"), ottenuta con i costruttori di forme già presenti (per esempio `sweatshirt` e `trousers`) e i colori di `SUIT_COLORS` al posto di `top` e `bottom`; braccia e gambe restano animate. Con `headPiece !== 'none'` cuffie e cappellino spariscono, gli occhiali restano, e i capelli spariscono solo se `COVERS_HAIR`; il dorso si unisce ai pezzi del torso (`addPart(body, torso(look))`), quindi in sella sale con il corpo e il monopattino non cambia.

- [ ] **Step 1:** implementare. `createFigure` (abitanti) non cambia.
- [ ] **Step 2:** test in `avatar.test.ts` (helper esistenti `colorsOf`, `trianglesOf`): `it('draws different figures with a head, a body and a back piece')` (tre conteggi diversi dal look senza pezzi); `it('hides the cap and the headphones under a head piece but keeps the glasses')` (colore dei vetri o conteggio di triangoli con `accessory: 'glasses'` e `headPiece: 'cat'` uguale al look con occhiali + orecchie, diverso da cuffie); `it('paints the suit over top and bottom')` (i colori di sopra e sotto non compaiono con `bodyPiece: 'cat'`, compare l'arancione); `it('draws the same suit for every top and bottom shape')` (stesso conteggio di triangoli per tutte le combinazioni di `topShape` e `bottomShape` con `bodyPiece: 'cat'`); `it('keeps the hair under ears')` (i vertici del colore dei capelli non diminuiscono con `headPiece: 'cat'`); `it('follows the scooter with the back piece')` (con `riding` il riquadro del corpo sale di 0,36, il valore di `SCOOTER_HEIGHT` in `avatar.ts:41`, anche con la coda); `it('rebuilds with setLook and frees the old geometry')`. `costumes.test.ts`: ogni `Animal` ha voci in tutte le tabelle, tutte le geometrie finite, e meno di 400 triangoli per pezzo.
- [ ] **Step 3:** gate mirato; commit `feat: draw the cat head, body and back pieces on the player`.

### Task P2-T5: scrivania e portatile

**Files:**
- Modify: `src/core/names.ts` (`SHAPE_NAMES` + `'desk'`), `src/scene/shapes/home.ts`, `src/scene/shapes/index.ts`, `src/sheets/places/home.json`, `src/app/App.tsx`, `src/sheets/texts/interface.json`
- Create: `src/ui/Laptop.tsx`, `src/ui/Laptop.test.tsx`
- Test: `src/scene/place-view.test.ts`, `src/sheets/town.test.ts`, `src/core/spots.test.ts`, `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `Wardrobe`, `ALL_PIECES`, `PIECE_COST`, `buyPiece`, `pieceId`, `ANIMALS`, `PanelFrame`, `World.previewPlayer(look)`.
- Produces:
  - `export const desk: ShapeBuilder`: scrivania bassa con un portatile aperto, larga al massimo 2,3 (il posto della parete tra x 1,75 e 4,05, dove era la porta), parti contro la parete a z locale -0.6; nodo `{ "id": "home-desk", "name": "Scrivania", "shape": "desk", "x": 2.9, "z": -0.85, "block": { "radius": 1.3 }, "opensPanel": "laptop" }`, in `home.json` subito dopo `home-television` e prima di `home-picture` (verificare nel browser).
  - `export function Laptop({ texts, controls, wardrobe, look, onPreview, onBuy, onClose }: { texts: Catalog['texts']; controls: PanelControls; wardrobe: Wardrobe; look: AvatarLook; onPreview: (look: AvatarLook) => void; onBuy: (id: string) => void; onClose: () => void })`.
  - Comportamento: titolo `texts['laptop-title']`; in alto `texts['laptop-tickets']` con il numero; tutti i pezzi, anche quelli che mancano, raggruppati per animale; un tocco su un pezzo lo prova (chiama `onPreview` con `look` più quel pezzo, senza spendere); il pulsante `texts['laptop-take']` accanto al costo prende il pezzo (`onBuy(id)`), disattivato se i biglietti sono meno di `PIECE_COST` o il pezzo è già preso (che mostra `texts['laptop-owned']`). Il pannello non tiene in memoria lo stato dell'acquisto: dopo `onBuy` rilegge `wardrobe` dalle props, così un secondo tocco rapido non spende due volte.
  - `App.tsx`: `{screen === 'laptop' && <Laptop … look={game.state.player?.look ?? DEFAULT_LOOK} onPreview={previewLook} onBuy={(id) => game.change((state) => buyPiece(state, id))} onClose={closeCityPanel} />}`, e un `useLayoutEffect` come quello del Creator (`App.tsx:151-155`) con `screen === 'laptop'` al posto di `isCreating`: all'apertura `world.previewPlayer(look del giocatore)`, alla chiusura `world.previewPlayer(null)`. Il mondo fa girare il quadro (`isAtCityPanel` include `'laptop'`).
  - Testi: `laptop-title` "Portatile", `laptop-tickets` "Biglietti", `laptop-take` "Prendi", `laptop-owned` "Preso", `laptop-cost` "2 biglietti", `animal-cat` "Gattino", `piece-cat-head` "Orecchie da gattino", `piece-cat-body` "Tuta da gattino", `piece-cat-back` "Coda da gattino".

- [ ] **Step 1:** implementare forma, nodo, pannello, wiring e testi.
- [ ] **Step 2:** test `Laptop.test.tsx`: `it('shows every piece, also the ones not taken')`; `it('tries a piece on without spending')` (`onPreview` chiamato, `onBuy` no); `it('takes a piece with one tap and no confirmation')`; `it('does not take a piece with fewer than two tickets')` (pulsante disattivato); `it('does not take a piece twice')`; `it('shows the tickets it has')`. `it('has a text for every animal, piece and option name')` (per ogni `ANIMALS` e `PIECE_PLACES` esistono `animal-*`, `piece-*`, `head-piece-*`, `body-piece-*`, `back-piece-*`, nel catalogo vero come in `Creator.test.tsx`). `shapes.test.ts` copre `desk` da sé. Aggiornare gli elenchi di `place-view.test.ts:162`, `town.test.ts:266`, `spots.test.ts:436` (`home-desk` dopo `home-television`). `App.test.tsx`, sul modello dell'armadio (l.1582-1670, che già prova `previewPlayer`): `it('opens the laptop from the desk, previews the player and clears the preview on close')`.
- [ ] **Step 3:** `npm run texts`, gate mirato, controllo nel browser (la scrivania si vede e si tocca; non copre televisore né scale); commit `feat: add the desk and the laptop where pieces are taken`.

### Task P2-T6: quarta scheda e righe dei pezzi nel pannello del personaggio

**Files:**
- Modify: `src/ui/Creator.tsx`, `src/app/App.tsx` (passare `pieces`), `src/sheets/texts/interface.json`
- Test: `src/ui/Creator.test.tsx`

**Interfaces:**
- Consumes: `Wardrobe['pieces']`, `completeAnimals`, `pieceId`, `AVATAR_OPTIONS`.
- Produces:
  - `CreatorProps.pieces: readonly string[]` (i pezzi presi)
  - `Field` aggiunge `'headPiece' | 'bodyPiece' | 'backPiece'`; `SECTIONS.clothes` aggiunge `{ title: 'creator-body-piece', rows: [{ field: 'bodyPiece', names: 'body-piece' }] }`; `SECTIONS.accessories` aggiunge `creator-head-piece` (`headPiece`, `head-piece`) e `creator-back-piece` (`backPiece`, `back-piece`)
  - una riga di pezzi compare solo se il giocatore ha almeno un pezzo di quel posto, e offre `'none'` più i pezzi presi di quel posto (filtro delle opzioni di `AVATAR_OPTIONS[field]` con `pieces`)
  - `TABS` aggiunge `{ id: 'costumes', text: 'creator-tab-costumes' }` e `TAB_ICONS.costumes` (muso di animale, SVG in linea, come le altre tre a `Creator.tsx:41-57`); la scheda non usa `SECTIONS` (che resta solo per le tre schede a righe) e compare solo se `completeAnimals(pieces).length > 0`; mostra un pulsante per animale completo (`texts['animal-' + animal]`) che imposta `headPiece`, `bodyPiece` e `backPiece` su quell'animale e chiama `onPreview`
  - in `OptionRow` il testo di un'opzione è `texts[`${names}-${option}`]`: testi `head-piece-none` "Nessuno", `body-piece-none` "Nessuna", `back-piece-none` "Nessuno", `head-piece-cat` "Orecchie", `body-piece-cat` "Tuta", `back-piece-cat` "Coda", `creator-head-piece` "Testa", `creator-body-piece` "Tuta", `creator-back-piece` "Dorso", `creator-tab-costumes` "Travestimenti".
  - lo stato di partenza del look del Creator (`Creator.tsx:132`) ha `headPiece`, `bodyPiece`, `backPiece` su `DEFAULT_PIECE` se assenti; `OptionRow` (l.91-113) legge `current` da quel look.
  - `App.tsx` passa `pieces={game.state.wardrobe.pieces}` al Creator.

- [ ] **Step 1:** implementare.
- [ ] **Step 2:** test in `Creator.test.tsx`: `it('has the three tabs of phase 1 and no costumes tab without pieces')`; `it('adds the costumes tab once a whole animal is owned')`; `it('puts the whole cat on with one tap on its card')` (`onPreview` riceve i tre pezzi `'cat'`); `it('lists only the pieces owned in the head, body and back rows')`; `it('hides a row when no piece of that place is owned')`; `it('mixes a piece of one animal with others')` (nella versione a 1 animale: prende solo la testa, `bodyPiece` resta `'none'`); `it('saves the pieces with Fatto')` (`onDone` riceve il look con i pezzi).
- [ ] **Step 3:** `npm run texts`, gate mirato (`Creator`, `App`), controllo nel browser a 3 dimensioni di schermo con 6 biglietti (data del telefono spostata di un giorno alla volta, o un salvataggio di prova nella console del browser): la scheda ci sta senza tagliare niente, il personaggio si vede intero in città, in stanza e in monopattino. Commit `feat: show the costumes tab and the piece rows in the character panel`.

### Task P2-T7: chiusura della parte 2

- [ ] **Step 1:** gate completo dal `gate-runner` (lint, type check, suite completa, build). Tutto verde.
- [ ] **Step 2:** aggiornare `docs/game-notes.md`, `MEMORY.md`, `phase2-state.md`, Archivist (nuova keyword `tickets-and-costumes`: giorno italiano, regola dei 2 giorni, campi `wardrobe` e `picture`, pezzi nel look, `opensPanel`, trappole trovate). Commit `docs: record phase 2 part 2`.
- [ ] **Step 3:** chiedere a Mara il sì al push e la prova sul telefono con l'orologio: sposta la data avanti di un giorno alla volta e riapre il gioco (arriva 1 biglietto a ogni riapertura), con 6 biglietti prende i tre pezzi del Gattino, li prova e li indossa anche a pezzi singoli, poi rimette la data giusta (il giorno ricordato si riporta a oggi senza perdere i biglietti dei giorni veri). Push solo dopo il sì.

---

# Parte 3: gli altri cinque animali

### Task P3-T1: Cagnolino, Tartaruga, Coniglietto, Criceto, Pappagallino

**Files:**
- Modify: `src/core/names.ts` (`ANIMALS = ['cat','dog','turtle','bunny','hamster','parrot']`), `src/scene/costumes.ts`, `src/sheets/texts/interface.json`
- Test: `src/scene/costumes.test.ts`, `src/scene/avatar.test.ts`, `src/core/tickets.test.ts`, `src/ui/Creator.test.tsx`, `src/ui/Laptop.test.tsx`

**Interfaces:**
- Consumes: le tabelle `Record<Animal, …>` di P2-T4 (il compilatore obbliga a riempire le cinque voci nuove).
- Produce i pezzi della tabella del disegno (sezione 4): testa, corpo (colori della tuta) e dorso per ciascun animale. Tuta: Cagnolino marrone e panna, Tartaruga verde, Coniglietto bianca, Criceto beige, Pappagallino verde, gialla e rossa (tre colori: torso, braccia e gambe dell'interfaccia `SUIT_COLORS`). Solo la Tartaruga ha `COVERS_HAIR: true` (cappuccio).
- Testi per ogni animale: `animal-<a>`, `piece-<a>-head|body|back`, `head-piece-<a>`, `body-piece-<a>`, `back-piece-<a>` (nomi dal disegno: Gattino, Cagnolino, Tartaruga, Coniglietto, Criceto, Pappagallino).

- [ ] **Step 1:** implementare i 15 pezzi (5 teste, 5 dorsi, 5 tute) sulla struttura di P2-T4. Disegni originali.
- [ ] **Step 2:** test: `it('has a text for every animal, piece and option name')` di P2-T5 copre da sé i testi dei cinque animali nuovi; `costumes.test.ts` già copre ogni `Animal` (tabelle complete, geometrie finite, sotto 400 triangoli); `avatar.test.ts`: `it('draws a different figure for every animal piece')` (conteggi o colori distinti per i sei animali in ciascun posto); `it('hides the hair only under the turtle hood')`; `tickets.test.ts`: `ALL_PIECES` ha 18 pezzi e `completeAnimals` con i tre pezzi di un animale qualsiasi dà quell'animale; `Laptop.test.tsx`: `it('lists the six animals with three pieces each')`; `Creator.test.tsx`: `it('mixes pieces of different animals')` (testa del Cagnolino, tuta della Tartaruga, dorso del Criceto) e `it('shows one card per complete animal')`.
- [ ] **Step 3:** `npm run texts`, gate mirato; controllo nel browser dei sei animali a 3 dimensioni di schermo, in città, in stanza e in monopattino, con il pannello del personaggio aperto (nessun pezzo tagliato dai bordi, la Tartaruga senza capelli, gli altri con i capelli sotto le orecchie). Commit `feat: add the dog, turtle, bunny, hamster and parrot costumes`.

### Task P3-T2: chiusura della fase 2

- [ ] **Step 1:** gate completo dal `gate-runner`. Tutto verde.
- [ ] **Step 2:** decidere la prova `?fps`: contare i triangoli aggiunti al personaggio con il peggior travestimento (`trianglesOf(createAvatar(look).root)` meno quelli del look senza pezzi, e il massimo in `costumes.test.ts`), più quelli della scrivania e della cornice. Se il personaggio o la stanza crescono di oltre il 20% rispetto a `DEFAULT_LOOK_VERTICES` o alla stanza di oggi, chiedere a Mara una prova con `?fps` (p95 al massimo 34 ms), altrimenti dirle il numero e che la prova non serve.
- [ ] **Step 3:** riscrivere i documenti del punto 7 del disegno: disegno di base `2026-12-30-character-and-tickets-design.md` (sezioni 4 e 5, rimando a questo disegno), disegno del gioco `2026-12-26-top-pop-ville-design.md` (sezione 5.7: armadio a quattro schede, portatile, niente moneta ma un biglietto al giorno), piano della prima versione `2026-12-26-top-pop-ville-first-version.md` (Task 23: posti di scrivania e cornice), `docs/game-notes.md`, `MEMORY.md`, `phase2-state.md`, Archivist. Commit `docs: close phase 2`.
- [ ] **Step 4:** proporre a Mara il prompt per la sessione successiva (F5 o fase 3) e il push con il suo sì.
