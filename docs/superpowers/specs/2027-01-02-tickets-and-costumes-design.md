# Fase 2: biglietti e travestimenti

Disegno in bozza, da approvare. Nasce dal brainstorming con Mara del 2 gennaio 2027 e sviluppa la sezione 5 di `2026-12-30-character-and-tickets-design.md`, di cui riprende le decisioni. Le decisioni sono segnate **[M]** (di Mara). Le scelte di Claude non ancora viste da Mara sono segnate **[C]**. Non si costruisce niente prima del sì di Mara a questo disegno e al piano.

Dopo la lettura di questo documento la sezione 5 del disegno di base resta valida solo come storia: in caso di differenza vale questo testo. La sezione 4 del disegno di base ("Che cosa mi metto?" con quattro schede interne) è superata dal pannello a tre schede costruito in fase 1.

## 1. Perché

- Mara vuole qualcosa da fare ogni giorno, che faccia tornare. **[M]** Per questo ogni giorno si riceve un biglietto, che si spende in pezzi di travestimento per il personaggio.
- Il gioco è per bambini da 7 anni che sanno leggere e per adulti nostalgici. Non ci sono monete, attese a tempo, perdite o fretta.
- La fase 1 ha dato il personaggio completo e l'armadio che lo apre. Manca cosa guadagnare e dove spenderlo.

## 2. Obiettivi, non obiettivi, cose da evitare

**Obiettivi**

1. Un biglietto al giorno in ora italiana, e un portatile su una scrivania in casa dove spenderlo.
2. Sei travestimenti di animali, di tre pezzi ciascuno (testa, corpo, dorso), da guadagnare e da indossare, anche mescolando i pezzi.
3. Un quadro scelto dal giocatore nella cornice della stanza.
4. Il personaggio resta un solo oggetto 3D leggero, e il salvataggio di chi ha già giocato resta leggibile.

**Non obiettivi**

- Calendario di stagione e premi di stagione (fase 3): non fanno parte di questo lavoro.
- Album dei ricordi.
- Vestiti per i pet o disegni presi da Top-Pet.
- Monete, pagamenti, negozi con prezzi in soldi.
- Cambiare i vestiti degli abitanti.
- Ingrandire la stanza di casa. **[M]** Resta 16x11.
- Sincronizzare TOP-DOC-6 con la sezione ticket di `docs/content/world-ideas.md`. **[M]**

**Da evitare**

- Il biglietto non deve diventare un obbligo: chi salta un giorno non è punito, non vede conti alla rovescia, e il biglietto saltato si perde. **[M]**
- Il portatile non deve sembrare un negozio online: è un posto della casa, dove si provano i vestiti.
- Un campo nuovo o sbagliato nel salvataggio non deve rendere illeggibile il salvataggio di chi ha già giocato.

## 3. Approcci valutati

La fase 2 come blocco separato dalla fase 1 è già scelta dal disegno di base. Qui si valuta l'ordine dei lavori dentro la fase 2.

- **A. Tutto insieme:** biglietti, portatile, scrivania, armadio con sei animali e quadro in un solo blocco. Un solo passaggio di prova, ma è il blocco più grosso del gioco e un errore in una parte blocca anche le altre.
- **B. Tre pezzi, ognuno usabile da solo. Scelta da Mara il 2 gennaio 2027:** "fai a step per evitare problemi". Prima il quadro, poi il percorso completo con un solo animale (il Gattino), poi gli altri cinque. Ogni pezzo si prova sul telefono prima del successivo, e ci si può fermare dopo ognuno.
- **C. Prima biglietti e portatile, poi i travestimenti:** scartata. I pezzi comprati non si potrebbero indossare, perché le righe dei pezzi nell'armadio non ci sono ancora.

## 4. Cosa fa il gioco

### Il biglietto **[M]**

