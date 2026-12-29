# Il vaso di Vasco in città: piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Le caselle si spuntano solo nel file del repository, mai nella copia su Workspace.

**Goal:** giocare a "Il vaso di Vasco" dal negozio di Fiorenza, vedere in città i fiori scelti nel gioco e ricevere un seme con la storia "Il girasole testardo".

**Architecture:** il gioco dei fiori resta un programma a sé, copiato in `public/flower-shop` e aperto in un iframe dello stesso sito. Una cosa in una stanza dichiara quale gioco apre (`playsGame`); un registro collega il nome del gioco al suo adattatore. La città conserva lo stato del gioco in un campo del salvataggio e ne ricava vasi e fiori con la stessa strada degli altri cambiamenti di aspetto.

**Tech Stack:** quello della prima versione (Preact 11, Three.js 0.188, Vite 8, Vitest 4, zod solo in sviluppo). Nessuna dipendenza nuova.

**Spec:** `docs/superpowers/specs/2026-12-28-flower-shop-design.md`. In caso di dubbio vince la spec.

Stato: **approvato da Mara il 29 dicembre 2026**, con le proposte alle tre domande del disegno. Il gruppo 1 è costruito e controllato al computer il 29 dicembre 2026; manca la prova di Mara sul telefono. Il gruppo 2 parte dopo la F4.

## In breve, per Mara

| Gruppo | Che cosa vedi e provi | Task |
|---|---|---|
| **1. Si gioca dalla città**, subito dopo la F3 | Il negozio si apre, tocchi Vasco e giochi. Esci e sei davanti al banco, con tutto salvato | 1-4 |
| **2. Vasi e storia**, dopo la F4 | I tuoi fiori davanti al negozio, "Il girasole testardo", il seme in regalo | 5-8 |

**Quando servirà una tua risposta**

- Fine del gruppo 1: il sì a pubblicare, poi la prova sul Pocophone.
- Fine del gruppo 2: lo stesso.

**Scelte del piano dove il disegno lasciava libertà**

1. Il piano segue le proposte alle tre domande. Se rispondi in un altro modo: domanda 1, si sposta il gruppo 1; domanda 2, il gruppo 1 va fatto insieme al gruppo 2 e il negozio prende una condizione in `opens`; domanda 3, dallo Step 4 del Task 2 sparisce la lettura di `fiori.v1`.
2. Fiorenza si sposta a sinistra della porta, perché dalla porta si apra il negozio e non parta la sua frase, e perché a destra stanno i vasi e il girasole. Si sposta con lei il punto d'arrivo della consegna di Nilo.
3. Nel riquadro del gioco Invio vale A ed Esc vale B, come sulla console.
4. Finché il gioco è aperto spariscono anche "Torna al Lab" e "Schermo intero", che su una pagina piccola lo coprirebbero.

## Global Constraints

Valgono i vincoli della prima versione (`docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`, "Global Constraints"). In più, o da ripetere:

- Lavoro su `main`, commit con percorsi espliciti e senza Claude come coautore. **Nessun push di questo lavoro senza il sì di Mara.** Se un push di altro pubblicasse anche questi commit, si chiede prima.
- Prima il codice, poi i test, poi una sola esecuzione. Niente TDD: regola di Mara, prevale sulla skill.
- **Chiusura di ogni task:** `npx vitest related --run <file cambiati>` con i test nuovi; `npx vitest run src/sheets` se è cambiato un JSON; `npm run lint`; `npm run typecheck`; `npm run build`; commit con il messaggio indicato. Atteso: zero errori.
- Node 22.24.0. Solo porte 5197 e 5196. Python non c'è.
- Non si toccano `../fiori`, `../top-pet`, la cornice viola, le regole di stallo di `stepWalker`. I file copiati da `sync-flower-shop.mjs` non si modificano qui.
- Il salvataggio resta alla **versione 1**. Nessun errore dei fiori può annullare i progressi della città.
- **Il gruppo 1 si pubblica prima del Task 28 della prima versione.**
- Id di semi, piante e forme dei vasi non si rinominano mai. Mai in regalo: `mushroom`, `dandelion`, `waterlily`, `carrot`, `blueberry`.
- Testi in italiano, nelle schede, al massimo 140 caratteri. Codice in inglese, senza commenti salvo la documentazione delle funzioni pubbliche.
- Build sotto i 5 MB. Pocophone: p95 al massimo 34 ms.
- La perdita del 3D non chiude il gioco. La pausa segue solo la pagina nascosta, mai `blur`.

