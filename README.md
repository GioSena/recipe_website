# SoupLife — recipes, swipe & market list

A recipe box you host free on GitHub Pages. Swipe through 147 ready-made recipes (or your own), keep the ones you'd cook this week, and SoupLife turns them into one shopping list. Quantities are added up, sorted by aisle and labelled in English and Spanish. Optionally, it prices the list at your local Mercadona.

The whole app is one file, `index.html`. There's no build step and no server. Mercadona prices need one extra file, `mercadona-prices.gs`, that runs in your own Google account.

| File | What it's for | Where it goes |
|---|---|---|
| `index.html` | The whole app | Your GitHub repo (replace the old one) |
| `mercadona-prices.gs` | Optional. Fetches Mercadona's prices for your postcode | Pasted into Google Apps Script |
| `sample-recipes.csv` | A few recipes to try the CSV importer | Optional |
| `README.md` | This file | Your repo |

---

## What's new in this version

- **Swipe tab.** One recipe card at a time. Swipe **right** to cook it this week, **left** to skip it, **up** to save it to your library for later. You can also tap a card to read the whole recipe. The buttons underneath do the same: ↶ undo, ✕ skip, ★ save, ♥ cook. On a computer, use the arrow keys and `z` to undo.
- **147 built-in recipes.** About 60 Spanish classics (tortilla, lentejas, cocido, paella, salmorejo, albóndigas…) plus pasta, curries, traybakes, salads, breakfasts and desserts. Each one has its Spanish name, a method and ingredients written so the shopping list adds up properly.
- **Filters on the deck:** Mains, Breakfast, Sides & tapas, Sweet, ≤ 30 min, Veggie, Spanish, Batch cook, ≤ €2 a serving (needs prices) and Only my recipes.
- **Cooking for N.** New picks are scaled to the number of people you set at the top of the Swipe tab. Cakes and desserts keep their full size.
- **Less waste.** A card tells you which of its ingredients your week already uses ("Uses onion, garlic from your week").
- **Spanish names on the list.** Every line reads like *onion · cebolla*. You can also type ingredients in Spanish (`cebolla`, `aceite de oliva`, `lentejas`) and they're understood, including in the pantry.
- **Mercadona prices (optional).** Each list line shows the matched product, the pack and the price, and the list shows a total and your weekly budget. Tap a product to choose a different one; SoupLife remembers your choice.
- **Fixed:** the lock screen didn't always disappear after unlocking.

Your existing recipes, pantry and passcode carry over. Nothing to migrate.

---

## Part 1 · Publish it on GitHub Pages

1. In your repository (`recipe_website`), choose **Add file → Upload files**. Drag in `index.html` and `README.md` and choose **Commit changes**. Files with the same name replace the old ones.
2. If Pages isn't on yet: **Settings → Pages → Source: Deploy from a branch**, pick `main` and `/ (root)`, then **Save**.
3. After a minute or two the site is at **https://giosena.github.io/recipe_website/**.
4. Hard-refresh to make sure you get the new version: **Cmd + Shift + R** on a Mac. On a phone, close the tab and open the link again.

---

## Part 2 · Mercadona prices (optional, ~10 minutes, on a computer)

Mercadona has no official API. Their online shop (tienda.mercadona.es) loads its catalogue from a public address, by postcode. A web page can't read that directly, so a small script in your own Google account fetches it and passes it to SoupLife. The script stores nothing about you and costs nothing.

1. Go to **script.google.com** and choose **New project**. Name it *SoupLife Mercadona*.
2. Delete everything in the editor, paste in the whole of `mercadona-prices.gs`, and **Save**.
3. Pick **test** in the function menu at the top and click **▶ Run**. Google asks for permission:
   - **Review permissions** → choose your account.
   - *"Google hasn't verified this app"* → **Advanced** → **Go to SoupLife Mercadona (unsafe)**. That warning only means you wrote the script yourself and never submitted it to Google.
   - The permission is to **connect to an external service**, which is the script calling Mercadona. Click **Allow**.

   It uses a Valencia postcode just to check the connection. The log should end with a line like `4123 products from warehouse vlc1` (your number will differ).
4. **Deploy → New deployment →** click the gear **⚙ → Web app**.
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**

   Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.
5. In SoupLife: **Menu → Mercadona prices**. Paste the URL, type your postcode and, if you like, a weekly budget. Then click **Save and load prices**. The first load takes about a minute.

Refresh the prices once a week from the same screen. The market list tells you when they're more than a week old.

