# Top Pop Ville: design doc della prima versione

Data: 26 dicembre 2026. Stato: **approvato da Mara il 26 dicembre 2026**, comprese tutte le proposte [P]. Modificato il 27 dicembre 2026 con le nuove decisioni di Mara: case degli amici, indizio della "A", crescita sui quattro lati, joystick sul telefono, lavoro su `main`. Alla chiusura della F1 si sono aggiunti armadio e balconata in casa, il pappagallino nel bosco, la fascia "gioco in sviluppo", il joystick a destra, la scelta tra telefono e console su PC e il pulsante per tornare al Lab: Mara ha approvato queste aggiunte il 28 dicembre 2026. Task: TOP-4, epica TOP-1.

Legenda: **[M]** = deciso da Mara. **[P]** = proposta di chi scrive, approvata da Mara: il 26 dicembre 2026 con questo documento, il 27 dicembre 2026 per le case degli amici (sezione 5.2) e i dettagli del joystick (sezione 5.3), il 28 dicembre 2026 per i cinque dettagli scritti alla chiusura della F1 (elenco nella sezione 9).

## 1. In breve

Top Pop Ville è una piccola città 3D appoggiata su un tappeto di strade, come quello delle macchinine. Giri in monopattino, conosci gli abitanti e risolvi i loro problemi. Ogni storia cambia la città per sempre, e alcune, quando finiscono, srotolano un nuovo pezzo di tappeto.

Il gioco esce piccolo e poi cresce. Cambia anche tra giorno e notte, con le stagioni e con le giornate speciali.

La prima versione ha la città di partenza, due pezzi di tappeto da srotolare (bosco e spiaggia), tre storie e un finale comune: il cinema all'aperto sulla sabbia. Il primo aggiornamento dopo l'uscita è la scuola. **[M]**

```
un abitante ha un problema → hint → lo risolvi
        ↑                              ↓
nuovi abitanti ← si srotola un pezzo ← il luogo cambia per sempre
```

## 2. Perché e per chi

- **Per chi [M]:** bambini dai 7 anni che sanno leggere e adulti nostalgici degli anni 90. Unisex.
- **Spirito [M]:** i mondi tascabili anni 90, con nomi, personaggi e disegni originali.
- **Difetti da evitare [M]:**
  - My Tamagotchi Forever: sbloccato tutto non resta nulla, ogni cosa costa troppo, chiede di continuo soldi veri.
  - Il gioco di Polly: dopo poche settimane le amiche ripetono le stesse missioni e ricompense.
- **Piaciuto nel mockup [M]:** lo srotolamento dopo lo sblocco e gli hint delle missioni. Sono il cuore del gioco.

## 3. Obiettivi e confini

**Obiettivi**

1. Una prima versione piccola ma finita: ogni storia ha un vero finale.
2. Aggiungere un pezzo di città senza toccare il codice del gioco, salvo quando il pezzo porta una meccanica nuova.
3. Chi gioca non perde mai i progressi per un aggiornamento.
4. Si gioca bene su un telefono di fascia media.

**Fuori dalla prima versione**

- Scuola visitabile: è il primo aggiornamento dopo l'uscita. **[M]**
- Viaggi in barca, isole, giochi da spiaggia ed eventi estivi. La spiaggia c'è, con il porticciolo e la pesca semplice. **[M]**
- Capitali: sono un'altra espansione, con l'aeroporto. **[M]**
- Interni delle case degli amici: arrivano con il primo aggiornamento. Nella prima versione le case si vedono da fuori. **[M]**
- Prova su iPhone e app sugli store. **[M]**
- Pet, luna park, discoteca visitabile e montagna. Arrivano dopo, uno alla volta. **[P]**
- Altri minigiochi oltre alla pesca, altri mezzi oltre al monopattino, editor visuale, altre lingue. **[P]**

Che cosa si sa già degli aggiornamenti è nella sezione 5.11.

**Da non fare mai [P]**

- Soldi veri, pubblicità, attese a tempo: nessuna storia si ferma per far aspettare. La sorpresa del giorno è un di più.
- Account, tracciamento, chat o contatti tra giocatori.
- Punizioni per chi non gioca: niente serie di giorni da mantenere, niente premi che scadono.
- Missioni ripetibili o generate a caso. Unica eccezione: rigiocare dall'album una giornata speciale, che dà il suo oggetto una volta sola.

## 4. Approcci valutati

