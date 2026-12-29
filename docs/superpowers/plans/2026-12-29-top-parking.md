# Top Parking in città: piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Le caselle si spuntano solo nel file del repository, mai nella copia su Workspace.

**Goal:** toccare il cartello blu con la P nel parcheggio, giocare a Top Parking e, vinto il livello 9, vedere arrivare la maestra con la sua auto.

**Architecture:** il puzzle resta un programma a sé, copiato in `public/top-parking` e aperto in un iframe con la strada già fatta per Vasco (`playsGame`, registro `GUESTS`, adattatore). La città conserva lo stato del gioco in un campo del salvataggio. Un tipo di passo nuovo, `play`, è finito quando quel campo contiene il livello atteso: se ne accorge lo store della città a ogni cambiamento, non il riquadro.

**Tech Stack:** quello della prima versione (Preact 11, Three.js 0.188, Vite 8, Vitest 4, zod solo in sviluppo). Nessuna dipendenza nuova.

**Spec:** `docs/superpowers/specs/2026-12-29-top-parking-design.md`. In caso di dubbio vince la spec.

Stato: **approvato da Mara il 29 dicembre 2026**. Ogni pubblicazione chiede un sì suo.

## In breve, per Mara

| Gruppo | Che cosa vedi e provi | Task |
|---|---|---|
| **1. Tasto indietro del telefono.** Si può fare subito | Giochi con Vasco, premi indietro e sei di nuovo in città, con i fiori salvati | 1-2 |
| **2. Il parcheggio.** Quando la scuola è costruita, prima di pubblicarla | Il cartello blu, il puzzle, la maestra liberata e la sua auto nel parcheggio | 3-8 |

**Quando servirà una tua risposta**

- Fine del gruppo 1: il sì a pubblicare, poi la prova sul Pocophone.
- Prima del gruppo 2: il disegno della scuola, che dice quale maestra è bloccata, chi lo racconta e con quali frasi.
- Fine del gruppo 2: un altro sì a pubblicare, poi la prova sul Pocophone.

**Scelte del piano dove il disegno lasciava libertà**

1. È **una missione sola**: vinto il livello 9, l'auto e la maestra compaiono insieme, a metà missione. Il disegno proponeva di dividerla in due, o un modo equivalente; ma con due missioni si vedrebbe l'auto senza la maestra finché la seconda non comincia.
2. Il cartello sta al bordo sinistro del parcheggio, a x -7.3 e z 27.4. Misurato: restano 1,6 unità dal pino e 1,7 dalla prima auto, quindi si passa.
3. Con il tasto indietro il gioco ha fino a un secondo per mandare l'ultimo stato. Così un livello vinto un attimo prima non si perde.
4. Il gruppo 2 non comincia prima della scuola: ogni pubblicazione di altro lavoro porterebbe online anche il parcheggio.

## Global Constraints

Valgono i vincoli della prima versione (`docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`, "Global Constraints"). In più, o da ripetere:

- Lavoro su `main`, commit con percorsi espliciti e senza Claude come coautore. Un file modificato da un'altra sessione non si tocca: prima si chiede a Mara.
- **Nessun push senza un sì nuovo di Mara, ogni volta.** Il sì a questo piano non vale per pubblicare. Prima di chiederlo si elencano i commit degli altri lavori che andrebbero online.
- Prima il codice, poi i test, poi una sola esecuzione. Niente TDD: regola di Mara, prevale sulla skill.
- **Chiusura di ogni task:** `npx vitest related --run <file cambiati>` con i test nuovi; `npx vitest run src/sheets` se è cambiato un JSON; `npm run lint`; `npm run typecheck`; `npm run build`; commit con il messaggio indicato. Atteso: zero errori. La suite intera solo prima di un push.
- Node 22.24.0. Solo porte 5197 e 5196. Python non c'è.
- Non si toccano `../fiori`, `../top-pet`, la cornice viola, le regole di stallo di `stepWalker`.
- `public/top-parking` e `src/top-parking` non si modificano mai a mano e si aggiornano solo per scelta. Una modifica al gioco si fa in `../top-parking`, dopo averla chiesta. I livelli non si toccano.
- I progressi del Lab (`top-parking-v1`) non si leggono e non si copiano.
- Il salvataggio resta alla **versione 1**. Nessun errore del parcheggio può far perdere i progressi della città o dei fiori.
- L'immagine del cartello scelta da Mara non entra nel repository.
- Testi in italiano, nelle schede e in `docs/content/texts.md`, al massimo 140 caratteri. Codice in inglese, senza commenti salvo la documentazione delle funzioni pubbliche.
- Build sotto i 5 MB. Pocophone: p95 al massimo 34 ms.
- La perdita del 3D non chiude il gioco. La pausa segue solo la pagina nascosta, mai `blur`.

