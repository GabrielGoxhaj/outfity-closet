<div align="center">

<img src="public/favicon.svg" width="72" alt="">

# outfity

**Il tuo guardaroba personale: tutto quello che ami indossare, in un unico posto.**

[English](README.md) · **Italiano**

[Apri l'app](https://outfity-closet.lovable.app)

<img src="docs/images/it/locker.webp" width="820" alt="La pagina iniziale di outfity, con il numero di capi e look salvati e l'armadio dell'utente">

</div>

## Cosa fa

outfity è un'app web per tenere in ordine i tuoi vestiti. Fotografi quello che hai, lo salvi nel tuo **armadio** e abbini i capi in **outfit** da ritrovare quando non sai cosa metterti. Ogni account vede solo il proprio guardaroba.

<table>
  <tr>
    <th>Il tuo armadio</th>
    <th>Aggiungi un capo</th>
    <th>I tuoi outfit</th>
    <th>Il tuo profilo</th>
  </tr>
  <tr>
    <td><img src="docs/images/it/phone-locker.webp" width="200" alt="Una griglia di capi con categoria e taglia"></td>
    <td><img src="docs/images/it/phone-add-item.webp" width="200" alt="Il modulo per aggiungere un capo, con i pulsanti per scattare una foto o scegliere un file"></td>
    <td><img src="docs/images/it/phone-outfits.webp" width="200" alt="Una griglia di outfit salvati con il numero di capi di ognuno"></td>
    <td><img src="docs/images/it/phone-settings.webp" width="200" alt="La pagina del profilo con nome utente, genere, lingua ed email"></td>
  </tr>
</table>

- **Salva i tuoi capi.** Bastano una foto e un nome. Puoi aggiungere descrizione, categoria, taglia, prezzo, data di acquisto e link.
- **Scatta la foto al momento** con la fotocamera, oppure scegli un'immagine che hai già.
- **Importa da un negozio.** Incolla il link di un prodotto e outfity prova a compilare nome, descrizione e prezzo. Funziona con Zara, H&M, Uniqlo, Mango, Nike, Adidas, ARKET, COS, ASOS e Massimo Dutti.
- **Crea outfit** scegliendo i capi dal tuo armadio e aggiungendo una foto e un nome.
- **Trova subito quello che cerchi** con la ricerca, l'ordinamento e, nell'armadio, le categorie.
- **Rendilo tuo.** Il tema pastello (blu, rosa o verde) segue il genere indicato nel profilo.
- **Italiano e inglese.** Scegli la lingua quando ti registri o nel profilo.

## Come iniziare

1. Apri [outfity](https://outfity-closet.lovable.app) e crea un account.
2. Conferma il tuo indirizzo email con il link che ricevi, poi accedi.
3. Scegli un nome utente e un genere.
4. Premi **+** per aggiungere il tuo primo capo.

## App Android

La cartella [`android`](android) contiene una piccola app che apre il sito e lo collega alla fotocamera, ai file e al tasto Indietro del telefono. Le modifiche al sito si vedono nell'app senza doverla ricompilare.

Apri la cartella in Android Studio e premi Run, oppure crea un APK installabile da dentro la cartella:

```sh
./gradlew assembleDebug
```

L'APK si trova in `android/app/build/outputs/apk/debug/app-debug.apk`. Per pubblicare su Google Play serve anche una versione di rilascio firmata con la tua chiave.

## Per chi sviluppa

Realizzata con [TanStack Start](https://tanstack.com/start), React, TypeScript, Tailwind CSS e Supabase, usando [Lovable](https://lovable.dev/projects/20698e25-9f05-4422-ab36-56f09283588f).

Serve [Node.js](https://nodejs.org) 22 o successivo:

```sh
git clone https://github.com/GabrielGoxhaj/outfity-closet.git
cd outfity-closet
npm install
npm run dev
```

| Comando         | Cosa fa             |
| --------------- | ------------------- |
| `npm run dev`   | Avvia l'app locale  |
| `npm test`      | Esegue i test       |
| `npm run build` | Compila l'app       |
| `npm run lint`  | Controlla il codice |

- L'app locale usa lo stesso database di quella online, quindi ciò che salvi è reale.
- Tutti i testi sono in [`src/lib/messages.ts`](src/lib/messages.ts), in entrambe le lingue.
- Ciò che arriva su `main` si sincronizza con Lovable, che gestisce anche il database. Leggi [`AGENTS.md`](AGENTS.md) prima di modificarli.
