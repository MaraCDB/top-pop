# Fase 1: il personaggio. Piano di costruzione

> **Per chi costruisce:** usare superpowers:subagent-driven-development, un solo implementer alla volta, un task alla volta. I passi usano la casella `- [ ]`. Regole di Mara che battono quelle della skill: prima il codice, poi i test, una sola esecuzione per task (niente TDD); i test e i gate li esegue solo l'agente `gate-runner`; si committa solo i propri file, per nome, senza `git add -A`; nessun `Co-Authored-By`.

**Obiettivo:** la schermata del personaggio con due schede (Cambia aspetto, Che cosa mi metto?), forme e colori di sopra e sotto, sei tagli di capelli, nome pulito, aperta a inizio partita e dall'armadio, più il titolo con il tappeto del Task 20 del piano F5.

**Architettura:** il look resta `AvatarLook`; due campi facoltativi nuovi (`topShape`, `bottomShape`) e due tagli nuovi (`short`, `long`), letti con tolleranza dal salvataggio, così nessun salvataggio e nessuna scheda di abitante cambia. L'avatar riceve `setLook` e ricostruisce solo il corpo. La schermata non ha un secondo canvas: il mondo mostra il personaggio in primo piano con una nuova vista `creator` e `previewPlayer(look)`, e il pannello Preact sta sopra.

**Stack:** TypeScript, Preact 11, three.js 0.188, vitest 4 + jsdom. Nessuna dipendenza nuova.

**Spec:** `docs/superpowers/specs/2026-12-30-character-and-tickets-design.md`, sezione 4 e 6 (approvata da Mara il 31 dicembre 2026). Questo piano sostituisce il Task 20 di `docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`; le fasi 2 e 3 della spec non sono qui.

## Vincoli di tutto il piano

- Testi del gioco in italiano, codice e identificatori in inglese, nessun commento nel codice tranne la documentazione delle funzioni pubbliche.
- I testi nuovi sono proposte: stanno in `src/sheets/texts/interface.json`, mai a mano in `docs/content/texts.md` (si rigenera con `npm run texts`). Mara li approva in F7.
- Nomi, personaggi e disegni originali. Niente da `reference/`.
- Chiusura di ogni task: `npx vitest related --run <file toccati>` più i test nuovi (più `npx vitest run src/sheets` se cambia un JSON), `npm run lint`, `npm run typecheck`, `npm run build`, commit locale. Tutto via `gate-runner`; 0 test eseguiti = fallimento. Nei `cd`: `C:/Users/Mara/Workspace/top-pop`. Node: `export PATH="/c/Users/Mara/AppData/Local/Author Software/nvm/installs/v22.24.0:$PATH"`.
- Prove nel browser solo sulla porta 5196. Mai usare o fermare 4173, 4178, 5199.
- File di Top Parking: non toccarli senza il sì di Mara. In questo piano lo sono `src/main.tsx` e `src/app/App.test.tsx` (Task 5 e 6). Prima di quei task serve il suo sì.
- Nessun push. `main` pubblica online: ogni push, anche di soli documenti, vuole un nuovo sì di Mara.

## Revisione mirata

Cinque casi che la spec implica e nessun task coprirebbe da solo. Ognuno ha il suo test nel task indicato.

1. Un salvataggio di prima (look senza forme) si carica ancora, con maglietta e pantaloni. Task 1.
2. Una forma o un taglio sbagliato nel salvataggio non rende illeggibile il salvataggio; una pelle sbagliata sì, come oggi. Task 1.
3. Nome con `<b>`, caratteri di controllo, emoji, solo spazi: mai HTML, mai oltre 12 caratteri, vuoto = "Pop". Task 1 e 4.
4. Schermata chiusa con Esc/B: a inizio partita non fa niente, con un personaggio già creato scarta la bozza. Task 5.
5. Gonna, salopette e capelli lunghi sul monopattino e con cuffie o cappellino non si compenetrano in modo visibile; gli abitanti restano identici. Task 2 (test) e controllo nel browser di Task 3.