## Review Focus

Situazioni che il disegno nomina appena o non nomina, dalla più probabile. Ognuna ha un test nel task indicato.

1. **Gioco chiuso con "Torna in città" e poi tasto indietro:** nella cronologia non resta una voce in più, nemmeno se il gioco si riapre subito. Task 1.
2. **Pagina ricaricata con il gioco aperto:** si riparte in città e la voce rimasta non mangia una pressione del tasto indietro. Task 1.
3. **Livello 9 vinto e gioco chiuso, o pagina ricaricata, un attimo dopo:** il passo risulta fatto. Task 1 per l'ultimo stato, Task 5 per il passo.
4. **Pannelli della storia arrivati mentre si gioca:** non coprono il puzzle e si leggono all'uscita. Task 5.
5. **Bambino fermo nel posto al centro quando compare l'auto:** ne esce camminando, non resta incastrato. Task 7.

## Mappa dei file

| File | Responsabilità |
|---|---|
| `src/app/back-button.ts` | la voce di cronologia che fa funzionare il tasto indietro. È l'unico file che usa `history` |
| `src/app/use-guest.ts`, `src/app/guests/index.ts` | apertura e uscita, uguali per ogni gioco ospite |
| `public/top-parking/`, `src/top-parking/top-parking-bridge.ts` | copia del gioco e del suo ponte, fatta dallo script |
| `src/core/top-parking.ts` | forma del salvataggio, riparazione, livello finito. Non importa il ponte |
| `src/app/guests/top-parking.ts` | adattatore |
| `src/core/story.ts` | passo `play`, vittorie da riconoscere, cartello aperto o chiuso |
| `src/core/{spots,lines,check-catalog}.ts` | cose all'aperto che aprono un gioco |
| `src/scene/shapes/street.ts` | cartello e auto della maestra |

**Parole:** per Mara e sullo schermo "capitolo" è una parte grande del gioco (primo, secondo). Qui una missione è un `chapter` del codice, e nei passi tecnici "capitolo" vuol dire sempre `chapter`.

## Tipi condivisi

```ts
interface TopParkingGame { levels: Record<string, unknown>; won: string[]; [key: string]: unknown }
interface TopParkingSave { state: TopParkingGame | null }

type PlayStep = StepBase & { kind: 'play'; node: string; game: 'top-parking'; level: string; changes?: Change[] };
type WinAction = { type: 'win'; game: 'top-parking'; level: string };

interface GuestHandle {
  key(key: ControlKey, isDown: boolean): void;
  pause(isPaused: boolean): void;
  leave(): void;
  close(): void;
}
```

`StepBase`, `Change` e `ControlKey` stanno per i campi comuni dei passi, il cambiamento `{ node, variant }` e il tipo dei tasti che il codice ha già: si usano i nomi esistenti. `leave` chiede al gioco di salvare e chiudersi: gli stati che arrivano si salvano ancora, e `onClose` segue entro un secondo. `close` resta com'è oggi: quello che arriva dopo non cambia niente.

---

## Gruppo 1. Il tasto indietro del telefono

Non dipende dalla scuola. Vale subito per Vasco.

### Task 1: Il tasto indietro riporta in città

