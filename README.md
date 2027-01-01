<div align="center">

<img src="public/favicon.svg" width="72" alt="">

# outfity

**Your personal wardrobe: everything you love to wear, all in one place.**

**English** · [Italiano](README.it.md)

[Open the app](https://outfity-closet.lovable.app)

<img src="docs/images/en/locker.webp" width="820" alt="The outfity home page, with the number of pieces and looks saved and the user's locker">

</div>

## What it does

outfity is a web app for keeping track of your clothes. You photograph what you own, save it in your **locker**, and combine the pieces into **outfits** to find again when you wonder what to wear. Each account sees only its own wardrobe.

<table>
  <tr>
    <th>Your locker</th>
    <th>Add an item</th>
    <th>Your outfits</th>
    <th>Your profile</th>
  </tr>
  <tr>
    <td><img src="docs/images/en/phone-locker.webp" width="200" alt="A grid of clothing items with their category and size"></td>
    <td><img src="docs/images/en/phone-add-item.webp" width="200" alt="The form for adding an item, with buttons to take a photo or choose a file"></td>
    <td><img src="docs/images/en/phone-outfits.webp" width="200" alt="A grid of saved outfits with the number of pieces in each"></td>
    <td><img src="docs/images/en/phone-settings.webp" width="200" alt="The profile page with username, gender, language and email"></td>
  </tr>
</table>

- **Save your clothes.** A photo and a name are enough. You can add a description, category, size, price, purchase date and link.
- **Take the photo on the spot** with the camera, or choose an image you already have.
- **Import from a shop.** Paste a product link and outfity tries to fill in the name, description and price. It supports Zara, H&M, Uniqlo, Mango, Nike, Adidas, ARKET, COS, ASOS and Massimo Dutti.
- **Create outfits** by choosing pieces from your locker and adding a photo and a name.
- **Find things quickly** with search, sorting and, in the locker, categories.
- **Make it yours.** The pastel theme (blue, pink or green) follows the gender in your profile.
- **English and Italian.** Choose the language on sign-up or in your profile.

## How to start

1. Open [outfity](https://outfity-closet.lovable.app) and create an account.
2. Confirm your email address with the link you receive, then sign in.
3. Choose a username and a gender.
4. Press **+** to add your first item.

## Android app

The [`android`](android) folder contains a small app that opens the website and connects it to the phone's camera, file picker and back button. Changes to the website show up in it without a new build.

Open the folder in Android Studio and press Run, or build an installable APK from inside it:

```sh
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. To publish on Google Play, you also need a release build signed with your own key.

## For developers

Built with [TanStack Start](https://tanstack.com/start), React, TypeScript, Tailwind CSS and Supabase, using [Lovable](https://lovable.dev/projects/20698e25-9f05-4422-ab36-56f09283588f).

You need [Node.js](https://nodejs.org) 22 or later:

```sh
git clone https://github.com/GabrielGoxhaj/outfity-closet.git
cd outfity-closet
npm install
npm run dev
```

| Command         | What it does         |
| --------------- | -------------------- |
| `npm run dev`   | Starts the local app |
| `npm test`      | Runs the tests       |
| `npm run build` | Builds the app       |
| `npm run lint`  | Checks the code      |

- The local app uses the same database as the live one, so what you save there is real.
- All texts are in [`src/lib/messages.ts`](src/lib/messages.ts), in both languages.
- Pushes to `main` sync with Lovable, which also manages the database. Read [`AGENTS.md`](AGENTS.md) before changing either.