## Review Focus

Situazioni che il disegno nomina appena o non nomina, dalla più probabile. Ognuna ha un test nel task indicato.

1. **Tasto ancora premuto quando il gioco prende il focus:** non resta giù, né nel gioco né in città al ritorno. Task 2.
2. **Pagina ricaricata con il gioco aperto:** si riparte in città, con l'ultimo stato ricevuto. Task 2.
3. **Doppio tocco veloce su "Gioca con Vasco"**, o risposta che arriva quando il gioco è già chiuso: si apre un solo riquadro e la risposta tardiva non cambia niente. Task 2.
4. **Stato del gioco con voci sconosciute** (una pianta che la città non ha, un vaso di forma ignota, sette posti nel giardino): quel vaso è vuoto o classico, gli altri si vedono. Task 6.
5. **Seme già trovato nel gioco dopo l'inizio della storia:** il regalo si calcola alla fine del capitolo, sullo stato di quel momento. Task 5.

## Mappa dei file

| File | Responsabilità |
|---|---|
| `public/flower-shop/`, `src/flower-shop/flower-shop-bridge.ts` | copia del gioco e del suo ponte, fatta dallo script |
| `src/core/flower-shop.ts` | forma del salvataggio dei fiori, riparazione, semi del negozio, seme da regalare, contenuto dei vasi. Non importa il ponte |
| `src/app/guests/index.ts`, `src/app/guests/flower-shop.ts` | registro dei giochi ospiti e adattatore dei fiori |
| `src/app/use-guest.ts`, `src/ui/GuestGame.tsx` | apertura, chiusura, errore e riquadro, uguali per ogni gioco ospite |
| `src/scene/flower-shop-case.ts` | casetta che si apre |
| `src/scene/shapes/flower-shop.ts` | banco con Vasco, mensola, arredi, vasi, girasole |
| `src/scene/flower-cards.ts` | le sei figurine dei fiori, in un solo disegno |
| `src/sheets/stories/stubborn-sunflower.json` | la storia |

## Tipi condivisi

```ts
// src/core/names.ts
export const GUEST_GAMES = ['flower-shop'] as const;
export type GuestName = (typeof GUEST_GAMES)[number];

// src/core/flower-shop.ts
export interface FlowerShopGame { garden: unknown[]; potStyles: unknown[]; foundSeeds: unknown[]; [key: string]: unknown }
export interface FlowerShopSave { state: FlowerShopGame | null; seeds: string[] }
export const POT_STYLES = ['classic', 'forest', 'park', 'river', 'countryside', 'mountain'] as const;
export type PotStyle = (typeof POT_STYLES)[number];
export interface GardenPot { plant: string | null; style: PotStyle }

// src/app/guests/index.ts
export interface GuestHandle { key(key: ControlKey, isDown: boolean): void; pause(isPaused: boolean): void; close(): void }
export interface GuestSetup { container: HTMLElement; game: Game; onClose(): void; onError(): void }
export type GuestOpener = (setup: GuestSetup) => GuestHandle;
export const GUESTS: Record<GuestName, GuestOpener>;
```

`Game` è l'archivio di `src/app/game.ts`, `ControlKey` il tipo di `src/app/controls.ts`.

---

## Gruppo 1. Si gioca dalla città

### Task 1: Copia del gioco e campo del salvataggio

**Files:**
- Create: `public/flower-shop/**`, `src/flower-shop/flower-shop-bridge.ts` (dallo script), `src/core/flower-shop.ts`
- Modify: `src/core/state.ts`, `src/save/{validate,storage}.ts`, `src/app/App.tsx`, `eslint.config.js`
- Test: `src/core/flower-shop.test.ts`, `src/save/{validate,storage}.test.ts`, `src/app/App.test.tsx`, `tools/build/flower-shop-copy.test.ts`