**Files:**
- Create: `src/app/back-button.ts`
- Modify: `src/app/use-guest.ts`, `src/app/guests/{index,flower-shop}.ts`, `src/main.tsx`
- Test: `src/app/back-button.test.ts`, `src/app/guests/flower-shop.test.ts`, `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `useGuest(game, controls): GuestPlay`, `GUESTS`.
- Produces: `watchBack(onBack: () => void): () => void`, `dropLeftoverEntry(): void`, `GuestHandle.leave()`.

- [ ] **Step 1: cronologia.** `watchBack` aggiunge una voce segnata con `history.pushState({ ...history.state, isGuestOpen: true }, '')`, senza cambiare l'indirizzo. Alla `popstate` che lascia quella voce chiama `onBack` una volta sola. La funzione restituita smette di ascoltare e, se la voce corrente è ancora quella segnata, la toglie con `history.back()`. Quel ritorno è asincrono: un `watchBack` chiamato nel frattempo aspetta la sua `popstate` prima di aggiungere la voce, e non la scambia per il tasto indietro. La presenza della voce si legge da `history.state`, che resta vero anche dopo un ricaricamento o il tasto avanti.
- [ ] **Step 2: voce rimasta.** `dropLeftoverEntry`, chiamata una volta in `src/main.tsx` prima di disegnare, torna indietro di una voce se la pagina è ripartita su quella segnata. Un `watchBack` chiamato subito dopo aspetta anche questo ritorno.
- [ ] **Step 3: uscita.** `GuestHandle` prende `leave()`. Nell'adattatore dei fiori chiama `shop.close()` senza alzare `isClosing`. In `useGuest`, a gioco aperto, `watchBack(handle.leave)`; la pulizia dell'effetto smette di guardare, qualunque sia il motivo della chiusura (uscita, errore, scheda superata).
- [ ] **Step 4: test.** In `back-button.test.ts`, con la cronologia di jsdom:

```ts
it('adds one entry and calls back once', async () => {
  const before = history.length;
  watchBack(onBack);
  expect(history.length).toBe(before + 1);
  history.back();
  await vi.waitFor(() => expect(onBack).toHaveBeenCalledOnce());
  expect(history.state?.isGuestOpen).toBeUndefined();
});

it('removes its entry when the game closes in another way', async () => {
  watchBack(onBack)();
  await vi.waitFor(() => expect(history.state?.isGuestOpen).toBeUndefined());
  expect(onBack).not.toHaveBeenCalled();
});

it('keeps a game reopened at once', async () => {
  watchBack(first)();
  watchBack(second);
  await vi.waitFor(() => expect(history.state?.isGuestOpen).toBe(true));
  expect(second).not.toHaveBeenCalled();
  history.back();
  await vi.waitFor(() => expect(second).toHaveBeenCalledOnce());
  expect(first).not.toHaveBeenCalled();
});

