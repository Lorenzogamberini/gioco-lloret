# Sei un Drago

Gioco dell'oca alcolico per adulti, da 2 a 20 giocatori, con un solo telefono che passa di mano.
Bevete responsabilmente: ogni sfida si può saltare con acqua, e chi guida non beve.

**Link:** https://lorenzogamberini.github.io/gioco-lloret/

## Installarlo sul telefono

- **iPhone:** apri il link con Safari, tocca Condividi, poi "Aggiungi alla schermata Home".
- **Android:** apri il link con Chrome, tocca il menu ⋮, poi "Aggiungi a schermata Home" o "Installa app".

Su iPhone l'icona già installata non cambia da sola: per vedere quella nuova va tolta e rimessa, ma così si cancellano
gruppi e partita salvati nell'app.

Apri il gioco dall'icona una volta con internet e aspetta la scritta "Pronto: funziona anche senza internet".
Da lì in poi funziona anche in modalità aereo.
Su iPhone installa l'app **prima** di inserire i giocatori: Safari e l'app installata possono avere memorie separate.

## Come si gioca

1. "Nuova partita": scrivi i nomi, scegli le pedine e, se volete, compila i profili. Chi non ha un dato compare sulla carta come "da verificare".
2. Scegli il dado del telefono o quello vero, e se usarne uno o due.
3. Passa il telefono a chi deve tirare. La carta dice chi beve; "Fatto" passa il turno, "Salta / acqua" annulla la bevuta.
4. "Annulla tiro" torna indietro. Se chiudi il gioco, "Riprendi partita" riparte da dove eravate.

Nel pannello "Turni" trovi l'ordine, gli effetti attivi, "Salta sempre le animazioni" e la grafica.
Sulle pedine restano i segni degli effetti: gabbia per la prigione, piccola cozza per chi è cozza, anello azzurro per chi non beve.

"Recap bevute", lì e a fine partita, dice quanto ha bevuto ognuno, quanto ha fatto bere e a chi. "Bevi" senza numero
vale 1 sorso; waterfall, cocktail, vodka e bicchiere finale si contano a parte. Le sfide saltate non contano.

Toccando una casella la si guarda da vicino, con i nomi di chi c'è sopra.

### Suoni

L'altoparlante accanto ad "Annulla tiro" toglie e rimette i suoni, e la scelta resta salvata.
I suoni si mescolano alla musica del telefono. Su iPhone, se non senti nulla, controlla che non sia in modalità silenziosa.

### Grafica

Auto parte dalla potenza dichiarata dal telefono e passa da sola a Leggera se le animazioni vanno a scatti.
Leggera e Completa si possono anche scegliere a mano. Senza 3D il gioco usa il tabellone 2D.

## Privacy

Nomi, profili e partite restano solo nel browser del telefono: non c'è nessun server.
"Cancella i dati", nella pagina iniziale, elimina tutto.

## Provarlo sul Mac

Doppio clic su `avvia.command`. Con il telefono sulla stessa rete Wi-Fi puoi aprire l'indirizzo "Network" che compare.
In questo modo la modalità offline sul telefono non funziona: serve il link pubblicato.

## Pubblicare un aggiornamento

Ogni invio al ramo `main` esegue i test delle regole e pubblica il sito da solo, in un paio di minuti:

```bash
git add -A && git commit -m "Aggiornamento" && git push
```

Sul telefono, apri il gioco con internet, chiudilo e riaprilo: la versione nuova si installa da sola e la partita resta.

## Per chi mette mano al codice

Node e GitHub CLI stanno in `.strumenti/`, non nel sistema. Prima dei comandi, dalla cartella del progetto:

```bash
export PATH="$PWD/.strumenti/gh/bin:$PWD/.strumenti/node/bin:$PATH"
```

- `npm test`: regole, dati e geometria della scena.
- `npm run build && npm run e2e`: prove in Chrome e WebKit a misura di telefono, con partite intere in 2 e in 20.
- `SITO=https://lorenzogamberini.github.io/gioco-lloret/ npm run e2e`: le stesse prove sul sito pubblicato.
- `src/motore/`: tutte le regole, senza grafica. `src/dati/caselle.ts`: titoli, testi ed effetti delle 53 caselle.
- `src/ui/`: le schermate. `src/ui/usaPartita.ts` riproduce gli eventi del motore con animazioni e suoni.
- `src/scena/`: spiaggia, spirale, pedine, dado, moneta e feste in Three.js. Non decide nulla.
- `src/audio/`: suoni generati nel codice, senza file audio.
- Immagini: `python3 scripts/estrai_immagini.py Gioco_LLoret.pdf grezze`, poi `python3 scripts/converti_immagini.py grezze`.
- Icone e logo: `python3 scripts/icone.py`, a partire da `scripts/logo.webp`.
- PDF, strumenti e screenshot non vengono mai caricati (vedi `.gitignore`).