- Si riceve uno alla prima apertura del gioco di ogni giorno, senza fare altro. Il giorno cambia a mezzanotte in ora italiana (`Europe/Rome`), ovunque sia il giocatore.
- I biglietti si mettono da parte, senza limite.
- Se ne dà uno solo quando il giorno è successivo all'ultimo ritirato: spostare la data del telefono indietro non dà niente. Un biglietto di un giorno saltato non si recupera. Se il giorno ricordato è più di 2 giorni nel futuro rispetto alla data del telefono (per esempio dopo un orologio finito per errore al 2028), il gioco lo riporta a oggi senza dare un biglietto, e il giorno dopo il biglietto arriva. **[M, 2 gennaio 2027]**
- Il primo biglietto arriva alla prima apertura, quindi il primo pezzo (costa 2 biglietti) si prende dal secondo giorno.
- "Prima apertura del giorno" vuol dire tre cose: il gioco si carica, la pagina torna in primo piano dopo una pausa, oppure a gioco aperto cambia il giorno. Nei tre casi si controlla se il giorno è nuovo.
- Una frase breve dice che è arrivato un biglietto. Compare solo quando il giocatore è libero: mai durante un viaggio, sopra un pannello, la schermata del personaggio, una storia o il film. Se il biglietto arriva in quei momenti, la frase compare dopo la loro chiusura.

### Il portatile **[M]**

- Sta su una scrivania nella stanza di casa, sulla parete a destra del televisore, nel posto della porta tolta (sotto). La scrivania ha un posto fisso sul pavimento, da togliere dalla griglia del Task 23.
- Un tocco apre un pannello con il personaggio che prova il pezzo, il costo e i biglietti che si hanno.
- Mostra tutti i pezzi, anche quelli che mancano, così si vede cosa c'è da conquistare.
- Un tocco su un pezzo lo prova addosso al personaggio, anche se non si hanno abbastanza biglietti, e non spende niente. **[C]** Un bottone "Prendi" accanto al costo lo prende con un solo tocco, senza finestra di conferma e senza rimborso. **[C]** Così un bambino non spende i biglietti guardando un pezzo. Ogni pezzo costa 2 biglietti: 6 per un travestimento, 36 per tutti.
- Un pezzo preso finisce nell'armadio.

### L'armadio e il pannello del personaggio **[M]**

L'armadio mostra solo ciò che si è guadagnato. Il pannello a tre schede della fase 1 (Corpo, Vestiti, Accessori) diventa così:

```
[Corpo] [Vestiti] [Accessori] [Travestimenti]

Vestiti:        Sopra / Sotto / Colori      + riga "Tuta" (pezzo del corpo)
Accessori:      Accessorio                  + riga "Testa" (pezzo di testa)
                                            + riga "Dorso"
Travestimenti:  una carta per ogni animale di cui si hanno tutti e tre i pezzi
```

- La quarta scheda Travestimenti compare dal primo animale completo. Prima il pannello ha le tre schede di oggi, con l'icona di un muso di animale per la quarta.
- Un tocco su una carta mette addosso i tre pezzi di quell'animale. Un animale incompleto non compare in questa scheda: i suoi pezzi si usano dalle righe singole.
- Le righe Tuta, Testa e Dorso elencano ogni pezzo che si ha, anche di animali incompleti, con "Nessuno" come prima scelta. Compaiono solo se si ha almeno un pezzo di quel posto.
- Si possono mescolare pezzi di animali diversi, perché ogni pezzo ha il suo posto: testa, corpo, dorso. Il Dorso sta in Accessori.
- Un pezzo del corpo prende il posto di sopra e sotto finché lo si indossa.

### Testa, accessorio e capelli **[M]**

Accessorio e pezzo di testa sono due cose diverse. Gli occhiali si portano sempre, anche con un pezzo di testa. Cuffie e cappellino si nascondono finché si indossa un pezzo di testa e tornano quando lo si toglie. I capelli restano visibili sotto le orecchie e spariscono sotto un cappuccio o un cappello.

### Dove si vede **[M]**

Il vestito indossato si vede ovunque compaia il personaggio del giocatore, in città e nella stanza. I giochi ospiti e gli abitanti non cambiano. Il corpo di un travestimento tiene braccia e gambe animate, come sopra e sotto. Il dorso si vede anche in monopattino.

### I sei travestimenti **[M]**