it('drops the entry left by a reload', async () => {
  history.pushState({ isGuestOpen: true }, '');
  dropLeftoverEntry();
  await vi.waitFor(() => expect(history.state?.isGuestOpen).toBeUndefined());
});
```

  Nel terzo test l'attesa deve partire dopo la `popstate` del primo ritorno, altrimenti legge la voce vecchia. Adattatore: dopo `leave()` lo stato mandato dal gioco si salva e `onClose` arriva; dopo `close()` lo stesso messaggio non cambia niente. App: con Vasco aperto, `history.back()` riporta alla città e l'ultimo stato è nel salvataggio; con Vasco ancora in caricamento la città torna entro un secondo; una scheda superata chiude il gioco e toglie la voce.
- [ ] **Step 5: chiusura.** `feat: close a guest game with the back button of the phone`.

### Task 2: Chiusura del gruppo 1

- [ ] **Step 1: controlli.** Suite intera, lint, typecheck, build e `npm run check:dist` con l'agente `gate-runner`. Atteso: zero errori, `dist` sotto i 5 MB.
- [ ] **Step 2: browser**, sulla build servita con `npm run preview`: apri Vasco e premi indietro; esci con il suo pulsante e controlla che un solo indietro lasci la città, come oggi; esci e riapri subito; ricarica con il gioco aperto. Con Vasco aperto `history.length` cresce di uno solo: l'iframe non aggiunge voci sue.
- [ ] **Step 3: note.** `docs/game-notes.md`, MEMORY.md, scheda su Workspace, Archivist `guest-games`. Commit `docs: record the back button of the guest games`.
- [ ] **Step 4: sì di Mara a pubblicare**, con l'elenco di tutti i commit che andrebbero online. Poi il push.
- [ ] **Step 5: Pocophone**, nel browser e nel gioco installato: il tasto indietro da Vasco riporta in città, due volte di fila. Chrome può saltare le voci aggiunte senza un tocco: se succede si corregge prima del gruppo 2.

---

## Gruppo 2. Il parcheggio

**Comincia solo se** la scuola è costruita e il suo disegno, approvato da Mara, dice: id della maestra bloccata, storia e capitolo della missione, chi racconta che manca, frasi, obiettivi e aiuti dei passi. Si pubblica con la scuola, con un sì.

### Task 3: Copia del gioco e salvataggio

**Files:**
- Create: `src/core/top-parking.ts`, `tools/build/top-parking-copy.test.ts`; dallo script `public/top-parking/` e `src/top-parking/top-parking-bridge.ts`
- Modify: `eslint.config.js`, `src/core/state.ts`, `src/save/{validate,storage}.ts`
- Test: `src/core/top-parking.test.ts`, `src/save/{validate,storage}.test.ts`, `src/app/game.test.ts`

**Interfaces:**
- Produces: `NEW_TOP_PARKING: TopParkingSave`, `repairTopParking(value: unknown): TopParkingSave`, `isLevelFinished(save: TopParkingSave, level: string): boolean`, `GameState.topParking: TopParkingSave`, `TOP_PARKING_KEY = 'top-pop:top-parking'`.

- [ ] **Step 1: prima prova dello script.** `git status` pulito in `../top-parking` e nei percorsi di arrivo, poi `node ../top-parking/integrazione/sync-top-parking.mjs`. Atteso: cambiano solo `public/top-parking/` e `src/top-parking/`; non c'è `sw.js`; `VERSION.json` porta il commit di `../top-parking`; la prima riga del ponte dice di non modificarlo. Una seconda esecuzione cambia al massimo la data in `VERSION.json`. Se lo script sbaglia ci si ferma: si corregge in `../top-parking`, dopo aver chiesto.
- [ ] **Step 2: guardie.** `'public/top-parking'` in `globalIgnores`. `top-parking-copy.test.ts` segue `flower-shop-copy.test.ts` e in più controlla che `sw.js` manchi e che `p035` sia il nono livello di `public/top-parking/levels.js`.
- [ ] **Step 3: salvataggio.** `repairTopParking` non rifiuta mai: se `state` è un oggetto resta intero, con `levels` che diventa `{}` se non è un oggetto e `won` che tiene solo i testi, senza doppioni; ogni altro valore dà `state: null`. `isLevelFinished` usa `Object.hasOwn(levels, level)`. In `validate.ts` il campo si ripara come `flowerShop`, fuori da `readProgress`. In `storage.ts` la seconda copia segue quella dei fiori: si scrive solo se `state` non è `null`, si legge se il campo manca o se il salvataggio è vuoto o illeggibile. I due giochi si recuperano ognuno per conto suo.
- [ ] **Step 4: test.**

```ts
expect(repairTopParking(undefined)).toEqual({ state: null });
expect(repairTopParking({ state: 'x' })).toEqual({ state: null });
expect(repairTopParking({ state: { levels: [], won: ['p001', 3, 'p001'], extra: 1 } })).toEqual({ state: { levels: {}, won: ['p001'], extra: 1 } });
expect(isLevelFinished({ state: { levels: { p035: {} }, won: [] } }, 'p035')).toBe(true);
expect(isLevelFinished({ state: { levels: {}, won: [] } }, 'toString')).toBe(false);
expect(isLevelFinished(NEW_TOP_PARKING, 'p035')).toBe(false);
```

  Salvataggi: `src/save/fixtures/v1.json`, che non ha il campo, si carica con `NEW_TOP_PARKING` e tutto il resto uguale; con `topParking: 7` storie, oggetti e fiori restano uguali; senza il campo ma con la seconda copia tornano i livelli; una seconda copia rovinata vale come assente; una partita nuova non scrive `top-pop:top-parking`; un `top-parking-v1` già sul dispositivo non cambia niente.
- [ ] **Step 5: chiusura.** `feat: bring the parking game and its save`.

### Task 4: Adattatore e testi per ogni gioco

**Files:**
- Create: `src/app/guests/top-parking.ts`
- Modify: `src/core/names.ts`, `src/app/guests/index.ts`, `src/app/use-guest.ts`, `src/app/App.tsx`, `src/ui/GuestGame.tsx`, `src/sheets/texts/interface.json`, `docs/content/texts.md`
- Test: `src/app/guests/top-parking.test.ts`, `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `openTopParking({ container, url, state, sound, reducedMotion, onState, onClose, onError })` e `isTopParkingState` dal ponte; `GuestHandle` (Task 1); `TopParkingSave` (Task 3).
- Produces: `openTopParkingGuest: GuestOpener`; `GUEST_GAMES = ['flower-shop', 'top-parking']`; `GuestPlay.failed: GuestName | null` al posto di `hasFailed`; `GuestGame({ texts, guest, container })`.

