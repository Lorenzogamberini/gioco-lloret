# Gioco Lloret

Gioco dell'oca alcolico per adulti, da 2 a 20 giocatori, con un solo telefono che passa di mano.
Bevete responsabilmente: ogni sfida si può saltare con acqua, e chi guida non beve.

**Stato:** Fase 2 di 4 (gioco completo in 2D). Tabellone 3D e suoni arrivano con le prossime fasi.

**Link:** https://lorenzogamberini.github.io/gioco-lloret/

## Installarlo sul telefono

- **iPhone:** apri il link con Safari, tocca Condividi, poi "Aggiungi alla schermata Home".
- **Android:** apri il link con Chrome, tocca il menu ⋮, poi "Aggiungi a schermata Home" o "Installa app".

Apri il gioco dall'icona una volta con internet e aspetta la scritta "Pronto: funziona anche senza internet".
Su iPhone installa l'app **prima** di inserire i giocatori: Safari e l'app installata possono avere memorie separate.

## Provarlo sul Mac

Doppio clic su `avvia.command`. Con il telefono sulla stessa rete Wi-Fi puoi aprire l'indirizzo "Network" che compare.
In questo modo la modalità offline sul telefono non funziona: serve il link pubblicato.

## Pubblicare un aggiornamento

Ogni invio al ramo `main` esegue i test e pubblica il sito da solo:

```bash
git add -A && git commit -m "Aggiornamento" && git push
```

## Per chi mette mano al codice

- `npm test`: test delle regole e dei dati. `npm run build && npm run e2e`: prove nei browser a misura di telefono.
- `src/motore/`: tutte le regole, senza grafica. `src/ui/`: le schermate.
- `src/dati/caselle.ts`: titoli, testi ed effetti delle 53 caselle.
- Immagini: `python3 scripts/estrai_immagini.py Gioco_LLoret.pdf grezze`, poi `python3 scripts/converti_immagini.py grezze`.
- PDF, strumenti e screenshot non vengono mai caricati (vedi `.gitignore`).
