# One standard for the screens that take information in — design

Date: 2026-12-22
Branch: `feat/entry-form-standard` (first delivery)

## Why

The screens that take information in grew one by one, and two things get in the way of using them:

- **They leave information out.** Stock entries only show the packaging once a product is chosen, and
  swap fields once a packaging is. A new outflow hides what is available and its totals. A new
  production shows nothing until a mode is chosen. The operator cannot tell what will be asked.
- **They move abruptly.** Blocks appear and push the rest, and dialogs jump over the list.

There is also no rule for where a form opens: a dialog, a side panel or a page.

## Decisions (from the user)

### Fields

- A field that depends on another is **always on screen**, disabled, with the reason inside it
  ("Escolha o produto primeiro").
- A field that changes with a choice **keeps its place**: only its label and unit change. A field that
  does not apply is disabled and says why. A summary is there from the start, with "—" for its values.
- A **required field carries a discreet `*`**; an optional one carries nothing. "(opcional)" goes away.
- The submit button is **always clickable** (only locked while saving). Nothing is flagged before the
  first submit; then each missing field shows its own message, which goes away once it is fixed.
- One column, in titled blocks; only fields read together sit side by side. One column on a phone.

### Choosing a product

- Barcode, product and packaging are **one field**, typed into or read into by a scanner, after the
  `ProductSearch` of ghs-erp-web. Each option is a product in one way it is received: a packaging, or loose.
- Digits find by the start of the barcode; words find by description, brand or content, whatever the
  case and the accents. Each option is one line: barcode, product, brand, weight and unit, a
  column each. Manufactured products are left out: a production puts them in stock. A phone leaves the barcode column out.
- Enter and Tab take the highlighted option and go on to the quantity. Leaving after typing takes it too.
- What matches nothing says so; Enter then selects the text, so that the next reading replaces it.

### Where a form opens

- **Records made in a row open on a page**: form on the left, history on the right (below it on a
  phone). Stock entries, new outflow and new product.
- **Registrations open in a side panel** as wide as the recipe's, the whole screen on a phone, with
  Cancel and Save fixed at its foot. Editing a product, and registering one from a recipe, too.
- **Long processes keep their page**: pre-weighing and production.
- The **centered dialog is only for confirmations**.
- Leaving a panel with changes asks "Descartar as alterações?".

### History

- Holds **what was recorded since the screen opened**, newest first. It is gone on leaving or reloading.
- It is a **table, the same as the system's others** (`ArrangeableTable`, whose columns each user arranges): a row for each record, a column for each information, scrolling sideways in its own box
  when they do not fit. Its columns are there from the start. A new row is highlighted for a moment.
- In every table of the system, the button that restores the columns and the screen's actions sit above the
  column headers, inside the table's box, and the count of its rows at its foot.
- The form has a title, level with the one of the history, and a **bordered box** of its own and one width; the history takes the rest, and the whole
  height even while empty: its rows scroll inside it.
- After an entry **only the supplier stays**; outflow and product clear everything.

### Correcting and deleting (delivery 4)

- An **entry** can be corrected or deleted only while its lot is untouched; otherwise "Lote já utilizado".
- Deleting is a **reversal**: the original movement stays, with an opposite one and who made it.
  Correcting is a reversal and a new record in one action.
- An **outflow** gives its quantity back to the lots it came from, and stops counting in the summary.
- A **product** is deleted only if it never had a movement, recipe, pre-weighing or production;
  otherwise it is offered to be deactivated.
- No new permission: whoever may record corrects what they recorded themselves; a product follows the
  permission to edit the catalog.
- Only from the session's history for now. Reversing from the movement list is a later step.

### Motion

Only what explains a change moves, for up to 200 ms: the panel sliding, an item entering the history, an
error appearing. Nothing moves for whoever asked the system for reduced motion.

## Building blocks

- `FormField`: label, required mark, message and the accessibility attributes of its control.
- `FormSection`: a titled block of fields.
- `RecordingLayout`: the form in its box, beside the history.
- `SessionHistory`: the table of what was recorded.
- `SearchCombobox`: the choice field that is typed into.

## Deliveries

1. The building blocks and stock entries, with a history to check only. **The user approves the look
   here before it spreads.**
2. New outflow and new product as pages.
3. Registrations in the side panel.
4. Correcting and deleting.
5. New production and new pre-weighing.