| | A. Three.js con schede | B. Three.js con editor visuale | C. Godot |
|---|---|---|---|
| Pezzi nuovi | file di dati | trascinati in un editor nostro | trascinati nell'editor di Godot |
| A favore | tecnologia del mockup già provata; pagina leggera | Mara compone da sola | editor pronto; buona strada verso gli store |
| Contro | si compone scrivendo | un secondo programma da costruire e mantenere; ritarda l'uscita | si riparte da zero; file web di solito grandi; vari problemi di Safari con WebGL 2, secondo la sua guida |

**Scelta di Mara [M]: A.** L'editor visuale può arrivare dopo e leggerà le stesse schede. Unity è stato scartato: funziona sui browser dei telefoni, ma fa ripartire da zero senza un vantaggio per questo gioco.

Il codice del mockup è usa e getta. Il gioco si riscrive pulito e dal mockup prende aspetto, proporzioni e lezioni.

## 5. La prima versione

### 5.1 Inizio [P]

1. Compare il tappeto arrotolato con il logo. Un tocco lo srotola ed ecco la città: lo srotolamento si vede subito, non solo dopo la prima storia.
2. Si crea il personaggio: pelle, capelli, vestiti, accessorio, nome. Il nome resta sul dispositivo. Si può cambiare tutto in seguito, dall'armadio di casa **[M]** o dalle impostazioni.
3. Si parte davanti a casa, con il monopattino. Il primo hint porta da Nilo.

### 5.2 La città

- Aspetto come nel mockup approvato: base verde stondata, casette dai tetti rossi e blu, strade grigie, rotonda, traffico leggero, insegne in italiano. **[M]**
- Gli edifici speciali sono oggetti anni 90 che si aprono; gli altri sono casette da cartone. **[P]**
- Luoghi in cui si entra: **casa** (televisore), **parco** (cestino della merenda), **videoteca** (videocassetta gigante). **[P]**
- **Bosco e spiaggia** sono i due pezzi di tappeto della prima versione **[M]**. Stanno all'aperto e si percorrono come la città. **[P]**
- **Bosco:** la torretta è una scena a parte, con la vista dall'alto. La vista mostra la città com'è in quel momento: prima un rotolo in fondo alla strada, poi il mare. Il bosco prende il posto delle capitali, che nel mockup stavano sotto il rotolo e arriveranno con la loro espansione. **[P]**
- **Pappagallino:** passa per un momento nel bosco di Teo, senza spiegazioni. È il primo dei pet che arriveranno dopo l'uscita. **[M]** Si posa su un ramo quando la lanterna illumina il bosco e non c'è più quando finisce la storia di Teo. Nessuno ne parla e un tocco non mostra nessuna frase. **[P]**
- **Spiaggia:** sabbia, mare e un porticciolo dove si pesca. La barca si vede ma è in riparazione. **[M]** Un tocco sulla barca mostra una frase. **[P]**
- **Piazza piccola** al centro della città di partenza, con la bacheca. Fa parte della città: non è un terzo pezzo di tappeto. **[M]** Che cosa mostra la bacheca è nella sezione 5.6.
- **Scuola:** l'edificio si vede ma è chiuso. Un tocco mostra una frase che dice che aprirà, senza una data. **[P]**
- Pizzeria, edicola, forno e fioraio restano negozi da guardare: un tocco mostra una frase. Le frasi cambiano con il giorno, la stagione e le storie finite. I negozianti compaiono sulla porta quando una storia ne ha bisogno, come nel capitolo 2 di Nilo. **[P]**
- Discoteca e luna park del mockup non ci sono ancora: torneranno come pezzi nuovi. Al posto della discoteca c'è un prato. Al posto del luna park c'è un prato con due case degli amici. **[P]**
- **Case degli amici:** si vedono dall'inizio, chiuse, e si aprono una alla volta, così la città si popola. Quando un amico si sistema, le persiane si aprono, compare il nome sulla cassetta della posta e di notte si accendono le luci. **[M]** Un tocco mostra una frase. **[P]**
- Le case sono sette. Quelle di Nilo, Teo e Ines si aprono quando finisce la loro storia. Le altre quattro restano vuote, con la cassetta della posta senza nome: aspettano chi arriverà con gli aggiornamenti. I negozianti abitano sopra il loro negozio. **[P]**
- Mappa con i luoghi da toccare per andarci. **[M]** Il personaggio ci va da solo lungo le strade, come nel mockup. **[P]**

**Pesca [P]:** un tocco lancia la lenza, il galleggiante affonda dopo pochi secondi, un altro tocco tira su. Chi tocca tardi riprova subito. Si pescano 12 cose diverse, tra pesci e oggetti buffi anni 90: la prima volta ognuna entra in una pagina dell'album, poi si ributta in mare. Non dà monete né oggetti per la casa. Si apre con la spiaggia e resta dopo il finale **[M]**.