## Mappa dei file

| File | Compito |
|---|---|
| `src/core/names.ts` | opzioni: `short`, `long`, `topShape`, `bottomShape` |
| `src/core/schema.ts` | `avatarLookSchema` con le due forme facoltative |
| `src/core/state.ts` | `cleanName` |
| `src/save/validate.ts` | `readLook` tollerante sulle forme |
| `src/scene/avatar.ts` | forme di sopra e sotto, capelli nuovi, `Avatar.setLook`, posa da fermo |
| `src/scene/camera.ts`, `src/scene/world.ts` | vista `creator`, `World.previewPlayer`, look vivo dallo stato |
| `src/ui/Creator.tsx`, `src/ui/interface.css` | pannello a due schede |
| `src/ui/TitleScreen.tsx`, `src/assets/logo.webp` | titolo con tappeto |
| `src/core/schema.ts`, `src/core/spots.ts`, `src/core/lines.ts`, `src/core/check-catalog.ts`, `src/app/use-visits.ts`, `src/sheets/places/home.json` | armadio che apre il personaggio |
| `src/app/App.tsx`, `src/main.tsx` | schermata `creator`, titolo opzionale |
| `src/sheets/texts/interface.json`, `docs/content/texts.md` | testi nuovi, file generato |

---

### Task 1: dati del look, salvataggio, nome, testi

**File:**
- Modifica: `src/core/names.ts` (`AVATAR_OPTIONS`, righe 122-131), `src/core/schema.ts` (`avatarLookSchema`, righe 109-116), `src/core/state.ts`, `src/save/validate.ts` (`readLook`, righe 68-75), `src/sheets/texts/interface.json`
- Rigenera: `docs/content/texts.md` con `npm run texts`
- Test: `src/save/validate.test.ts`, `src/core/state.test.ts`, `src/core/schema.test.ts`

**Interfacce:**
- Produce: `AVATAR_OPTIONS.hairStyle` = `['curly','bob','short','long','ponytail','spiky']`; `AVATAR_OPTIONS.topShape` = `['tshirt','sweatshirt','shirt']`; `AVATAR_OPTIONS.bottomShape` = `['trousers','skirt','dungarees']`; `AvatarLook.topShape?` e `bottomShape?` (facoltativi); `DEFAULT_TOP_SHAPE = 'tshirt'`, `DEFAULT_BOTTOM_SHAPE = 'trousers'` in `names.ts`; `cleanName(text: string): string` in `state.ts`.

