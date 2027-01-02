# Personaggio, vestiti e biglietto del giorno

Disegno in bozza, da approvare. Nasce dal brainstorming con Mara del 30 dicembre 2026. Le decisioni sono segnate **[M]** (di Mara) e le proposte **[P]** (di Claude, da confermare). Non si costruisce niente prima del sì di Mara.

## 1. Perché

- Il giocatore deve potersi creare e cambiare il personaggio. Oggi nel gioco non c'è nessuna schermata: il salvataggio ha `player: null` e l'avatar usa sempre un aspetto di prova. È il Task 20 del piano, nella fase F5.
- Mara vuole qualcosa da fare ogni giorno, che faccia tornare, e qualcosa da fare a storie finite. **[M]**
- Per questo, ogni giorno si riceve un biglietto, che si spende in vestiti per il personaggio. **[M]**
- Il gioco è per bambini da 7 anni che sanno leggere e per adulti nostalgici. Non ci sono monete, attese a tempo, perdite o fretta.

## 2. Obiettivi, non obiettivi, cose da evitare

**Obiettivi**

1. Una schermata del personaggio completa, per l'inizio del gioco e per l'armadio di casa.
2. Un biglietto al giorno e sei travestimenti da guadagnare.
3. Il personaggio resta un solo oggetto 3D leggero: la velocità sul telefono non peggiora.

**Non obiettivi, per ora**

- Vestiti di stagione e calendari dell'avvento. Mara è orientata a farli tornare ogni anno, ma la decisione è rimandata. **[M]**
- Album dei ricordi (Task 25, fase F6): si progetta dopo, a parte.
- Vestiti per i pet o disegni presi da Top-Pet. **[M]** Da Top-Pet si riprende solo l'idea: set di tre pezzi, ognuno sbloccato da solo.
- Monete, pagamenti, negozi con prezzi in soldi.
- Cambiare i vestiti degli abitanti.

**Da evitare**

- Il biglietto non deve diventare un obbligo: chi salta un giorno non è punito e non vede conti alla rovescia.
- Il portatile non deve sembrare un negozio online: è un posto della casa, dove si provano i vestiti.

## 3. Approcci valutati

- **A. Tutto in un colpo:** schermata, biglietti, portatile e travestimenti in una fase. Blocco troppo grande, con molti disegni 3D, e ogni push va online subito.
- **B. Due fasi, una sopra l'altra:** prima il personaggio, poi biglietti e travestimenti. **Scelta da Mara.** Ogni fase si prova sul telefono e si può fermarsi dopo la prima.
- **C. Prima biglietti e portatile:** scartata. I premi si indossano nell'armadio, che prima non c'è.
- **D. Aprire Top-Pet come gioco ospite:** scartata. Top-Pet veste solo i pet.

## 4. Fase 1: il personaggio

È il Task 20 del piano, ampliato. Il titolo con il tappeto che si srotola e le partenze restano come nel piano.

**La schermata** ha due schede **[M]**:

- **Cambia aspetto:** pelle (5 toni), capelli, colore dei capelli. I tagli sono sei: ricci, caschetto, corti, lunghi, coda, a punte. Corti e lunghi sono nuovi. **[M]**
- **Che cosa mi metto?:** sopra, sotto, accessorio e, in fase 2, i pezzi guadagnati. **[M]** La scheda ha quattro schede interne, Travestimenti, Testa, Corpo, Dorso. **[M]** In fase 1 Travestimenti e Dorso sono vuote e non si mostrano.

**Forma e colore.** Come in Rosmarino, sopra e sotto hanno una forma e un colore. **[M]**

| Parte | Forme | Colore |
|---|---|---|
| Sopra | maglietta, felpa, camicia | 6 colori |
| Sotto | pantaloni, gonna, salopette | 6 colori |
| Accessorio (Testa) | cuffie, occhiali, cappellino, niente | fisso |

Ogni colore ha un nome leggibile. Il nome del personaggio si scrive nella schermata dell'inizio: `cleanName` toglie spazi doppi e caratteri di controllo, taglia a 12 caratteri, e il vuoto diventa "Pop" (come nel piano). "Fatto" è sempre visibile senza scorrere.

**Dove si apre:** all'inizio di una partita nuova, dall'armadio di casa con un tocco e dalle impostazioni. Il tocco sull'armadio apre sempre la schermata: le frasi di oggi ("I vestiti sono ancora da stirare…") escono dall'armadio e dai testi. **[P]** "Fatto" riporta dov'era il giocatore, e cambiare personaggio non tocca storie, oggetti e posizione. Un salvataggio già esistente ha `player: null`: alla prossima apertura la schermata compare una volta, per scegliere nome e aspetto. **[P]**

**Per chi costruisce.** Le forme nuove da disegnare in 3D sono felpa, camicia, gonna, salopette, e i capelli corti e lunghi. Maglietta, pantaloni e i quattro tagli attuali ci sono già.