### 5.3 Come ci si muove

- In monopattino o a piedi. **[M]**
- **Telefono:** un joystick virtuale classico, come nei giochi per telefono. Il personaggio va nella direzione del dito. Non ci si muove indicando un punto della strada, come sul PC. **[M]** (27 dicembre 2026)
- Il joystick sta in basso a destra, perché a sinistra è scomodo **[M]** (27 dicembre 2026); il pulsante monopattino/a piedi sta in basso a sinistra **[P]**. Il joystick c'è in città e nei luoghi, e sparisce quando si apre un dialogo o un pannello. Un tocco su un luogo, una persona o un segno porta ancora lì il personaggio da solo; un tocco sulla strada non fa nulla. **[P]**
- **PC:** tocco su una strada, un luogo o una persona, oppure frecce. **[M]**
- Il personaggio non deve mai girare all'infinito attorno a un ostacolo. Regole già trovate con il mockup: lo scivolamento segue il verso del movimento; il viaggio finisce se il giocatore quasi non si sposta per 0,3 s o se per 1 s non si avvicina alla meta. Da provare in simulazione a 60, 30 e 20 fotogrammi al secondo.

### 5.4 Storie e abitanti

Regole **[P]**:

- Ogni abitante ha una storia in 3 capitoli, con un finale. Un capitolo dura da 5 a 10 minuti.
- Ogni capitolo cambia qualcosa che si vede, per sempre.
- Finita la storia, l'abitante resta: ha frasi nuove, commenta le stagioni e compare nelle storie degli altri. Non ridà mai una missione già fatta.
- Le azioni di un capitolo sono: parlare, cercare un oggetto, portarlo a qualcuno, scegliere una risposta, usare un oggetto del luogo, mettere cose nell'ordine giusto.
- Le scelte cambiano battute e dettagli visibili, non bloccano mai la storia. Non si può perdere.

Traccia delle tre storie **[P]**. Sono decisi da Mara **[M]**: il bosco come premio di Nilo, la spiaggia come premio di Ines, la cassetta girata dalla torretta che mostra il mare, il finale comune sulla sabbia. I testi completi si scrivono durante lo sviluppo e Mara li approva prima dell'uscita.

| Abitante | Problema | Capitoli | Finale |
|---|---|---|---|
| **Nilo**, gelataio, parco | Il gusto segreto è scappato | 1. ritrovare il barattolo viola; 2. scoprire di che cosa sa il "sabato mattina" chiedendo ai negozianti; 3. la festa del gusto nuovo | Il chiosco cambia per sempre e **si srotola il bosco** |
| **Ines**, videoteca | Una cassetta senza etichetta mostra la città vista dall'alto e un mare che oggi non c'è | 1. rimettere in ordine i pezzi del nastro; 2. trovare i punti ripresi: ci sono tutti, tranne il mare; 3. salire sulla torretta con la cassetta e capire che il mare è sotto il rotolo in fondo alla strada | La cassetta va in onda sulla tele di casa, in videoteca si apre l'angolo cinema e **si srotola la spiaggia** |
| **Teo**, guardiano del bosco | Una luce lampeggia di notte tra gli alberi | 1. seguire le tracce; 2. riparare la vecchia lanterna; 3. salire sulla torretta | La lanterna illumina il bosco e la torretta resta aperta. Lassù c'è una custodia vuota di videocassetta, con una "A" cucita su un'etichetta di stoffa **[M]**: è quella della cassetta di Ines, ma lo si scopre nel suo capitolo 3. Di chi sia la "A" non lo sa nessuno: è il primo indizio di una storia che continua dopo l'uscita |

Ordine:

1. Nilo è il primo. La videoteca di Ines apre dopo il suo primo capitolo.
2. Finita la storia di Nilo si srotola il bosco, e lì si incontra Teo.
3. Il terzo capitolo di Ines chiede la storia di Teo finita, perché la risposta è la sua torretta. Finché manca, il segno di Ines non si vede. Il biglietto della missione indica l'abitante che si può aiutare subito: Nilo se il bosco è chiuso, poi Teo.
4. Finita la storia di Ines si srotola la spiaggia: è sempre l'ultimo pezzo ad aprirsi.
5. A quel punto si può giocare il **finale comune**. È un capitolo in più di circa 5 minuti, guidato da Ines: si preparano schermo e sedie sulla sabbia, poi i tre abitanti e i negozianti guardano la cassetta davanti al mare vero. Comincia quando il giocatore tocca il suo segno, uno schermo sopra la spiaggia. Dopo, lo schermo resta sulla sabbia. Non conta per stelle e livello della città.