- [ ] **Passo 1.** `names.ts`: aggiungi i valori sopra e i due default. `schema.ts`: `topShape` e `bottomShape` come `z.enum(...).optional()` in `avatarLookSchema`. I sette JSON degli abitanti non cambiano.
- [ ] **Passo 2.** `readLook`: i sei campi di oggi restano rigidi (un valore sbagliato rende il salvataggio illeggibile, come oggi); `topShape` e `bottomShape` se mancano o non sono nelle opzioni diventano i default. `hairStyle` nuovo è valido perché le opzioni crescono.
- [ ] **Passo 3.** `cleanName(text: string): string`: toglie i caratteri di controllo, riduce gli spazi doppi a uno, toglie gli spazi ai bordi, taglia a 12 caratteri (per punti di codice, non per unità UTF-16, così un'emoji non si spezza), toglie di nuovo gli spazi in fondo, e il vuoto diventa `'Pop'`. Non tocca `<` e `>`: il nome si mostra sempre come testo.
- [ ] **Passo 4.** Testi in `interface.json`, chiavi proposte (valori italiani come nel mockup `mockup/main.js:582-610`): `creator-tab-look` "Cambia aspetto", `creator-tab-wear` "Che cosa mi metto?", `creator-inner-head` "Testa", `creator-inner-body` "Corpo", `creator-done` "Fatto", `creator-name` "Come ti chiami?", `creator-skin`, `creator-hair-style`, `creator-hair-color`, `creator-top`, `creator-bottom`, `creator-accessory`, un nome per ogni colore di pelle, capelli e vestiti (Giallo, Rosso, Verde acqua, Blu, Viola, Bianco; Molto chiara, Chiara, Ambrata, Bruna, Scura; Castano scuro, Rame, Biondo, Verde acqua, Lilla), un nome per ogni forma (Maglietta, Felpa, Camicia; Pantaloni, Gonna, Salopette), per ogni taglio (Ricci, Caschetto, Corti, Lunghi, Coda, A punte) e per ogni accessorio (Cuffie, Occhiali, Cappellino, Niente), `open-wardrobe` "Apri l’armadio". Chiavi dei nomi: `clothes-color-<hex senza #>`, `skin-<hex senza #>`, `hair-color-<hex senza #>` (tre gruppi, così i due verde acqua restano distinti), `hair-<stile>`, `top-<forma>`, `bottom-<forma>`, `accessory-<valore>`.
- [ ] **Passo 5.** Test. `validate.test.ts`: la fixture `src/save/fixtures/v1.json` si carica e il look ha maglietta e pantaloni dopo la lettura; un look con `topShape: 'cape'` si carica con `tshirt`; un look con `skin: '#000000'` rende il salvataggio `null`; `hairStyle: 'long'` si carica. `state.test.ts`: `cleanName('  Anna   Maria Rossi')` = `'Anna Maria R'`; `cleanName('')` e `cleanName('   ')` = `'Pop'`; `cleanName('A\u0000B\tC')` non ha caratteri di controllo; `cleanName('<b>Ciao</b>')` = `'<b>Ciao</b>'.slice(0,12)`; 13 emoji danno 12 emoji intere. `schema.test.ts`: un look senza forme passa lo schema.
- [ ] **Passo 6.** Chiusura (vedi vincoli) e `npm run texts`. Commit: `feat: add look shapes, two hair styles and cleanName`.

---

### Task 2: disegno 3D delle forme e dei capelli

**File:**
- Modifica: `src/scene/avatar.ts`
- Test: `src/scene/avatar.test.ts`

**Interfacce:**
- Consuma: `AvatarLook` con `topShape?`/`bottomShape?` e i default (Task 1).
- Produce: `Avatar.setLook(look: AvatarLook): void` (ricostruisce il corpo sul posto, tiene monopattino e animazione, libera le geometrie vecchie); `Avatar.setStill(isStill: boolean): void` (vero = in piedi, fronte al +z, braccia e gambe a riposo, senza monopattino, per la schermata); `createFigure(look)` disegna le stesse forme.

- [ ] **Passo 1.** Prima di cambiare, annota il numero di triangoli di `createAvatar(DEFAULT_LOOK)` e di una `createFigure` di abitante: il test li confronta dopo.
- [ ] **Passo 2.** Forme di sopra: `tshirt` è la geometria di oggi senza una virgola in meno; `sweatshirt` aggiunge cappuccio arrotolato dietro al collo, polsini e bordo in fondo; `shirt` aggiunge colletto e fila di bottoni. Forme di sotto: `trousers` com'è oggi; `skirt` è una gonna a campana sopra i fianchi con le gambe nude color pelle sotto; `dungarees` ha pettorina e bretelle sopra la maglia e le gambe come pantaloni. Tutte colorate con `top` e `bottom`; i dettagli (bottoni, polsini) con i colori di `DAY_COLORS` già usati.
- [ ] **Passo 3.** Capelli: `short` (taglio corto da maschio, diverso dal `bob`: sopra le orecchie, ciuffo davanti) e `long` (scende sulle spalle e dietro la schiena senza bucare il torace). Aggiornano il record `HAIR`.
- [ ] **Passo 4.** `setLook`: ricostruisce le parti del corpo con la stessa routine di `createAvatar`, mantiene l'albero dei limbi che `update` anima, riusa il monopattino, chiama `dispose` sulle geometrie sostituite. Non crea un secondo `Group` radice.
- [ ] **Passo 5.** `createFigure` usa le stesse forme con i default quando i campi mancano: le sette schede di abitante devono dare lo stesso numero di triangoli di prima.
- [ ] **Passo 6.** Test in `avatar.test.ts`: ogni taglio di `AVATAR_OPTIONS.hairStyle` ha un numero di triangoli diverso dagli altri (il test di oggi, con sei valori); lo stesso per ogni forma di sopra e di sotto; `DEFAULT_LOOK` e un abitante hanno i triangoli annotati al Passo 1; `setLook` con pelle `#6b3f2a` e sopra `#ef4f3c` mostra quei colori e non la pelle vecchia; dopo `setLook` le geometrie vecchie sono `dispose`d (spia su `dispose`) e il numero di mesh non cresce; gonna e salopette sul monopattino (`riding: true`) e con cuffie o cappellino: nessuna posizione di vertice fuori da una scatola ragionevole intorno al corpo (stessa scatola della versione senza accessorio più 0,5). 
- [ ] **Passo 7.** Chiusura e commit: `feat: draw top and bottom shapes, short and long hair, avatar setLook`.

---

### Task 3: il mondo mostra il personaggio

**File:**
- Modifica: `src/scene/camera.ts` (`View`, `frameView`), `src/scene/world.ts` (`World`, `viewAround`, `frame`)
- Test: `src/scene/camera.test.ts`, `src/scene/world.test.ts`

**Interfacce:**
- Consuma: `Avatar.setLook`, `Avatar.setStill` (Task 2).
- Produce: `View` con il valore `'creator'`; `World.previewPlayer(look: AvatarLook | null): void`. Non nullo: vista `creator`, personaggio fermo con quel look. Nullo: torna la vista di prima e il look dello stato.

- [ ] **Passo 1.** `frameView('creator', aspect, at, room)`: primo piano del personaggio in piedi, inquadrato in modo che il pannello (sotto in verticale, a destra in orizzontale) non lo copra. Deve valere per i sette formati: 390x844, 390x664, 375x553, 360x640, 844x390, 568x320, 1440x900.
- [ ] **Passo 2.** `previewPlayer`: salva la vista corrente (come fa `viewAround()`), imposta `creator`, chiama `setStill(true)` e `setLook(look)`; con `null` ripristina vista, posa (`setStill(false)`) e look di `game.state.player?.look ?? DEFAULT_LOOK`. Le chiamate ripetute con look diversi non ricostruiscono la scena (niente `rebuild`, niente `applyLook`).
- [ ] **Passo 3.** In `frame`, se `game.state.player?.look` cambia riferimento fuori dall'anteprima, chiama `avatar.setLook`: così "Fatto" mostra subito il nuovo aspetto in città. Confronto per riferimento, costo zero per fotogramma.
- [ ] **Passo 4.** Test: `camera.test.ts`, per ogni formato dei sette, il punto del personaggio proiettato cade dentro il rettangolo libero dal pannello (metà alta in verticale, metà sinistra in orizzontale); `world.test.ts`, `previewPlayer(look)` poi `previewPlayer(null)` ripristina vista e look e non chiama `rebuild`; un `game.change` di `player.look` cambia i colori dell'avatar.
- [ ] **Passo 5.** Chiusura e commit: `feat: add creator view and previewPlayer to the world`.
- [ ] **Passo 6.** Il controllo nel browser sui sette formati si fa a fine fase, con il pannello del Task 4 acceso.

---

### Task 4: il pannello del personaggio

**File:**
- Crea: `src/ui/Creator.tsx`, `src/ui/Creator.test.tsx`
- Modifica: `src/ui/interface.css`

**Interfacce:**
- Consuma: `AVATAR_OPTIONS`, `cleanName`, testi del Task 1, `PanelFrame` (`src/ui/PanelFrame.tsx`).
- Produce: `Creator(props: { controls: Controls; initial: { name: string; look: AvatarLook } | null; onPreview(look: AvatarLook): void; onDone(player: { name: string; look: AvatarLook }): void; onCancel?(): void })`. Senza `onCancel` (primo avvio) Esc/B non chiude.

- [ ] **Passo 1.** Due schede in alto: Cambia aspetto (pelle a 5 tondini colorati, taglio a 6 scelte, colore dei capelli a 5 tondini) e Che cosa mi metto? (schede interne Testa con accessorio, Corpo con forma e colore di sopra e di sotto; Travestimenti e Dorso non si mostrano quando non hanno pezzi). Ogni tondino e ogni scelta ha il nome leggibile come etichetta (`aria-label` e testo per chi non vede il colore).
- [ ] **Passo 2.** Campo del nome con `maxLength` 12, scritto in un `<input>` (mai `innerHTML`). `onDone` passa il nome da `cleanName`. Bozza locale; ogni cambio chiama `onPreview(look)`.
- [ ] **Passo 3.** "Fatto" sempre visibile senza scorrere in tutti e sette i formati (barra in fondo fissa; il contenuto scorre sotto). Tastiera e comandi con `controls.connect` come gli altri pannelli: frecce per scegliere, Invio o A per confermare, Esc o B per `onCancel`.
- [ ] **Passo 4.** CSS in `interface.css` sul modello di `.visit-panel`.
- [ ] **Passo 5.** Test: le due schede si alternano; scegliere gonna e blu chiama `onPreview` con `bottomShape: 'skirt'` e `bottom: '#2f6fd0'`; il nome `<b>Ciao</b>` compare come testo nel campo e `onDone` riceve `cleanName` del nome; nome vuoto dà `Pop`; Travestimenti e Dorso non esistono nel DOM; "Fatto" è nel DOM e non dentro il contenitore che scorre; Esc senza `onCancel` non chiama niente, con `onCancel` lo chiama una volta.
- [ ] **Passo 6.** Chiusura e commit: `feat: add the character panel`.

---

### Task 5: dove si apre

Serve il sì di Mara per `src/app/App.test.tsx` (fa parte di Top Parking).

**File:**
- Modifica: `src/core/schema.ts` (nodo, righe 50-60: campo `changesLook` facoltativo), `src/core/spots.ts` (`Visitable.changesLook`), `src/core/lines.ts` (`describeVisit`), `src/core/check-catalog.ts`, `src/app/use-visits.ts`, `src/app/App.tsx`, `src/sheets/places/home.json`, `src/sheets/texts/interface.json`
- Test: `src/core/spots.test.ts`, `src/core/lines.test.ts`, `src/core/check-catalog.test.ts`, `src/app/App.test.tsx`

**Interfacce:**
- Consuma: `Creator`, `World.previewPlayer`, `cleanName`.
- Produce: `GameNode.changesLook?: boolean`; `Visitable.changesLook?: true`; `useVisits({ ..., onWardrobe(): void })`; in `App` la schermata `'creator'` e la funzione `openCreator(): void` che il Task 22 (impostazioni) collegherà.

- [ ] **Passo 1.** L'armadio (`home.json`) perde le due frasi (`lines`) e prende `"changesLook": true`. `listVisitables` lo offre (un nodo in una stanza è visitabile con `lines`, `leadsTo`, `playsGame` o ora `changesLook`) e `visitUsableNode` copia il campo. `describeVisit` dà l'etichetta `open-wardrobe`. `check-catalog`: `changesLook` solo dentro un luogo (come `playsGame`), il nodo ha `name`.
- [ ] **Passo 2.** `use-visits.ts` `open(visitable)`: se `changesLook`, chiama `onWardrobe()`, dopo la strada delle storie e prima del ramo che mostra la frase.
- [ ] **Passo 3.** `App.tsx`: schermata `creator`. Si apre da `onWardrobe`, da `openCreator`, a inizio partita nuova e una volta per un salvataggio con `player: null`. All'apertura `world.previewPlayer(initial?.look ?? DEFAULT_LOOK)`. "Fatto": `game.change(state => ({ ...state, player: { name, look } }))` poi `world.previewPlayer(null)` e ritorno alla schermata di prima. Il cambio tocca solo `player`: storie, oggetti, posizione restano. `onCancel` solo se `player` esiste: scarta la bozza e `previewPlayer(null)`.
- [ ] **Passo 4.** Rimuovi dai testi le frasi "stirare/bucato" e rigenera `docs/content/texts.md`.
- [ ] **Passo 5.** Test: `lines.test.ts` (l'armadio ha etichetta "Apri l’armadio"; sostituisce i due test di oggi alle righe 160-161 sull'armadio che dà una frase); `spots.test.ts` (l'armadio è visitabile con `changesLook`); `check-catalog.test.ts` (`changesLook` su un nodo fuori da un luogo dà errore); `App.test.tsx`: toccare l'armadio apre il pannello; "Fatto" cambia `state.player` e lascia uguali `stories`, `items`, `where`; Esc con `player` esistente scarta la bozza (lo stato non cambia); Esc a inizio partita non chiude; un salvataggio con `player: null` vede la schermata una volta.
- [ ] **Passo 6.** Revisione di sicurezza automatica (il nome del giocatore è input dell'utente): `cleanName` e rendering come testo, nessun `dangerouslySetInnerHTML`, il look letto dal salvataggio passa dal validatore.
- [ ] **Passo 7.** Chiusura e commit: `feat: open the character panel from the wardrobe and at the start`.

---

### Task 6: titolo con il tappeto

Serve il sì di Mara per `src/main.tsx` (fa parte di Top Parking). Mara può anche chiedere di staccare questo task dal resto.

**File:**
- Crea: `src/ui/TitleScreen.tsx`, `src/ui/TitleScreen.test.tsx`, `src/assets/logo.webp`
- Modifica: `src/app/App.tsx` (prop `withTitle`, default `false`), `src/main.tsx` (il ramo normale passa `withTitle`), `src/ui/interface.css`

**Interfacce:**
- Produce: `App` con la prop facoltativa `withTitle?: boolean`. Le prove di `App.test.tsx` restano senza titolo.

- [ ] **Passo 1.** `src/assets/logo.webp` da `assets/logo-TopPop.png`: 512 px di larghezza, sotto 80 KB, senza dipendenze nuove (`sharp` non c'è). Metodo scelto nel task e scritto nel messaggio di commit.
- [ ] **Passo 2.** Titolo ad ogni avvio: tappeto arrotolato con il logo; un tocco lo srotola e appare la città; "Continua" per chi ha già giocato; chi parte nuovo passa dalla schermata del personaggio (Task 5) e poi parte davanti a casa sul monopattino (`newGame().where` e `riding` già lo fanno) con il primo indizio verso Nilo. Controlla che cosa c'è già nella partenza prima di aggiungere.
- [ ] **Passo 3.** Test: con `withTitle` il titolo compare prima del gioco; il tocco lo toglie; senza `withTitle` l'app va in `playing` come oggi; partita nuova → schermata del personaggio, partita esistente → "Continua".
- [ ] **Passo 4.** Chiusura e commit: `feat: add the title screen with the rolled rug`.

---

## Fine della fase

- [ ] Suite intera, lint, typecheck e build con `gate-runner`.
- [ ] Controllo nel browser con l'agente `browser` sulla 5196, ai sette formati: la schermata mostra il personaggio intero e non coperto, "Fatto" si vede senza scorrere, gonna/salopette/capelli lunghi a piedi e sul monopattino con cuffie e cappellino, gli abitanti uguali a prima.
- [ ] Velocità sul telefono (Pocophone): p95 entro 34 ms, con `?fps`.
- [ ] Aggiornare `docs/game-notes.md`, MEMORY.md e Archivist (slug `top-pop`), commento sulla scheda TOP del Workspace.
- [ ] Nessun push senza un nuovo sì di Mara.