## 5. Fase 2: biglietti e travestimenti

Le proposte di questa sezione sono state decise da Mara il 2 gennaio 2027. Il testo aggiornato, con l'ordine dei lavori, è in `2027-01-02-tickets-and-costumes-design.md`: in caso di differenza vale quello.

**Il biglietto.** Si riceve uno alla prima apertura del gioco di ogni giorno, senza fare altro. **[M]** Il giorno cambia a mezzanotte in ora italiana, ovunque sia il giocatore. **[M, letto da Claude come `Europe/Rome`]** I biglietti si mettono da parte, senza limite. **[P]** Si dà solo se il giorno è successivo all'ultimo ritirato, così spostare la data indietro non dà niente. Il primo biglietto arriva alla prima apertura, quindi il primo pezzo si prende dal secondo giorno. "Prima apertura" vuol dire: il gioco si carica, la pagina torna in primo piano dopo una pausa, o a gioco aperto cambia il giorno. In tutti e tre i casi si controlla se il giorno è nuovo. Una frase breve dice che è arrivato un biglietto, ma compare solo quando il giocatore è libero: mai sopra la schermata del personaggio, una storia o il film, e dopo la loro chiusura. **[P]**

**Il portatile.** Sta su una scrivania nella stanza di casa. **[M]** Un tocco apre un pannello con il personaggio che prova il pezzo, il costo e i biglietti che si hanno. Mostra tutti i pezzi, anche quelli che mancano. **[P]** Un pezzo si prende con un tocco, senza conferma e senza rimborso, perché costa poco. **[P]** Un pezzo preso finisce nell'armadio. **[M]**

**L'armadio** mostra solo ciò che si è guadagnato. **[M]** Nella scheda interna Travestimenti compaiono solo i travestimenti di cui si hanno tutti e tre i pezzi, e un tocco mette addosso tutti e tre. **[P]** I pezzi singoli stanno nella scheda del loro posto. Si possono mescolare pezzi di travestimenti diversi, perché ogni pezzo ha il suo posto: testa, corpo, dorso. **[P]** Un pezzo del corpo prende il posto di sopra e sotto finché lo si indossa. **[M]**

**Testa: accessorio e pezzo del travestimento.** Sono due cose diverse nella stessa scheda. Gli occhiali si portano sempre, anche con un pezzo di testa. Cuffie e cappellino si nascondono finché si indossa un pezzo di testa, e tornano quando lo si toglie. I capelli restano visibili sotto le orecchie e spariscono sotto un cappuccio o un cappello. **[P]**

**Dove si vede.** Il vestito indossato si vede ovunque compaia l'avatar del giocatore, in città e nella stanza. I giochi ospiti e gli abitanti non cambiano. Il corpo di un travestimento tiene braccia e gambe animate, come sopra e sotto, e il dorso si vede anche in monopattino. **[P]**

**I sei travestimenti** sono quelli degli animali del gioco. **[M]** Ogni pezzo costa 2 biglietti, quindi 6 per un travestimento e 36 per tutti. **[M]** I pezzi sono una proposta di Claude. **[P]**

| Travestimento | Testa | Corpo | Dorso |
|---|---|---|---|
| Gattino | orecchie a punta | tuta arancione | coda alzata |
| Cagnolino | orecchie pendenti | tuta marrone e panna | coda |
| Tartaruga | cappuccio con occhi | tuta verde | guscio |
| Coniglietto | orecchie lunghe | tuta bianca | pon-pon |
| Criceto | orecchie tonde e guance | tuta beige | codina |
| Pappagallino | cresta e becco | tuta verde, gialla e rossa | ali |

Per ridurre i disegni, la tuta può essere una forma sola, ricolorata per ogni animale. **[P]**

**Il quadro.** Sulla parete della stanza c'è una cornice fissa. **[M]** Un tocco apre un pannello con i quadri che si hanno, e quello scelto resta nel salvataggio. **[M]** I quadri sono immagini piatte, non scene in 3D: la cornice è una forma semplice con l'immagine sopra. **[M, 31 dicembre 2026]** All'inizio ci sono tre quadri: bosco, spiaggia e città. **[M]** Gli altri quadri non si comprano con i biglietti: si ricevono come premi del calendario di stagione (fase 3, sotto). **[M]** La cornice riserva un posto fisso sulla parete, da togliere dalla griglia del Task 23. **[P]** Da decidere: chi disegna le immagini e in che formato.

