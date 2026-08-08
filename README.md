# Mise — recipe box & market list

A single-page recipe library you can host free on GitHub Pages. Add recipes by hand or import a CSV, tick the ones you're cooking this week, and Mise combines them into one shopping list with the quantities added up and sorted by aisle.

Everything is one file: `index.html`. No build step, no server, no dependencies.

---

## Publish it on GitHub Pages

1. Create a new repository on GitHub (public or private — Pages works with both on paid plans; public repos get Pages free).
2. Upload `index.html` to the root of the repo. `sample-recipes.csv` is optional.
3. Go to **Settings → Pages**.
4. Under **Source**, choose **Deploy from a branch**, pick `main` and the `/ (root)` folder, then **Save**.
5. Wait about a minute. Your site appears at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

You can also just double-click `index.html` to run it from your computer — it works the same way offline (the web fonts won't load, but the layout is unaffected).

---

## How your data is stored — please read

This is a static site, so there is no server and no account system. That has two consequences worth understanding:

- **Your recipes live in your browser**, in that browser's local storage, on that device. They are never uploaded anywhere. If you open the site on your phone, it starts empty — the phone has its own storage.
- **The passcode is a screen lock, not security.** It stops someone picking up your laptop and reading your recipe box. It does not encrypt anything, and anyone who knows their way around browser developer tools could read the stored data. Don't put anything sensitive in the notes field.

Because the data is browser-local, clearing site data or your browser cache will erase it. **Use Menu → Download backup file** now and then. To move your library to another device, download the backup on one and restore it on the other.

---

## The CSV format

One row per recipe. The first row names the columns. Only `title` is required — everything else is optional.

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

Example row:

```csv
title,servings,ingredients
Pancakes,4,"200 g flour | 2 eggs | 300 ml milk | 1 tbsp sugar"
```

Notes on ingredients:

- Write them the way you'd write them on paper: `200 g flour`, `1 1/2 cups rice`, `2 eggs`, `½ tsp salt`, `2 x 400 g tin tomatoes`. Mise splits each one into amount, unit and name.
- Separators accepted inside the cell: `|`, a line break, or `;` (as long as `;` isn't the column separator).
- Semicolon- and tab-separated files are detected automatically, so exports from European Excel work as-is.
- To keep rows short, you can repeat the same title on several rows and the ingredients get merged into one recipe.

Download a ready-made template from **Menu → Import from CSV → Download the template**, or use the included `sample-recipes.csv`.

---

## How the shopping list adds things up

- Amounts are scaled by the servings you set for each recipe on the market list screen.
- Matching ingredients are combined: `200 g flour` + `300 g flour` becomes `500 g flour`. Grams roll up to kilograms, millilitres to litres, teaspoons to tablespoons and cups.
- Different measurement systems are kept apart on purpose — `500 g` and `1 lb` of the same thing stay as two lines rather than being silently converted.
- Plurals and prep notes are ignored when matching, so `2 Tomatoes` and `1 tomato, diced` land on one line.
- Items with no amount at all (`salt to taste`) show a dash.
- Each line names the recipes it came from, so you can tell why something is on the list.
- Aisles are guessed from the ingredient name. The guess is decent but not perfect; anything unrecognised falls under **Other**.

---

## The pantry

Open the **Pantry** tab and list what you actually have in. Amounts are optional — typing just `flour` means "I have enough of this"; typing `500 g flour` lets Mise do the arithmetic.

Once there's anything in the pantry:

- Every recipe card in the library shows either **Can cook now** or how many ingredients it's short, with the missing ones named underneath.
- Filter chips appear above the library: **Can cook now**, **One ingredient short**, **Two or fewer short**. There's also a **Fewest missing** sort.
- Opening a recipe ticks off each ingredient you have, flags the ones you're low on, and leaves the missing ones plain.
- The market list gains a switch: **Leave out what's already in my pantry**. Anything you have is dropped, and anything you have *some* of is reduced to the shortfall — need 500 g flour, have 200 g, the list says 300 g and marks it "top-up".

Matching is by name, so `flour` in the pantry covers `plain flour` in a recipe, and plurals don't matter. Genuinely different products are kept apart on purpose: `milk` will not cover `coconut milk`, and `potatoes` will not cover `sweet potato`. That list of exceptions is the `DISTINCT` array in the script if you want to add your own.

**Add common staples** drops in the fifteen things most kitchens always have (salt, oil, flour, eggs…). From any recipe you can also hit **I have all of this** to move its whole ingredient list into the pantry.

The pantry is stored and backed up alongside your recipes, and clearing the library leaves it alone.

---

## Keyboard shortcuts

- `/` — jump to search
- `n` — new recipe
- `Esc` — close the open panel

---

## Making it yours

Everything visual is set in one block of CSS custom properties at the top of `index.html`:

```css
--ink:#17251E;      /* dark green, used for text and the header */
--shell:#E7EAE1;    /* page background */
--saffron:#E0A02C;  /* accent — selection, ticks, highlights */
--plum:#5E3B57;     /* tags */
```

The app name appears in three places: the `<title>` tag, the `.mark` div in the header, and the lock screen heading. The aisle keyword lists (`AISLES`) and unit table (`UNITS`) are plain JavaScript objects near the top of the script — add your own terms freely.