| Travestimento | Testa | Corpo | Dorso |
|---|---|---|---|
| Gattino | orecchie a punta | tuta arancione | coda alzata |
| Cagnolino | orecchie pendenti | tuta marrone e panna | coda |
| Tartaruga | cappuccio con occhi | tuta verde | guscio |
| Coniglietto | orecchie lunghe | tuta bianca | pon-pon |
| Criceto | orecchie tonde e guance | tuta beige | codina |
| Pappagallino | cresta e becco | tuta verde, gialla e rossa | ali |

La tuta è una forma sola, ricolorata per ogni animale (quella del Pappagallino ha tre colori). Teste e dorsi sono disegni diversi. Quindi 6 teste, 6 dorsi e 1 tuta.

### Il quadro **[M]**

- Sulla parete della stanza c'è una cornice fissa, in un posto fisso da togliere dalla griglia del Task 23 (parete 12x3).
- Un tocco apre un pannello con i quadri che si hanno. Quello scelto resta nel salvataggio.
- I quadri sono immagini piatte, non scene in 3D: la cornice è una forma semplice con l'immagine sopra.
- All'inizio ci sono tre quadri: bosco, spiaggia e città. Li disegna Claude in codice, originali e nello stile del gioco, senza file da parte di Mara.
- Gli altri quadri non si comprano con i biglietti: si ricevono dal calendario di stagione (fase 3).

### Un ritocco alla stanza **[M]**

La porta sulla parete di casa (`home-door`, "Esci di casa") si toglie. Fa la stessa cosa dello zerbino davanti, che è l'uscita di tutte le stanze. Il posto libero accanto al televisore serve alla scrivania. La stanza resta 16x11 e la forma `house-door` resta nel codice.

## 5. Come è fatto

Scelte di Claude, basate sul codice di oggi. **[C]**

- **Salvataggio.** `readProgress` in `src/save/validate.ts` è rigido: un campo sbagliato rende nullo tutto il salvataggio. I campi nuovi (biglietti e pezzi presi, quadro scelto) seguono il modello di `settings` e `flowerShop`: tolleranti, con `repairX` e un valore di partenza, senza versione nuova né migrazione (`UPGRADES` è vuoto). Vanno aggiunti al tipo `Omit` di `readProgress` e a `validateState`.
- **Look.** `avatarLookSchema` è un `z.strictObject` usato anche dagli abitanti. I campi dei pezzi indossati sono facoltativi, con "nessun pezzo" come valore di partenza, e si leggono come `readLook` legge `topShape`. Le sette schede degli abitanti non cambiano, e i conteggi di triangoli `DEFAULT_LOOK_VERTICES`, `BAKER_VERTICES`, `INES_VERTICES` in `src/scene/avatar.test.ts` devono restare uguali: dicono che gli abitanti e l'aspetto di partenza non sono cambiati.
- **Avatar.** `setLook` in `src/scene/avatar.ts` ricostruisce il corpo: i pezzi indossati si aggiungono a quella costruzione, così il personaggio resta un oggetto solo e i colori passano da `bakeColors`. Il monopattino è un gruppo a parte: il dorso si attacca al corpo, che sale di `SCOOTER_HEIGHT` in sella.
- **Giorno del biglietto.** Una funzione a parte per la data in ora italiana, testabile con `Game.now()` finto. `dayKey` e `seasonOf` in `src/core/calendar.ts` usano la data locale del dispositivo: stagioni e sorprese restano così. Oggi non c'è nessun controllo quando la pagina torna in primo piano: serve un ascoltatore di `visibilitychange` che controlli il giorno, oltre al controllo al caricamento e al cambio del giorno a gioco aperto.
- **Frase del biglietto.** Non esiste un avviso di una riga che scompare: `Notice` è una finestra con un bottone. Serve un componente piccolo. La regola "solo quando libero" esiste già in `src/app/use-install-invite.ts` (`isFree`) e si riusa.
- **Pannelli.** Il portatile e il quadro sono luoghi da toccare come l'armadio: nodo con forma nuova in `SHAPE_NAMES` (`src/core/names.ts`) e nella mappa `shapes` (`src/scene/shapes/index.ts`), pannello nuovo sul modello di `PanelFrame` e `CityPanel` in `src/app/App.tsx`. L'interfaccia è Preact.
- **Porta tolta.** Si toglie il nodo in `src/sheets/places/home.json` e si aggiornano i test che nominano `home-door` (`interactions`, `spots`, `place-view`, `town`); i testi del gioco si rigenerano con `npm run texts`. Nelle storie non c'è nessun riferimento alla porta.
- **Sicurezza.** Tutto quello che si legge dal salvataggio (pezzi, quadro, biglietti) passa da validatori e si mostra come testo, mai come HTML. Il giorno del biglietto viene dalla data del dispositivo, quindi non è fidato: va bene perché non c'è niente da proteggere, e il numero di biglietti non può diventare negativo o enorme.