**Interfaces:**
- Produces: `FlowerShopGame`, `FlowerShopSave`; `GameState.flowerShop: FlowerShopSave`; `NEW_FLOWER_SHOP: FlowerShopSave`; `repairFlowerShop(value: unknown): FlowerShopSave`; `FLOWER_SHOP_KEY = 'top-pop:flower-shop'` in `src/save/storage.ts`.

- [ ] **Step 1: copia.** Da questa cartella: `node ../fiori/integrazione/sync-flower-shop.mjs`. Si ferma se `../fiori` ha modifiche non salvate: in quel caso si avvisa Mara, non si tocca niente. ESLint ignora `public/flower-shop`; il ponte si ignora solo se non passa il lint.
- [ ] **Step 2: campo.** `newGame()` mette `flowerShop: { state: null, seeds: [] }`. `readProgress` lascia fuori `flowerShop` come `settings`, e `repairFlowerShop` si compone accanto a `repairSettings`: `state` oggetto si tiene intero e i tre elenchi mancanti o non elenchi diventano `[]`; ogni altro valore dà `null`; `seeds` tiene le stringhe, senza doppioni.
- [ ] **Step 3: seconda copia.** Una scheda rimasta aperta con la città di prima butta via il campo quando si tocca "Continua qui", e quella versione non si può più correggere. Quindi `saveGame`, dopo un salvataggio riuscito, scrive `flowerShop` anche in `FLOWER_SHOP_KEY`, **solo se `state` non è `null` o `seeds` non è vuoto**; un errore lì non cambia l'esito. `loadGame` la legge quando il campo `flowerShop` non c'è, **e anche quando il salvataggio manca o è rotto** (`empty`, `unreadable`); se il campo c'è, vale il campo, anche vuoto. "Ricomincia da capo", che arriva con il Task 22 della prima versione, deve cancellare anche questa chiave: si scrive una nota in quel task. Inoltre "Continua qui" ricarica sempre la pagina, non solo quando il salvataggio resta `stale`: così vale per ogni campo futuro.
- [ ] **Step 4: test.**

```ts
expect(repairFlowerShop(undefined)).toEqual({ state: null, seeds: [] });
expect(repairFlowerShop({ state: 'x', seeds: ['pumpkin', 3, 'pumpkin'] })).toEqual({ state: null, seeds: ['pumpkin'] });
expect(repairFlowerShop({ state: { garden: 'x', herbarium: ['a'] }, seeds: [] }).state)
  .toEqual({ garden: [], potStyles: [], foundSeeds: [], herbarium: ['a'] });
```

  In `validate.test.ts`: `src/save/fixtures/v1.json`, senza il campo, si apre con progressi uguali; un `flowerShop` rotto lascia uguali storie, stelle e impostazioni; un campo sconosciuto dentro `state` sopravvive a salvataggio e lettura. In `storage.test.ts`: un salvataggio riscritto senza `flowerShop` ritrova stato e semi dalla seconda copia; con il campo presente e vuoto la copia non conta; una copia rotta vale come assente; con il salvataggio rotto o assente e la copia sana piante e semi tornano, e il salvataggio dopo non li cancella; con i fiori vuoti si scrive una chiave sola, come vogliono `src/app/game.test.ts` e `src/preview/session.test.ts`. In `App.test.tsx`: "Continua qui" ricarica. In `flower-shop-copy.test.ts`: il commit di `public/flower-shop/VERSION.json` comincia con quello della prima riga del ponte; ci sono `index.html` e 120 file in `flowers/`.
- [ ] **Step 5: chiusura.** `npm run build` riporta il totale di `dist`: atteso circa 2,3 MB. `feat: add the flower shop game and its save field`.

### Task 2: La strada per un gioco ospite

**Files:**
- Create: `src/app/guests/{index,flower-shop}.ts`, `src/app/use-guest.ts`, `src/ui/GuestGame.tsx`
- Modify: `src/core/{names,schema,sheets,spots,lines,check-catalog}.ts`, `src/app/{App.tsx,controls.ts,use-visits.ts}`, `src/ui/{frame,interface}.css`, `src/sheets/texts/interface.json`
- Test: `spots`, `lines`, `check-catalog`, `controls`, `App`, `src/app/guests/flower-shop.test.ts`