- [ ] **Step 1: adattatore**, come quello dei fiori: stessi tasti, pagina in `top-parking/`, suono e movimento decisi dalla città all'apertura, stato oltre i 100.000 caratteri ignorato. Ogni `onState` diventa un `game.change` del solo `topParking`. La parte uguale nei due adattatori (tasti, limite, `leave`, `close`) si scrive una volta, in un file accanto a loro.
- [ ] **Step 2: testi.** `guest-loading` e `guest-failed` diventano `guest-loading-flower-shop` e `guest-failed-flower-shop`, con le frasi di oggi. Nuove: `guest-loading-top-parking` "Un attimo, si sta liberando un posto…" e `guest-failed-top-parking` "Il parcheggio è pieno. Riprova tra poco." `GuestGame` e l'avviso scelgono la chiave dal nome del gioco.
- [ ] **Step 3: test.** Prima apertura: `openTopParking` riceve `state: null`. Riapertura: riceve l'ultimo stato salvato. `onState` cambia `topParking` e lascia `flowerShop` identico (`toBe`). Uno stato che `isTopParkingState` rifiuta, o troppo lungo, lascia il salvataggio com'era. Un tasto della console arriva premuto e poi lasciato, e il pulsante non prende il focus. Errore `timeout`: si torna in città con la frase del parcheggio; quella di Vasco resta la sua. Pagina nascosta: `pause(true)`; `blur` non fa niente. Suono spento in città: `sound: false`.
- [ ] **Step 4: chiusura.** `feat: open the parking game from the city`.

### Task 5: Il passo che aspetta un livello

**Files:**
- Modify: `src/core/{schema,story,look,playthrough,check-catalog}.ts`, `src/app/game.ts`, `src/test/with-steps.ts`, `tools/build/top-parking-copy.test.ts`
- Test: `schema`, `story`, `look`, `playthrough`, `check-catalog` in `src/core`; `src/app/game.test.ts`, `src/app/story.test.tsx`

**Interfaces:**
- Consumes: `isLevelFinished` (Task 3), `advanceStory`, `activeChanges`, `listChangeableNodes`.
- Produces: `PlayStep` e `WinAction`; `settleWins(state: GameState, catalog: Catalog): StoryResult`; `isGameOpen(state: GameState, catalog: Catalog, node: string): boolean`; `playStep(node, level, changes?)` in `with-steps.ts`.