## 6. I tre pezzi dei lavori

Ogni pezzo chiude con i controlli verdi (lint, type check, prove, build), una verifica nel browser, e un push solo con un nuovo sì di Mara. Poi Mara prova sul telefono.

**Come si provano i biglietti sul telefono. [M, 2 gennaio 2027]** Mara sposta la data del telefono avanti di un giorno alla volta e riapre il gioco: a ogni riapertura arriva un biglietto. Il sito pubblicato non ha nessun link di prova per i biglietti (`?preview` resta solo nella versione di sviluppo). Quando Mara rimette la data giusta, la regola dei 2 giorni riporta il giorno ricordato a oggi, senza perdere i biglietti dei giorni veri che seguono.

1. **Quadro e porta.** Toglie la porta sulla parete. Cornice fissa sulla parete, tre immagini disegnate in codice, pannello di scelta, scelta nel salvataggio. Non dipende dai biglietti. Finito quando: si tocca la cornice, si sceglie un quadro, si riapre il gioco e il quadro è quello scelto; un salvataggio vecchio si legge ancora.
2. **Percorso completo con il Gattino.** Biglietto al giorno in ora italiana con la sua frase, scrivania con portatile, pezzo preso e messo nell'armadio, quarta scheda Travestimenti, righe Tuta, Testa e Dorso, i tre pezzi del Gattino disegnati e visibili in città, in stanza e in monopattino. Finito quando: con la data spostata di un giorno arriva un biglietto, con 6 biglietti si prende il Gattino, e si indossa intero o a pezzi misti (per esempio un pezzo solo, con gli altri tolti).
3. **Gli altri cinque animali.** Solo disegni e colori, sulla stessa struttura. Finito quando: tutti e sei compaiono nel portatile e si indossano. Qui si valuta la prova di velocità sul telefono, partendo dai triangoli aggiunti al personaggio.

## 7. Da riscrivere nei documenti

- Disegno di base, sezione 5: rimando a questo documento. Sezione 4: pannello a tre schede, la quarta è la scheda Travestimenti.
- Disegno 5.7 del gioco: l'armadio ha quattro schede e il portatile è nuovo. "Non c'è una moneta" diventa: nessuna moneta, ma un biglietto al giorno che si spende in pezzi di travestimento.
- `docs/game-notes.md`: stato della fase 2, e correggere la nota sulla fase 1 (righe 68-76 dicono ancora "commit non pubblicati": la fase 1 è pubblicata).
- Piano della prima versione, Task 23: il posto della scrivania e quello della cornice si tolgono dalle griglie.
- Testi del gioco in italiano: frase del biglietto, nomi dei pezzi e dei travestimenti, testo del portatile, nome dei tre quadri.

## 8. Lasciato a chi costruisce

Come disegnare in 3D i pezzi, e come attaccarli al corpo e alla testa. La forma esatta dei campi del salvataggio. Il posto preciso della scrivania e della cornice, e la loro dimensione. Come controllare il cambio del giorno a gioco aperto (un controllo a intervalli o un timer fino a mezzanotte). Il disegno delle tre immagini dei quadri e il loro formato dentro il gioco. L'icona della quarta scheda. I suoni. La griglia dei pezzi nel portatile.

## 9. Domande aperte

Nessuna per Mara in questo disegno. Restano aperte, ma sono della fase 3, le domande sui pezzi di stagione: costo, ritorno ogni anno, e cosa succede a chi ha solo una parte del set quando la stagione finisce.