**Interfaces:**
- Consumes: `FlowerShopSave` (Task 1); dal ponte `openFlowerShop`, `isFlowerShopState`.
- Produces: `playsGame?: GuestName` nei nodi delle schede e in `Visitable`; `Commands.key?(key: ControlKey, isDown: boolean): void`; `useGuest(game, controls): { guest: GuestName | null; hasFailed: boolean; open(name: GuestName): void; dismissFailure(): void; … }`; schermate `'guest'` e `'guest-failed'` in `App`.

- [ ] **Step 1: schede.** `playsGame` è ammesso solo nei nodi delle stanze; `checkCatalog` segnala un nodo senza nome o irraggiungibile: `checkInterior` oggi salta i nodi senza `lines` e `leadsTo`, quindi la condizione comprende anche `playsGame`. `listVisitables` tiene un nodo che ha `playsGame` anche senza frasi. Testo `play-with`: "Gioca con {name}"; lo sceglie `describeVisit` in `lines.ts`, che altrimenti direbbe "Guarda: Vasco".
- [ ] **Step 2: ordine di `open()`** in `use-visits.ts`: interazione della storia, poi `playsGame`, poi `areaBehind`, poi la frase.
- [ ] **Step 3: tasti.** Se i comandi collegati hanno `key`, `press` e `release` lo chiamano per ogni tasto, e nessun percorso chiama `steer`, `confirm` o `cancel`: nemmeno connessione, `releaseAll` e distacco, che oggi chiamano `steer`. I tasti giù stanno in un insieme che comprende Invio ed Esc; `releaseAll` li rilascia tutti, anche con `onPageLeft`, che scatta quando l'iframe prende il focus.
- [ ] **Step 4: adattatore dei fiori.** `url` è `${import.meta.env.BASE_URL}flower-shop/index.html`. Invio diventa `a`, Esc `b`. `state` passa solo se `isFlowerShopState`, altrimenti `null`; `seeds` sono quelli del salvataggio. `sound` è `!settings.muted`, `reducedMotion` è `game.isCalm`. `onState` chiama `game.change` su `flowerShop.state`. **Domanda 3:** se `flowerShop.state` è `null` si legge `localStorage['fiori.v1']`; se è uno stato valido diventa quello di partenza. La chiave si legge e basta: nessuna scrittura, e un errore di lettura vale come assente.
- [ ] **Step 5: riquadro e schermata.** Subito dopo la riga di `failure`: `if (guest && !isStale) screen = 'guest'`. Così vince su caricamento e 3D perso, e `useStory` e `useVisits` ricevono `'guest'` e non aprono niente. Una scheda diventata vecchia chiude il gioco. Subito dopo: `if (hasFailed && !isStale) screen = 'guest-failed'`; in questa schermata si collega `{ steer() {}, confirm: dismissFailure, cancel: dismissFailure }`, altrimenti A riaprirebbe il gioco sotto l'avviso. `'guest'` è fuori da `isRunning`, quindi il ciclo si ferma e riparte senza un primo salto di tempo. Spariscono segni, `Hud`, orologio, joystick, biglietto, `Visits` e `.first-row`; la cornice resta. Dietro l'iframe si legge `guest-loading`: "Vasco si sta lucidando il vaso…". `pause` segue `visibilitychange`. Alla chiusura il focus torna alla città e il giocatore è dov'era. Con un errore compare `Notice` con `guest-failed`: "Vasco fa un pisolino. Riprova tra poco." e il pulsante `close-panel`.
- [ ] **Step 6: test.** Le schede vere avranno un nodo `playsGame` solo dal Task 3: il test di `App` ne aggiunge uno a una copia del catalogo e sostituisce `GUESTS` con un ospite finto. Si controlla che: il gioco si apre dal nodo; due tocchi veloci aprono una volta sola; chiusura, errore e scheda vecchia portano alla schermata giusta; il 3D perso non chiude; A chiude l'avviso di errore e non riapre il gioco; una risposta dopo la chiusura non cambia lo stato; ricaricando si riparte in città con l'ultimo stato salvato. In `controls`:

```ts
controls.press('ArrowLeft');
controls.releaseAll();
expect(key.mock.calls).toEqual([['ArrowLeft', true], ['ArrowLeft', false]]);
expect(steer).not.toHaveBeenCalled();
```

  Nell'adattatore i messaggi in arrivo sono `new MessageEvent('message', { data, origin: location.origin, source: iframe.contentWindow })`, perché il `postMessage` di jsdom non dà origine e mittente e il ponte li rifiuta; quelli in uscita si leggono con una spia su `contentWindow.postMessage`. Casi: stato salvato, tasti tradotti, copia dal Lab solo con `state` nullo, `fiori.v1` rotto ignorato e mai scritto.
- [ ] **Step 7: chiusura.** `feat: open a guest game from a room`.

### Task 3: Il negozio che si apre

**Files:**
- Create: `src/scene/flower-shop-case.ts`, `src/scene/shapes/flower-shop.ts`
- Modify: `src/sheets/places/flower-shop.json`, `src/sheets/residents/florist.json`, `src/sheets/stories/nilo.json`, `src/scene/{place-view,toy-style,video-shop-case}.ts`, `src/scene/shapes/index.ts`, `src/core/names.ts`
- Test: `src/sheets/{town,nilo}.test.ts`, `src/sheets/flower-shop.test.ts`, `src/scene/place-view.test.ts`, `src/scene/shapes/shapes.test.ts`

**Interfaces:**
- Consumes: `playsGame` (Task 2).
- Produces: nodi `flower-bench` e `flower-shelf`; forme `flower-bench`, `flower-shelf`.