- [ ] **Step 1: passo.** `play` entra in `stepSchema`; `game` è un letterale, perché solo il parcheggio ha livelli. `isServedBy` lo serve con la `WinAction` uguale per gioco e livello; `solvingAction` restituisce quella; `actionArea` usa `areaOfNode`. `interactWithStory` e `stepPanel` restano come sono: per `play` danno `null`, così il tocco apre il gioco.
- [ ] **Step 2: cambiamenti.** `activeChanges` aggiunge i `changes` di un passo `play` da quando è superato: è in corso un passo successivo dello stesso capitolo, oppure il capitolo è finito. Vengono prima dei cambiamenti del capitolo. `listChangeableNodes` li comprende.
- [ ] **Step 3: vittorie.** `settleWins` applica `win` a ogni passo `play` in corso il cui livello è finito, finché non ne resta nessuno, e unisce gli eventi in ordine. In `createGame` vale per `change` e `story`, prima di salvare: vittoria e avanzamento finiscono in **un solo salvataggio**, e gli eventi seguono la stessa coda di `story`. Un cambiamento della sola posizione non la chiama. Al caricamento e in `continueHere` avanza senza mandare eventi; il risultato si scrive con il primo salvataggio, e rifarlo dà lo stesso stato.
- [ ] **Step 4: cartello aperto.** `isGameOpen` è vero se nessun passo `play` nomina il nodo (così Vasco non cambia), oppure se almeno uno di quelli che lo nominano è in corso o superato.
- [ ] **Step 5: regole del catalogo.** Un passo `play` vuole: un nodo che esiste e con lo stesso `playsGame`; `level` non vuoto; `changes` validi; non essere il primo del capitolo, perché da un gioco un capitolo non comincia. Il test della copia controlla che ogni `level` delle storie sia in `levels.js`.
- [ ] **Step 6: test.** Con un `talk`, poi `playStep('sign', 'p035', [{ node: 'teacher-car', variant: 'teacher' }])` con id `play-sign`, poi un altro `talk`. `playing(...levels)` è lo stato con il passo `play` in corso e quei livelli finiti:

```ts
expect(settleWins(playing('p034'), catalog)).toEqual({ state: playing('p034'), events: [] });
const { state, events } = settleWins(playing('p035'), catalog);
expect(events.map(({ type }) => type)).toEqual(['stepDone']);
expect(activeChanges(playing(), catalog)).toEqual([]);
expect(activeChanges(state, catalog)).toContainEqual({ node: 'teacher-car', variant: 'teacher' });
expect(isGameOpen(beforeMission, catalog, 'sign')).toBe(false);
expect(isGameOpen(playing(), catalog, 'sign')).toBe(true);
expect(isGameOpen(state, catalog, 'sign')).toBe(true);
expect(isGameOpen(beforeMission, catalog, 'counter')).toBe(true);
```

  Livello già vinto quando il primo `talk` finisce: una sola `story` porta all'ultimo `talk`, con due `stepDone`. Due storie che aspettano lo stesso livello avanzano entrambe. Un `onState` che vince scrive una volta sola sul dispositivo. Salvataggio con livello vinto e passo ancora `play`: dopo il caricamento e dopo `continueHere` il passo in corso è l'ultimo `talk`. Lo stesso stato ricevuto due volte non manda altri eventi. In `App`, con il gioco aperto, un pannello della storia aspetta e compare dopo l'uscita.
- [ ] **Step 7: chiusura.** `feat: add a story step that waits for a level`.

### Task 6: Il cartello nel parcheggio

**Files:**
- Modify: `src/core/{names,look,spots,lines,check-catalog}.ts`, `src/scene/city.ts`, `src/scene/shapes/{street,index}.ts`, `src/sheets/pieces/town.json`, `docs/content/texts.md`
- Test: `spots`, `lines`, `look`, `check-catalog` in `src/core`; `src/scene/city.test.ts`, `src/app/interactions.test.ts`, `src/sheets/town.test.ts`