I primi due capitoli di Ines si giocano prima, durante o dopo la storia di Teo. Per questo la storia di Teo non nomina la cassetta come se il giocatore la conoscesse già.

**Giorno e notte [M]:** la città ha il giorno e la notte. Cambiano con la storia, e il giocatore può impostarli con un orologio. Alcuni personaggi possono esserci solo di giorno o solo di notte.

Come funziona **[P]**:

- L'orologio è un pulsante sempre visibile in città, a forma di orologio digitale anni 90. Un tocco passa da giorno a notte e viceversa. L'ora vera del dispositivo non conta: nessuno deve aspettare la sera per giocare.
- Quando un capitolo chiede la notte o il giorno, la storia cambia l'ora da sola. Finita la scena, il giocatore torna a decidere.
- La luce vale per tutta la città e tutti i pezzi. Di notte si accendono lampioni, finestre e insegne.
- Nella prima versione Nilo e i negozianti ci sono di giorno, Teo di notte, Ines sempre. Il finale comune è di notte e ci sono tutti.
- Una storia non si blocca mai per l'ora sbagliata. Se il personaggio non c'è, il segno resta sul suo posto con un piccolo sole o una piccola luna, e un tocco sul segno propone di cambiare l'ora. "Portami lì" la cambia da solo.
- Alcune sorprese del giorno si trovano solo di notte: il biglietto in bacheca lo dice.

### 5.5 Livelli, relazioni e srotolamento

- Edifici e zone si aprono con livelli e relazioni. **[M]**
- **Relazione** = capitoli finiti con un abitante, da 0 a 3 stelle. **Livello della città** = totale dei capitoli finiti. Non esistono punti da accumulare ripetendo azioni. **[P]**
- Ogni edificio o zona ha nella scheda la sua condizione: un livello della città, una relazione, o entrambi. Nella prima versione: videoteca al livello 1, bosco con 3 stelle di Nilo, spiaggia con 3 stelle di Ines. **[P]**
- Un pezzo di tappeto si srotola sempre come premio di una storia finita. Lo scioglie il giocatore, con un tocco sul nastro. **[P]**
- I due rotoli si vedono dall'inizio, in fondo a due strade diverse. Prima del momento giusto, un tocco mostra una frase. **[P]**
- Ogni pezzo ha una sorpresa propria mentre si apre. Per il bosco: gli alberi saltano su uno dopo l'altro e parte uno stormo di uccelli. Per la spiaggia: gli ombrelloni si aprono uno dopo l'altro, poi arriva la prima onda. In inverno, al posto degli ombrelloni, si alzano in volo i gabbiani. **[P]**
- Quando non ci sono altri pezzi da aprire, in fondo a una strada c'è un rotolo con il cartello "Il prossimo pezzo è ancora in lavorazione". Nessuna data promessa. **[P]**

### 5.6 Trovare le storie: segno, hint, bacheca

**Segno [M]:** un fumetto con l'oggetto della storia sopra la casa giusta. È la guida principale.

- Oggetti: barattolo viola per Nilo, videocassetta per Ines, lanterna per Teo. **[P]**
- Compare in città e sulla mappa quando un abitante ha un capitolo da cominciare o aspetta il giocatore. Se l'abitante non ha una casa, sta sopra di lui. **[P]**
- Se le storie aperte sono più d'una, ognuna ha il suo segno. Quello della storia seguita dall'hint si muove. **[P]**
- Non indica mai dove si trova un oggetto da cercare: quello è compito degli hint. **[P]**

**Hint**

- Un hint è una frase breve che dice dove guardare, non la soluzione. **[P]**
- Tre gradini **[P]**: il primo arriva con la missione; il secondo, più chiaro, dopo circa 60 secondi di gioco senza progressi; il terzo è il pulsante "Portami lì" sul biglietto. Se c'è un oggetto da cercare, porta vicino, non sull'oggetto.
- **Biglietto della missione [P]:** sempre apribile, mostra a che punto è ogni storia aperta. Nel mockup l'hint spariva cambiando luogo.
- Se le storie aperte sono più d'una, l'hint segue l'ultima toccata. Dal biglietto se ne sceglie un'altra.

**Bacheca [M]:** sta nella piazza piccola al centro della città di partenza.