- [ ] **Step 1: scheda del negozio.** `kind: "room"`, `opens: {}`, `lines: []`, interno 16x11, `entry` a z 5.4 (al massimo 5.5: servono 3 unità dall'uscita). `flower-bench`: nome "Vasco", `playsGame: "flower-shop"`. `flower-shelf`: nome "Mensola dei vasi", con le sei frasi di oggi, parola per parola. Due o tre arredi senza frasi. Porta, posizione e ingombro esterno non cambiano.
- [ ] **Step 2: casetta e luce.** `STYLES` di `place-view.ts` è per forma e `house` è di tutti: lo stile si cerca prima per variante, poi per forma. La luce calda della videoteca passa in `toy-style.ts` e la usano entrambi. Vasco: lumaca con baffi, papillon e vaso al posto del guscio, come nel gioco.
- [ ] **Step 3: Fiorenza.** `home: null`, senza `onlyInStory`, a (-45.7, 12.6), con il punto davanti e la guida di `party-florist` a (-47.4, 14). Posizione misurata insieme ai vasi del Task 6: spostarla vuol dire rimisurare. A destra della porta una storia che la cerca la farebbe vincere sulla porta. Testo e indizi della consegna restano.
- [ ] **Step 4: test.** In `town.test.ts` il negozio passa da `shop` a `room` ed esce dall'elenco dei negozianti dietro la porta; il test che vuole una frase per ogni cosa da guardare lascia fuori chi ha `playsGame`. In `flower-shop.test.ts`: dalla porta la cosa scelta è il negozio, **anche quando una storia cerca Fiorenza** (chi serve vince entro 3.4 unità); dal punto davanti a Fiorenza è lei; la porta fa entrare di giorno, di notte e con una storia che la aspetta; di notte lei non c'è; `flower-bench` apre `flower-shop`; le sei frasi sono quelle di prima. `findBlockedSteps` resta vuoto.
- [ ] **Step 5: chiusura.** `feat: open the flower shop`.

### Task 4: Chiusura del gruppo 1

**Files:**
- Modify: `docs/game-notes.md`, questo piano

- [ ] **Step 1: controlli** con `gate-runner`: suite intera, lint, tipi, build, anche con `MSYS_NO_PATHCONV=1 PUBLISH_BASE_PATH=/top-pop/`.
- [ ] **Step 2: browser** alle sette misure (390x844, 390x664, 375x553, 360x640, 844x390, 568x320, 1440x900): dito, mouse, tastiera, tasti della console; uscita e rientro; uscita a metà di un incrocio; ricarica; seconda scheda; 3D perso con il gioco aperto; gioco che non risponde; partita del Lab presente e intatta dopo. Niente copre il gioco.
- [ ] **Step 3: revisione di sicurezza**, automatica: messaggi tra le due pagine (origine e mittente) e stato salvato.
- [ ] **Step 4: note.** `docs/game-notes.md`, MEMORY.md, Archivist, commento in inglese sulla board. Nota al Task 28 della prima versione: `public/flower-shop` va tra i file senza rete, e la pagina del gioco è un HTML che `isUsable` deve accettare. Commit `docs: close the first part of the flower shop`.
- [ ] **Step 5: sì di Mara al push**, poi controllo dell'indirizzo pubblicato, prova sul Pocophone e suo sì.

---

## Gruppo 2. Vasi e storia

Comincia dopo la chiusura della F4. Prima del Task 5 si ricontrollano posizioni e nomi qui sotto: la F4 cambia la città.

### Task 5: Semi in regalo

**Files:**
- Modify: `src/core/{flower-shop,schema,sheets,story,check-catalog}.ts`, `src/app/panels.ts`, `src/app/guests/flower-shop.ts`, `src/sheets/texts/interface.json`
- Test: `flower-shop`, `story`, `check-catalog`, `panels`, `src/app/guests/flower-shop.test.ts`

**Interfaces:**
- Produces: `SHOP_SEEDS: readonly string[]`; `nextSeed(save: FlowerShopSave, favourite: string): string | null`; campo di capitolo `givesSeed?: string`; evento `{ type: 'seed'; seed: string | null }`.

- [ ] **Step 1: regola.** `SHOP_SEEDS`, nell'ordine del gioco: `sunflower`, `cactus`, `strawberry`, `tulip`, `cotton`, `bellflower`, `pumpkin`, `pineapple`, `lavender`, `clover`. Già suoi: i primi due, `seeds` e `state.foundSeeds`. `nextSeed` dà il preferito se manca, altrimenti il primo che manca, altrimenti `null`.
- [ ] **Step 2: capitolo.** Alla fine del capitolo, dopo i premi, il motore calcola il seme, lo aggiunge a `flowerShop.seeds` ed emette l'evento. `checkCatalog` rifiuta un `givesSeed` fuori da `SHOP_SEEDS`. Quando l'adattatore copia la partita del Lab, ogni seme di `flowerShop.seeds` che lì è già in `foundSeeds` si cambia con `nextSeed`; se non ne manca nessuno resta com'è.
- [ ] **Step 3: testi.** `seed-received`: "Hai ricevuto un seme: {name}! Portalo a Vasco."; `seeds-complete`: "Hai già tutti i semi del negozio: Fiorenza ti ringrazia con un inchino."; i dieci nomi italiani, uguali a quelli del gioco. Compaiono nel pannello di chiusura con `closingWith`.
- [ ] **Step 4: test.**

```ts
expect(nextSeed({ state: null, seeds: [] }, 'pumpkin')).toBe('pumpkin');
expect(nextSeed({ state: gameWith({ foundSeeds: ['pumpkin'] }), seeds: ['strawberry'] }, 'pumpkin')).toBe('tulip');
expect(nextSeed({ state: null, seeds: [...SHOP_SEEDS] }, 'pumpkin')).toBeNull();
```

  Il seme trovato nel gioco a capitolo iniziato non viene regalato di nuovo; il capitolo già finito non regala due volte; ogni seme ha un nome; una zucca regalata prima di copiare una partita del Lab che la contiene già diventa il primo seme che manca.
- [ ] **Step 5: chiusura.** `feat: let a chapter give a flower seed`.

### Task 6: Vasi e fiori davanti al negozio

**Files:**
- Create: `src/scene/flower-cards.ts`
- Modify: `src/core/{flower-shop,look,names,sheets}.ts`, `src/scene/{city,world}.ts`, `src/scene/shapes/flower-shop.ts`, `src/sheets/pieces/town.json`
- Test: `flower-shop`, `look`, `src/scene/flower-cards.test.ts`, `src/sheets/town.test.ts`

**Interfaces:**
- Consumes: `FlowerShopSave` (Task 1); dal ponte `flowerImageUrl(baseUrl, plantId)`.
- Produces: `gardenOf(save: FlowerShopSave): GardenPot[]`, sempre sei; `Look.flowers: (string | null)[]`; `createFlowerCards(signal: AbortSignal): { root: Object3D; show(flowers: (string | null)[]): Promise<void>; setNight(isNight: boolean): void; dispose(): void }`.

- [ ] **Step 1: vasi.** Sei nodi `flower-pot-1` … `flower-pot-6`, forma `flower-pot` con le sei varianti di `POT_STYLES`, senza frasi. Raggio 0.45, tutti a z 11.35: a sinistra x -46.9, -46.05, -45.2; a destra x -42.7, -41.8, -40.9. Si toccano tra loro e toccano la facciata, così non lasciano fessure. Posizioni misurate su una copia della città: con raggio 0.5 o 0.56 la porta o Fiorenza non si raggiungono più. A ovest del negozio resta un vicolo cieco, aperto a nord.
- [ ] **Step 2: aspetto.** `gardenOf` legge i primi sei posti; una voce che non è una stringa vale vuoto, uno stile ignoto o nullo vale `classic`. I nodi `flower-pot-*` entrano in `listChangeableNodes`, altrimenti la città li fonde con il resto e non cambiano mai forma. `layersFor` aggiunge le varianti dei vasi. `flowers` sta solo in `Look` (tipo in `sheets.ts`), non negli strati: si calcola con `gardenOf` dove si compone `Look`; `BASE_LOOK.flowers` è `[]`; `lookSources()` in `world.ts` comprende `flowerShop.state`, quindi all'uscita dal gioco i vasi sono già giusti.
- [ ] **Step 3: figurine.** Una mesh con sei rettangoli e una sola immagine a sei caselle, disegnata dagli SVG, con `alphaTest`, inclinata verso la telecamera. Di notte si scurisce. Un'immagine che manca (il Lab risponde con `index.html`) lascia il vaso vuoto. Se arriva uno stato nuovo mentre si disegna, vale l'ultimo.
- [ ] **Step 4: test.**

```ts
expect(gardenOf({ state: null, seeds: [] })).toEqual(Array(6).fill({ plant: null, style: 'classic' }));
expect(gardenOf(saveWith({ garden: ['rose', 7, null], potStyles: ['forest', 'boh'] })).slice(0, 3)).toEqual([
  { plant: 'rose', style: 'forest' }, { plant: null, style: 'classic' }, { plant: null, style: 'classic' },
]);
expect(gardenOf(saveWith({ garden: Array(7).fill('rose') }))).toHaveLength(6);
expect([...listChangeableNodes(catalog)]).toContain('flower-pot-1');
```

  In `flower-cards.test.ts`: pianta che la città non ha e immagine mancante lasciano vuoto solo quel posto, ordine delle risposte invertito, `dispose` durante il disegno. In `town.test.ts`, casi nuovi, perché la regola delle fessure parte solo da alberi, lampioni e colline: ogni vaso sta ad almeno 3.15 dal centro della strada; tra la fila e ogni altro ostacolo non c'è una fessura sotto `NARROWEST_GAP` (tolleranza 0.001). La fila è: i sei vasi, il girasole (dal Task 7) e il negozio. Il test che c'è già, `keeps buildings and square apart from every other obstacle`, lascia fuori le coppie `flower-shop` / `flower-pot-*`, che si toccano apposta. Infine, porta e punto davanti a Fiorenza si raggiungono a piedi e in monopattino, a 60 e 30 fotogrammi al secondo, dalla piazza, da nord del negozio (-44, 4.5), dal vicolo a ovest (-48, 6) e (-48, 10) e dal punto (-38.5, 11).
- [ ] **Step 5: chiusura.** Con il browser: sei vasi pieni di giorno e di notte, nelle sei forme; Fiorenza copre in parte i vasi 2 e 3, si controlla che si capiscano lo stesso; disegni in più per la scheda grafica, attesi circa 13. `feat: show the garden in front of the flower shop`.

### Task 7: "Il girasole testardo"

**Files:**
- Create: `src/sheets/stories/stubborn-sunflower.json`
- Modify: `src/core/{schema,names}.ts`, `src/preview/PreviewPanel.tsx`, `src/ui/Signs.tsx`, `src/scene/shapes/flower-shop.ts`, `src/sheets/pieces/town.json`, `docs/content/` (con `npm run texts`)
- Test: `src/sheets/stubborn-sunflower.test.ts`, `rules`, `playthrough`, `tools/build/export-texts.test.ts`

**Interfaces:**
- Consumes: `givesSeed` (Task 5).
- Produces: tipo di storia `side`.

- [ ] **Step 1: tipo `side`** nello schema, con la sua etichetta nell'anteprima. Le regole di stelle e livello contano solo `resident`: non si toccano.
- [ ] **Step 2: girasole.** Nodo `shop-sunflower`, a destra dell'ultimo vaso, a (-40.05, 11.35), raggio 0.4, punto davanti a (-40.05, 13.25): guarda a est, verso il bosco. Il test della distanza dalla strada e delle fessure del Task 6 comprende anche lui. Forma nuova `sunflower` in `SHAPE_NAMES`; la variante `lantern` ha la lanternina accanto e guarda il negozio. `signObject: "sunflower"`: serve il disegno in `DRAWINGS` di `Signs.tsx`, altrimenti compare la stella generica.
- [ ] **Step 3: storia.** `id` `stubborn-sunflower`, titolo "Il girasole testardo", guida Fiorenza, condizione `{ "stars": { "teo": 2 } }`, un capitolo, `givesSeed: "pumpkin"`, `rewards: []`; cambia `shop-sunflower` in `lantern`. Battute della sezione 4.5 del disegno, parola per parola.

Le guide dei passi: il punto davanti a Fiorenza (-47.4, 14), quello davanti al girasole (-40.05, 13.25), quello davanti alla lanterna nel bosco (8.4, -2.3).

| Passo | Obiettivo | Indizi |
|---|---|---|
| `talk`, giorno | "Parla con Fiorenza: ha un girasole che non la ascolta." | "Fiorenza è fuori dal suo negozio, di giorno." / "Il fioraio è a sinistra, oltre il forno, in fondo alla città." |
| `use` `shop-sunflower` | "Guarda da vicino il girasole accanto al negozio." | "È il fiore più alto, a destra dei vasi." / "Dalla porta del fioraio, fai qualche passo a destra." |
| `use` `wood-lantern`, notte | "Di notte, vai nel bosco e guarda la lanterna di Teo." | "Il bosco è a destra della città, in fondo alla strada." / "La lanterna è appena sopra la strada, a sinistra del sentiero della torretta." |
| `talk`, giorno | "Torna da Fiorenza e dille che cosa guarda il girasole." | "Fiorenza ti aspetta di giorno, fuori dal negozio." / "Il fioraio è a sinistra, oltre il forno, in fondo alla città." |

- [ ] **Step 4: test.** Non parte con una stella di Teo, parte con due; stelle, livello della città e i 21 ordini di `allOrders` restano uguali; `findBlockedSteps` vuoto; il negozio si apre a ogni passo; alla fine il girasole è `lantern` e `flowerShop.seeds` contiene `pumpkin`; con la zucca già trovata arriva il primo seme che manca. `npm run texts`, poi `npx vitest run tools/build/export-texts.test.ts`.
- [ ] **Step 5: chiusura.** `feat: add the story of the stubborn sunflower`.

### Task 8: Chiusura del gruppo 2

**Files:**
- Modify: `docs/game-notes.md`, questo piano

- [ ] **Step 1: controlli e browser** come nel Task 4. In più: storia intera; seme regalato che nel gioco compare con la scheda "Un regalo!" e non torna alla seconda apertura; giardino cambiato nel gioco e visto in città, anche dopo la ricarica.
- [ ] **Step 2: note**, come nel Task 4. Commit `docs: close the flower shop`.
- [ ] **Step 3: sì di Mara al push**, poi controllo dell'indirizzo pubblicato.
- [ ] **Step 4: velocità sul Pocophone** con i sei vasi pieni, di giorno e di notte, come nella F0. Riuscita: p95 al massimo 34 ms. Se non ci sta, nell'ordine: vasi più semplici, vasi senza contorni. I fiori restano. Poi prova di Mara e suo sì.