**If you change the script later,** use **Deploy → Manage deployments → ✏️ → Version: New version**. A brand-new deployment gets a different URL.

**Optional lock.** Anyone who has the URL could ask your script for prices. It only reads public data, so there's little risk. If you'd like a lock anyway, set `var KEY = "some-word";` at the top of the script, deploy a new version, and type the same word in the app's **Script key** field.

### How the prices are worked out

- Each ingredient is matched to a product automatically, using its Spanish name. The dictionary in `index.html` (`INGR`) lists what to search for and which products to rule out, so *tomate* doesn't pick *tomate frito*.
- On the market list, whole packs are rounded up. Need 600 g of salmon and it comes in 250 g trays? That's 3 trays. Loose produce sold by weight is priced by the kilo.
- A price in **grey** means SoupLife couldn't work out how many packs you need, so it assumed one.
- The **€ per serving** on cards counts only what the dish uses (a teaspoon of cumin, not the whole jar). The list total is what you'd actually pay.
- Things you have in the **Pantry** drop off the list and out of the total. Add your oil, salt and spices there once.
- Prices are those of Mercadona's online shop for your postcode, and they're an estimate. If the automatic match is wrong, tap the product on the list and choose another.

If Mercadona changes their site and prices stop loading, nothing else breaks: the list just appears without prices.

---

## How your data is stored — please read

This is a static site, so there's no server and no account system:

- **Your recipes live in your browser**, on that device. If you open the site on your phone, it starts empty, because the phone has its own storage. To move your library, use **Menu → Download backup file** on one device and **Restore from backup** on the other.
- **The passcode is a screen lock, not security.** It stops someone picking up your phone and opening your recipe box. It doesn't encrypt anything.
- Clearing your browser's site data erases your recipes. **Download a backup now and then.**
- Mercadona prices are kept on the device too, about 1 MB. Remove them any time from **Menu → Mercadona prices**.

---

## The CSV format

One row per recipe. The first row names the columns. Only `title` is required.

| Column | Meaning |
|---|---|
| `title` | Recipe name. Also accepts `name` or `recipe`. |
| `category` | Breakfast, Lunch, Dinner, Side, Dessert, Baking, Drink, Other |
| `servings` | How many people the amounts feed. Also accepts `serves`. |
| `minutes` | Total time. Also accepts `time`. |
| `tags` | Comma-separated, e.g. `weeknight, vegetarian` |
| `source` | A URL or a book title |
| `notes` | Method, steps, anything else |
| `ingredients` | All ingredients in one cell, separated by `\|` |

```csv
title,servings,ingredients
Pancakes,4,"200 g flour | 2 eggs | 300 ml milk | 1 tbsp sugar"
```

Write ingredients the way you would on paper: `200 g flour`, `½ tsp salt`, `2 onions, chopped`. Anything after a comma is treated as a prep note. Semicolon- and tab-separated files from European Excel work as they are.

---

## How the shopping list adds things up

- Amounts scale with the servings you set for each recipe on the market list.
- Matching ingredients combine: `2 tbsp olive oil` + `250 ml olive oil` becomes one line, and so do `2 tomatoes` + `1 kg tomatoes`.
- Counts round up, because you buy whole lemons and eggs.
- Plurals, prep notes and accents are ignored when matching, so `2 Tomatoes` and `1 tomato, diced` land on one line.
- Each line shows its Spanish name and which recipes it came from.

---

## The pantry

List what you have in the **Pantry** tab. Amounts are optional: `flour` on its own means you have enough. Recipes then show **Can cook now** or what they're short of. The market list can leave out what you already have, or only the shortfall. English and Spanish names match each other, so `aceite de oliva` in the pantry covers `olive oil` in a recipe. **Add common staples** fills in the basics of a Spanish kitchen.

---

## Keyboard shortcuts

- Swipe tab: `→` cook this week, `←` skip, `↑` save for later, `z` undo, `Enter` open the recipe
- `/` search the library · `n` new recipe · `Esc` close the open panel

---

## Making it yours

- **Colours:** the CSS custom properties at the top of `index.html` (`--ink`, `--shell`, `--saffron`, `--plum`).
- **Recipes:** the `COLLECTION_RAW` list near the end of the script, one line per recipe: `[id, title, Spanish title, emoji, category, serves, minutes, tags, ingredients separated by |, method]`.
- **Ingredients and Mercadona searches:** the `INGR` dictionary just below it. Each entry gives the Spanish name, the aisle, the words to search for at Mercadona and the words that rule a product out. `INGR_ALIAS` holds other names for the same things.