- Mostra i biglietti degli abitanti, la sorpresa del giorno, le feste e le aperture in arrivo.
- Un tocco su un biglietto mostra il posto sulla mappa.
- Non è mai obbligatoria: nessuna storia chiede di leggerla.
- C'è dall'inizio del gioco. Le feste sono le giornate speciali. Le aperture in arrivo, come la scuola e la barca, non hanno mai una data. **[P]**
- Non sostituisce il biglietto della missione, che il giocatore ha sempre con sé. **[P]**

### 5.7 Casa e decorazioni

- Mobili e decorazioni si guadagnano. **[M]**
- Si ottengono con i capitoli, le giornate speciali e le sorprese del giorno. Non c'è una moneta. **[P]**
- La casa ha un **armadio** per cambiare il personaggio e una **balconata**, cioè un secondo piano. **[M]**
- La balconata è una seconda zona della casa, piccola e piatta, con la ringhiera. Ci si arriva toccando la scala, e toccandola di nuovo si scende. Un tocco sull'armadio apre la schermata del personaggio. **[P]**
- Stanza e balconata si arredano allo stesso modo. Si sceglie un oggetto dall'inventario, si tocca dove metterlo, si ruota, si toglie. Gli oggetti si agganciano a una griglia e non si sovrappongono. Colore di pareti e pavimento a scelta. **[P]**
- 25 oggetti nella prima versione: 9 dai capitoli, 1 dal finale comune, 4 dalle giornate speciali, 11 dalle sorprese del giorno. **[P]**

### 5.8 Stagioni, giornate speciali, sorprese

La città cambia con le stagioni e gli eventi **[M]**. Come funziona **[P]**:

- **Stagioni:** seguono la data del dispositivo, emisfero nord, e cambiano il 21 marzo, il 21 giugno, il 23 settembre e il 21 dicembre. Cambiano colori del prato, chiome degli alberi, particelle (petali, foglie, neve), vetrine e frasi dei negozi. Valgono per tutti i pezzi, anche futuri: in inverno la spiaggia ha la neve e gli ombrelloni chiusi. La pesca funziona in ogni stagione.
- **Giornate speciali [M]:** il calendario delle giornate mondiali (amicizia, pizza, spazio, gatto, sole, luce e tante altre) è la fonte di spunti per i contenuti nuovi, nel tempo. Non c'è un elenco fisso. Da una giornata può nascere una festa, ma anche un abitante, un oggetto o un luogo nuovo.
- **Nella prima versione** ci sono quattro giornate. Si scelgono poco prima di scriverle, tra quelle che cadono dopo l'uscita, e la data si controlla su una fonte ufficiale. Mara approva la scelta. Ognuna veste la città a tema e ha una piccola storia di circa 5 minuti con un oggetto per la casa. La storia ha un capitolo solo, con segno e hint come le altre, e usa abitanti e negozianti che ci sono già. La festa torna ogni anno nella sua data: chi ha già finito la storia vede la città a tema e può rigiocarla, senza un secondo oggetto.
- **Album:** ogni giornata resta giocabile per sempre dall'album. Nella scheda c'è la data della prima uscita: da quel giorno la giornata è nell'album di tutti, anche di chi comincia dopo. Quelle passate prima della pubblicazione ci sono da subito. Giocarne una dall'album veste la città a tema finché non la si chiude.
- **Sorpresa del giorno:** una cosa piccola da trovare nei pezzi già aperti (un oggetto fuori posto, un passante buffo, una vetrina strana). La si incontra girando, oppure si guarda la bacheca. Ognuna lascia una figurina nell'album; 11 danno anche un oggetto per la casa. Se ne prepara una riserva di 40, senza ripetizioni finché non è finita. Poi tornano solo come scenette, senza premio, finché non se ne aggiungono di nuove. Saltare un giorno non ne fa perdere nessuna: la riserva aspetta.
- Spostare la data del dispositivo non rompe nulla. Permette di avere prima sorprese e giornate, e va bene così: non c'è una gara.

### 5.9 Schermi

- **Telefono [M]:** verticale e orizzontale, con il joystick virtuale per muoversi (sezione 5.3) e il tocco per il resto.
- **PC [M]:** stessa pagina, dentro una finestra che simula una console, con croce direzionale e pulsanti A e B cliccabili oltre alla tastiera. Due pulsanti in alto a destra, "Telefono" e "Console", passano dalla console a un telefono dritto con il joystick e viceversa, come in Top-Pet. **[M]** (27 dicembre 2026) All'inizio c'è la console e la scelta resta sul dispositivo. **[P]**
- **Torna al Lab:** nel browser un pulsante sempre visibile, anche a schermo intero, riporta a `https://lab.maramelchiori.it/`. **[M]** (27 dicembre 2026) Sta in alto a sinistra, anche durante il caricamento e gli avvisi. **[P]** Nel gioco installato non c'è. **[M]** (29 dicembre 2026)
- Schermate: titolo, città, luogo, mappa, biglietto della missione, bacheca, personaggio, casa in modalità arredo, album, impostazioni.
- Impostazioni **[P]:** volume, movimento ridotto, testo più grande, copia dei progressi, ricomincia da capo (con doppia conferma).