**Interfaces:**
- Consumes: `isGameOpen` (Task 5), `visitUsableNode`, `describeVisit`.
- Produces: `listTouchableNodes(catalog: Catalog): string[]` in `look.ts`, usata da `src/scene/city.ts` al posto di `listUsedNodes`: nodi dei passi `use` e nodi dei tappeti con `playsGame`; forma `parking-sign`.

- [ ] **Step 1: cose all'aperto.** In `listVisitables` un nodo di un tappeto con `playsGame` passa da `visitUsableNode` con l'ancora del tappeto. È `isNeeded` se un passo `play` in corso lo nomina. Finché `isGameOpen` è falso il `Visitable` non porta `playsGame`: il tocco mostra la frase e non apre niente.
- [ ] **Step 2: testi del pulsante.** `describeVisit` cerca il nodo anche tra quelli dei tappeti, non solo nelle stanze. Aperto dice "Gioca con {name}", anche quando la missione lo chiede; chiuso dice "Guarda: {name}" e mostra la frase. Un nodo che serve a un passo `use` resta "Usa".
- [ ] **Step 3: regole.** Su un tappeto `playsGame` è permesso se il nodo ha anche `name`, `lines` e `block` e se ci si arriva; solo in quel caso, oltre a `friend-house`, sono permesse le `lines`. Le sorprese del giorno continuano a rifiutare `playsGame`.
- [ ] **Step 4: forma.** `parking-sign` in `street.ts`, con i soli pezzi di `kit.ts` e senza immagini: palo grigio (`asphalt`), rettangolo in piedi con angoli tondi (`blue`), filo bianco lungo il bordo, P bianca fatta di un'asta e mezzo anello. La P guarda verso z positivo, dove passa il bambino. Alto circa una volta e mezza il bambino, così si riconosce da lontano.
- [ ] **Step 5: nodo** in `town.json`:

```json
{ "id": "parking-sign", "shape": "parking-sign", "x": -7.3, "z": 27.4, "name": "il parcheggio", "playsGame": "top-parking", "block": { "radius": 0.3 }, "lines": [{ "text": "Il parcheggio è tutto un incastro. Per ora non si muove nessuno." }] }
```

  Finché nessun passo lo nomina il cartello risulta aperto: Task 6 e Task 7 si pubblicano insieme.
- [ ] **Step 6: test.** `before`, `during` e `after` sono i `Visitable` del nodo `sign` prima, durante e dopo la missione:

```ts
expect(before).not.toHaveProperty('playsGame');
expect(describeBefore).toMatchObject({ label: 'Guarda: il parcheggio', line: 'Per ora non si muove nessuno.' });
expect(during).toMatchObject({ isNeeded: true, playsGame: 'top-parking' });
expect(describeDuring).toMatchObject({ label: 'Gioca con il parcheggio', line: null });
expect(after).toMatchObject({ playsGame: 'top-parking' });
expect(after).not.toHaveProperty('isNeeded');
```

  Regole: un nodo su un tappeto con `playsGame` e senza `name`, senza `lines` o senza `block` dà ogni volta un errore. Città vera: a (-7.3, 29.2) si arriva a piedi e in bici, e i test sulle fessure di `town.test.ts` passano senza eccezioni nuove. Un tocco sul cartello in 3D lo trova.
- [ ] **Step 7: chiusura.** `feat: add the parking sign that opens a game`.

### Task 7: La maestra e la sua auto

**Files:**
- Modify: `src/scene/shapes/street.ts`, `src/core/names.ts`, `src/sheets/pieces/town.json`, la scheda della storia indicata dal disegno della scuola, `docs/content/texts.md`
- Test: `src/scene/shapes/shapes.test.ts`, `src/sheets/town.test.ts`, `src/core/playthrough.test.ts`, `src/app/story.test.tsx`

**Interfaces:**
- Consumes: passo `play` e i suoi `changes` (Task 5), nodo `parking-sign` (Task 6), maestra e frasi dal disegno della scuola.