**Fase 3, calendario di stagione.** Idea di Mara, 31 dicembre 2026, dall'esempio di Zoo 2 Animal Park (upjers): ogni mese una specie di calendario dell'avvento, con un premio per ogni giorno in cui si entra. Non si costruisce prima di aver aggiunto un po' di storia. **Il calendario regala, non vende.** **[M]** I premi sono i pezzi di stagione: oggetti per la casa, vestiti, figurine (stickers), premi di ringraziamento tipo "grazie per aver festeggiato con noi", e altro che verrà in mente. **[M]** I biglietti restano solo per il portatile e i sei travestimenti degli animali. Entrare in un giorno dà un biglietto e segna una casella del calendario. **[M]** Da decidere più avanti: mese o stagione, premio finale e bonus per i giorni in più, se contano i giorni di fila (nell'esempio no), dove si tengono figurine e premi di ringraziamento (forse nell'album dei ricordi), e cosa succede a chi non ha preso tutti i pezzi quando il mese finisce (domanda 2, sotto).

## 6. Come è fatto

Scelte di Claude, da correggere. **[P]**

- **Salvataggio.** Campi nuovi facoltativi, con valori di partenza, letti con tolleranza come `settings` e `flowerShop`. Non servono versione nuova né migrazione. Oggi il lettore è rigido: un valore sbagliato nel look rende illeggibile tutto il salvataggio, quindi i campi nuovi non devono poter rompere un salvataggio esistente. Serve un nuovo elemento in `GameState` per i biglietti e i pezzi presi, e l'aspetto indossato sta in `player`.
- **Look.** Si aggiungono la forma di sopra, la forma di sotto e i sei tagli. Gli abitanti usano lo stesso tipo di look e lo schema è rigido: i campi nuovi sono facoltativi, con "maglietta" e "pantaloni" come valore di partenza, così le sette schede degli abitanti non cambiano.
- **Avatar.** Oggi è costruito una volta sola, in `build()` di `src/scene/world.ts`. Cambiare vestito significa ricostruirlo. I pezzi indossati si aggiungono alla stessa costruzione, così il personaggio resta un oggetto solo.
- **Giorno del biglietto.** Una funzione a parte per la data in ora italiana. Il gioco non ha oggi nessuna gestione dei fusi, e stagioni e sorprese continuano a usare la data del dispositivo. Spostare la data in avanti dà biglietti in anticipo: lo accettiamo, perché il design dice già che spostare la data non rompe niente e non c'è una gara.
- **Armadio e portatile.** Oggi l'armadio mostra solo una frase. Servono un nuovo tipo di luogo da toccare e un nuovo pannello, sul modello degli altri (`PanelFrame`, `CityPanel` in `src/app/App.tsx`). Il portatile e la scrivania sono forme nuove della stanza, disegnate in codice. La stanza deve avere posto per la scrivania, e il tocco deve essere facile da trovare sul telefono: da verificare.
- **Velocità.** Si misura sul telefono alla fine di ogni fase.
- **Sicurezza.** Il nome scritto dal giocatore passa da `cleanName` e si mostra come testo, mai come HTML. Il look letto dal salvataggio passa dal validatore. Il biglietto dipende dalla data del dispositivo, quindi non è un dato fidato: va bene perché non c'è niente da proteggere.

## 7. Da riscrivere nei documenti

- Design doc 5.7: "Non c'è una moneta" diventa: nessuna moneta, ma un biglietto al giorno che si spende in vestiti. L'armadio cambia il personaggio e ha due schede. Il portatile è nuovo.
- Design doc 5.8: le sorprese già viste tornano senza premio. Il biglietto non dipende dalla sorpresa, quindi la regola resta.
- Design doc 5.1: il personaggio si crea con pelle, capelli, sopra, sotto, accessorio, nome.
- Piano, Task 20: forme, sei tagli e due schede. Nuovo task della fase 2 dopo F5, con la schermata del portatile, i biglietti e i sei travestimenti.
- Testi del gioco in italiano: frase del biglietto, nomi dei colori, nomi dei pezzi, testo del portatile.

## 8. Lasciato a chi costruisce

Come disegnare in 3D le forme e i pezzi, la griglia dei riquadri nel pannello, i suoni, l'ordine dei task dentro ogni fase, la forma esatta dei nuovi campi del salvataggio.

## 9. Domande aperte per Mara

1. ~~Se un giorno si salta, il biglietto si perde o si recupera?~~ **Deciso da Mara, 31 dicembre 2026:** si perde. Il biglietto serve a invitare ad aprire il gioco più spesso.
2. Pezzi di stagione: si preparano dopo aver aggiunto un po' di storia, non sono urgenti. **[M]** Idee di Mara: Pasqua (coniglietto pasquale, cesto e uova per la casa, un quadretto); estate (occhiali da sole di fogge diverse, cappellini con visiera diversi, costume, sdraio, quadretto, asciugamano); autunno (quadretto, vestito a tema da pensare, sciarpa, tappeto a foglia); Natale (albero, ghirlande tonde e lunghe, vestito natalizio, quadro). Restano aperti: costo, ritorno ogni anno, e cosa succede a chi ha solo una parte del set quando la stagione finisce. I set contengono anche pezzi per la casa, e si ricevono dal calendario di stagione (fase 3), non si comprano.
3. Album dei ricordi: progetto a parte, dopo la fase 2.