### 5.10 Testi, suoni, accessibilità [P]

- Solo italiano. Frasi corte, parole comuni, massimo circa 140 caratteri per battuta. I testi stanno nelle schede, non nel codice.
- Suoni: effetti brevi e una musica di sottofondo per luogo. Solo materiale originale o con licenza che permette l'uso, elencato in una pagina crediti. Il suono parte dopo il primo tocco e si spegne con un pulsante. Nessuna informazione arriva solo dal suono o solo dal colore.
- Si rispetta l'impostazione di sistema "riduci movimento".

### 5.11 Dopo l'uscita

Non fa parte della prima versione. Serve a chi costruisce per non chiudersi la strada.

**Come cresce la città [M].** Allarga i confini srotolandosi sui quattro lati e svela così i mezzi di trasporto. Non ci sono quartieri a tema: negozi, servizi, case e mezzi sono mescolati, come in una città vera. Luna park, zoo, cantiere, aeroporto e bosco stanno fuori dal centro. La mappa approvata da Mara il 27 dicembre 2026 è in `docs/content/world-ideas.md`; ogni pezzo avrà comunque il suo progetto e il suo sì.

**Case degli amici [M].** Dal primo aggiornamento si entra.

**Scuola, primo aggiornamento [M].** Classi di matematica, italiano, scienze, storia e altre, con piccoli giochi e qualche personaggio. Come funziona **[P]**:

- Apre una classe alla volta. Ogni classe ha un insegnante con una sua storia e 2 o 3 giochi brevi legati alla città.
- I giochi si scrivono nelle schede, con più livelli di difficoltà.
- Nessun voto. Chi sbaglia riprova. I premi sono oggetti per la casa.

**Spiaggia [M].** La barca viene riparata e porta alle isole: ogni isola è un piccolo tappeto nuovo. Arrivano anche i giochi da spiaggia e gli eventi estivi.

**Capitali [M].** Sono un'altra espansione, con l'aeroporto da cui si parte.

**Giornate speciali [M].** Il calendario continua a dare spunti per contenuti nuovi (sezione 5.8).

**iPhone e store [M].** La prova su iPhone è l'ultima cosa da fare e serve per un'eventuale uscita sugli store. Per ora si sviluppa e si prova su Android.

**Poi, uno alla volta [P]:** pet, luna park, discoteca, montagna. L'ordine tra tutte le espansioni dopo la scuola si decide più avanti.

## 6. Come è fatto

### 6.1 Le schede

Il gioco è un motore che legge schede. Tipi di scheda:

| Scheda | Contiene |
|---|---|
| **Pezzo** | forma della base, strade e punti di aggancio, edifici, alberi, luoghi, sorpresa dello srotolamento, condizione di apertura |
| **Luogo** | oggetto anni 90, interno, ostacoli, punti toccabili, frasi, stato (aperto, chiuso, in arrivo), condizione di apertura, biglietto per la bacheca se è in arrivo |
| **Abitante** | aspetto, posizione, quando c'è (giorno, notte, sempre), frasi per relazione, stagione, giornata e storie finite, biglietti per la bacheca |
| **Storia** | abitante che la guida, oggetto del segno, capitoli con le loro condizioni, passi, testi, tre gradini di hint, giorno o notte, cambiamenti permanenti, premi |
| **Stagione** | tavolozza, tipo di chiome, particelle, vetrine |
| **Giornata** | data, decorazioni, piccola storia, premio, biglietto per la bacheca |
| **Sorpresa** | posto, quando c'è (giorno, notte, sempre), scenetta, figurina, eventuale oggetto, biglietto per la bacheca |
| **Pesca** | cose che si pescano, con forma e testo per l'album |
| **Oggetto** | forma, ingombro, come si guadagna |

Regole:

- La bacheca non ha una scheda sua: raccoglie i biglietti dalle altre schede.
- Il finale comune e le storie delle giornate sono schede Storia con un capitolo solo. Negozi, scuola e barca sono schede Luogo.
- Ogni elemento ha un identificativo stabile che non cambia mai dopo l'uscita: i salvataggi lo usano.
- Le forme 3D si costruiscono con il codice, da una raccolta di forme base come nel mockup. Una forma nuova (per esempio un faro) è codice; usarla in un pezzo è scheda.
- L'aspetto finale è base + stagione + giornata + cambiamenti permanenti + giorno o notte, in quest'ordine. Vince l'ultimo.
- Un controllo automatico blocca la pubblicazione se una scheda è sbagliata: identificativi mancanti o doppi, strade scollegate, luogo irraggiungibile, storia che non può finire, segno o hint mancante.

### 6.2 Aggiungere un pezzo dopo l'uscita

1. Mara descrive il pezzo: luogo, abitante, problema, finale.
2. Si scrive la scheda e, se servono, le forme nuove.
3. Il controllo automatico passa e Mara prova il pezzo in anteprima, da tutte le stagioni.
4. Si pubblica. Chi ha già finito tutto trova il rotolo pronto, o l'edificio aperto se la novità è un luogo della città, come la scuola.

L'anteprima gira sul PC di Mara e si apre anche dal telefono, sulla stessa rete Wi-Fi. Permette di scegliere data, stagione, giorno o notte e punto della storia. Non esiste nel gioco pubblicato.

### 6.3 Salvataggi

- Tutto resta sul dispositivo, senza account. **[P]**
- Salvataggio automatico dopo ogni passo di storia e ogni modifica alla casa.
- Per non perdere i progressi:
  1. gioco installabile sulla schermata Home, con un invito a farlo dopo il primo capitolo; chi non lo installa ha sul telefono un pulsante "Schermo intero" (**[M]**, 28 dicembre 2026). Su iPhone l'invito arriva insieme alla copia dei progressi; prima c'è solo l'icona (**[M]**, 28 dicembre 2026);
  2. richiesta al browser di conservare i dati;
  3. **copia dei progressi**, nelle impostazioni, che serve anche per passare a un altro dispositivo. Si fa in due modi: un codice da copiare e incollare, oppure un file con "Salva una copia" e "Apri una copia" (**[M]**, 28 dicembre 2026). Sul telefono si sceglie dove mettere il file, per esempio Google Drive o la memoria; sul PC si scarica. Nessun server nostro e nessun accesso con Google.
- **Rischio su iPhone:** Safari può cancellare i dati di un sito dopo 7 giorni d'uso del browser senza visite a quel sito. Inoltre il gioco installato non vede i progressi fatti in Safari: le due memorie sono separate. Si verifica nella prova su iPhone, che è l'ultima cosa da fare. Fino ad allora il rimedio è la copia dei progressi.
- Il salvataggio ha un numero di versione. Ogni versione nuova del gioco sa leggere tutte quelle vecchie. Un codice rovinato viene rifiutato con un messaggio chiaro, senza toccare i progressi presenti.
- Tutti i giochi del Lab condividono lo stesso dominio, quindi anche lo spazio dati del browser: le chiavi di Top Pop Ville hanno un prefisso proprio.

### 6.4 Pubblicazione

- Sito statico, senza server. Three.js e caratteri sono inclusi nel gioco: nessuna richiesta a siti esterni.
- Dopo la prima apertura si gioca anche senza rete. Un aggiornamento si scarica in sottofondo e vale dall'apertura successiva.
- Indirizzo: `https://lab.maramelchiori.it/top-pop/`. **[M]** Non cambia dopo l'uscita: cambiarlo romperebbe le installazioni sulla schermata Home e l'accesso ai salvataggi.
- Il Lab pubblica da solo i repository GitHub pubblici con argomento `lab`, all'indirizzo `/<nome del repository in minuscolo>/`, circa 2 minuti dopo ogni push su `main`. Esegue lui la build, descritta in `publish.json` (`build` e `output: dist`), e passa il percorso in `PUBLISH_BASE_PATH`: i file costruiti non vanno nel repository. Il repository resta `top-pop`.
- Tutto il lavoro si fa su `main` **[M]**: fino all'uscita l'indirizzo mostra il gioco in costruzione. La versione finale si pubblica con il sì di Mara.
- Fino all'uscita la pagina resta visibile ai motori di ricerca e in alto scorre una fascia: dice che il gioco è in sviluppo e porta a `www.maramelchiori.it`. **[M]** Con "riduci movimento" sta ferma. Dal 29 dicembre 2026 si vede solo nella pagina del browser: non nel gioco installato, non a schermo intero e non mentre è aperto un gioco ospite. **[M]**
- Prima di pubblicare: controllare il nome su Google Play e nei registri dei marchi (UIBM, EUIPO). **[M]**