- [ ] **Step 1: auto.** La forma `car` prende la variante `teacher`: carrozzeria `red` e, sul tetto, un disco bianco con una mela rossa e la foglia verde, come nel puzzle. Le altre auto non cambiano. Nodo `teacher-car` a x 0, z 27.6, `variant: "hidden"`, blocco 0.9 per 1.6: è il posto libero al centro.
- [ ] **Step 2: missione**, in quest'ordine: il dialogo in cui qualcuno racconta che manca una maestra; `play` con `node: "parking-sign"`, `game: "top-parking"`, `level: "p035"` e `changes: [{ "node": "teacher-car", "variant": "teacher" }]`; `talk` con la maestra, con un `cast` che la mette nel posto libero accanto, a x -2.2, rivolta verso il lato aperto. Finita la missione la maestra va dove dice il disegno della scuola; l'auto resta.
- [ ] **Step 3: test.** Prima della vittoria: niente auto, niente maestra nel parcheggio. Dopo `p035`: auto visibile e solida, maestra raggiungibile dal cartello, segno della storia su di lei. Missione finita e pagina ricaricata: l'auto c'è ancora e il cartello apre il gioco. `playthrough` finisce la missione nuova. Giocatore a (0, 27.6) quando l'auto compare: con la croce verso il lato aperto ne esce, e al caricamento `findFreePoint` lo mette fuori.
- [ ] **Step 4: sguardo.** Schermate del parcheggio prima e dopo, di giorno e di notte, da computer e a 393x851. Si mandano a Mara.
- [ ] **Step 5: chiusura.** `feat: free the teacher from the car park`.

### Task 8: Ricomincia da capo, senza rete, prove finali

**Files:**
- Modify: il codice dei Task 22 e 28 della prima versione. Se uno dei due non è ancora costruito, la sua parte qui sotto passa a lui e si annota nel piano della prima versione.

- [ ] **Step 1: "Ricomincia da capo"** (Task 22) svuota `topParking` e toglie `top-pop:top-parking`. Test: la prima apertura successiva riceve `state: null`, anche dopo aver ricaricato la pagina.
- [ ] **Step 2: copia dei progressi e senza rete** (Task 28). "Apri una copia" sostituisce anche la seconda copia del parcheggio, o la toglie se nella copia manca. `top-parking/` resta fuori dalla risposta di riserva della città, i suoi file si tengono sul telefono e `isUsable` accetta HTML da quella cartella solo per la pagina del gioco. Test come quelli di `flower-shop/`. Commit dei primi due passi: `feat: reset the parking game and keep it offline`.
- [ ] **Step 3: controlli.** Suite intera, lint, typecheck, build e `npm run check:dist` con `gate-runner`. Atteso: zero errori, `dist` vicino a 3,5 MB e sotto i 5 MB. Revisione di sicurezza sui messaggi tra città e iframe e sullo stato ricevuto.
- [ ] **Step 4: browser**, sulla build servita con `npm run preview`, un esito scritto per ognuna:
  - salvataggio vecchio senza campo, e con campo rovinato;
  - prima apertura, uscita a metà livello, pagina ricaricata con il gioco aperto;
  - gioco che non risponde (cartella rinominata nella sola `dist`) e rete spenta;
  - croce, A e B della console, anche con un tasto tenuto premuto durante l'uscita;
  - tasto indietro; suono spento in città;
  - livello 9 vinto durante la missione, e già vinto quando il passo comincia.
- [ ] **Step 5: note.** `docs/game-notes.md`, `docs/content/world-ideas.md`, MEMORY.md, Workspace, Archivist `guest-games`. Commit `docs: record the parking game in the city`.
- [ ] **Step 6: sì di Mara a pubblicare**, con l'elenco di tutti i commit che andrebbero online. Poi il push.
- [ ] **Step 7: Pocophone.** Mara gioca dal cartello alla maestra, prova il tasto indietro e guarda l'auto. Misura vicino al parcheggio, con l'auto visibile: p95 al massimo 34 ms.