### 6.5 Velocità

- Obiettivo **[P]:** almeno 30 fotogrammi al secondo stabili su un telefono di fascia media, 60 dove possibile. Prima apertura sotto i 5 MB scaricati.
- Telefono di prova: il Pocophone di Mara, Android di fascia media. **[M]** È un POCO M4 Pro 4G con Android 13 e Chrome 159.
- La velocità del mockup è stata **misurata sul Pocophone il 27 dicembre 2026**: il 95% dei fotogrammi sta entro 33,3 ms nel giro in monopattino ed entro 16,8 ms nelle altre tre prove. La soglia è 34 ms: si parte dall'aspetto del mockup, senza riduzioni.
- Il mockup non ha né bosco, né spiaggia, né notte. La prova si ripete sul gioco vero quando i due pezzi sono aperti insieme, di giorno e di notte.
- iPhone: si sviluppa per Android e il gioco esce sul web senza aspettare la prova su iPhone. **[M]** Fino a quella prova il gioco su iPhone si può aprire, ma non è garantito.
- Se è lento, in ordine: mare come disegno piatto, ombre più semplici o disegnate, meno pixel, meno alberi, contorni solo sugli oggetti vicini. Se non basta, si semplifica ancora l'aspetto e lo si mostra a Mara prima di andare avanti.

## 7. Quando la prima versione è riuscita

- Le tre storie e il finale comune si giocano dall'inizio alla fine sul Pocophone di Mara, senza blocchi, in qualunque ordine permesso.
- Nessuna storia si blocca se il giocatore lascia l'orologio sull'ora sbagliata.
- Un bambino di 7 anni che non ha mai visto il gioco finisce il primo capitolo di Nilo senza aiuto di un adulto.
- Le tre storie si trovano e si finiscono senza mai aprire la bacheca.
- Si aggiunge un pezzo di prova con le sole schede, senza toccare il motore, e un salvataggio precedente continua a funzionare.
- Le quattro stagioni e le quattro giornate si vedono in anteprima su tutti i pezzi, di giorno e di notte.
- Dopo il finale restano cose da fare: casa, album, pesca, sorprese del giorno.

Nessuna data di uscita fissata. Nessuna giornata speciale è una scadenza: chi arriva dopo la trova nell'album.

## 8. Lasciato a chi costruisce

- Struttura del codice, strumenti, formato esatto delle schede.
- Aspetto di dettaglio di videoteca, bosco, spiaggia e piazza con la bacheca, nello stile del mockup. Mara li vede in anteprima.
- Elenco dei 25 oggetti, delle 40 sorprese e delle 12 cose da pescare, scelta delle quattro giornate e trama delle loro storie: proposta di chi costruisce, approvazione di Mara.
- Ordine dei lavori, con un vincolo: prima la prova di velocità sul Pocophone, poi una storia completa con il suo srotolamento, poi il resto.

Qualità richiesta: controllo dei tipi, ESLint e build puliti; test automatici per storie, salvataggi, percorsi, date e controllo delle schede.

## 9. Domande aperte per Mara

Nessuna, al 28 dicembre 2026. Quel giorno Mara ha approvato i cinque dettagli scritti alla chiusura della F1, i testi del gioco (`docs/content/texts.md`, al commit `e68cf48`) e i nomi Duilio, Rocco, Pia e Fiorenza. I cinque dettagli:

1. **Pappagallino** (sezione 5.2): si posa su un ramo quando la lanterna illumina il bosco, non c'è più quando finisce la storia di Teo, e un tocco non mostra nessuna frase.
2. **Pulsante monopattino/a piedi** (sezione 5.3): in basso a sinistra.
3. **Balconata e armadio** (sezione 5.7): la balconata è una seconda zona piatta, raggiunta toccando la scala; un tocco sull'armadio apre la schermata del personaggio.
4. **Vista su PC** (sezione 5.9): all'inizio c'è la console e la scelta resta sul dispositivo.
5. **"Torna al Lab"** (sezione 5.9): in alto a sinistra, anche durante il caricamento e gli avvisi. Dal 29 dicembre 2026, per decisione di Mara, solo nel browser: nel gioco installato non c'è.

Il 27 dicembre 2026 Mara aveva già approvato le sette case degli amici (sezione 5.2) e i dettagli del joystick (sezione 5.3), insieme al sì per la F1. Dopo la prova sul telefono ha confermato il joystick a destra.
