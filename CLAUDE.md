# That's a lot

A project board that lives entirely in the browser: projects sit side by side, each with todos and notes. React + Vite, built to static files for Cloudflare Pages. Data stays in `localStorage`; there is no backend, account or network call, and new features keep it that way.

## Vocabulary

Use these words in code and UI copy.

- **Board**: the main view, one **column** per project, scrolling sideways.
- **Screen**: one project zoomed in on its own, todos left and notes right, no wider than its text needs.
- **Zoom in / zoom out**: moving between the two. The URL hash (`#/p/<id>`) is the source of truth, so call `navigate()` or link to the hash and let `useOpenProject` do the rest.
- **Minimap**: the strip of tiles in the bottom **dock**, with a **frame** over the projects on screen. It is the board's only visible scrollbar.
- **Todo** status is `doing`, `todo` or `done`, shown as "Doing", "To do" and "Show 3 done".
- **Handle**: the dots beside a project's name on the board. Dragging them, or pressing the left and right arrow keys on them, moves the project.
- **Look**: the text size and column width chosen in the dock's "Aa" menu. It belongs to the browser, so it is saved apart from the projects and never exported.
- **Backup**: the dock's menu to **export** every project to a file and **import** them from one.
- **Progress**: the small pie beside a project's name, filled by its share of done todos. Clicking it opens the **palette**, the eight colours in `src/colours.ts`.

## Data

- `src/store.ts` is the only module that touches `localStorage`. Components read with `useStore()` and change data through `store` methods.
- People's saved projects exist nowhere else. When the shape of `Project` or `Todo` changes, make `parse` upgrade older data, raise `version` when the old shape can't be told apart, and add a test that loads the old shape.
- Deleting a project asks for confirmation in a dialog; deleting a todo happens immediately. Both offer Undo in a toast.
- An exported file has the same shape as the saved data, so `parse` upgrades both. Import adds projects or, when asked, replaces the ones with the same id; it leaves every other project alone. `readExport` rejects a file with anything unexpected in it, so extend its checks along with the shape.
- Every open tab shares the same data through the `storage` event, so read current values from the store when writing.

## Styling

The look is calm: near-white cards on a cool grey page, soft shadows, one typeface (Figtree) and little colour.

- Each project has a `hue`. New projects get one nobody else has; people can then choose another, also one already in use. Colours inside a project come from the variables derived from `--hue`. Colour marks what matters: the progress pie, the headings and the tinted "Doing" block. The card itself carries only a trace of it.
- Text inside a project is sized in `--u`, one pixel scaled to the chosen text size: `calc(14 * var(--u))`. The dock, menus and dialogs keep fixed sizes. Column width is always `var(--column)`.
- `--blue` is for the app's own controls: "New project", the minimap frame and sliders. `--red` is only for the button that confirms deleting or replacing something.
- All CSS is in `src/styles.css`, and every colour is a `light-dark()` pair.
- The zoom animation is a view transition. The column and the screen share `view-transition-name`s through the `.morph` class, and only one element on the page may carry each name. The todo list has the same width in both, so its text does not rewrap on the way.
- The minimap frame and dragging a project assume all columns have equal width.
- The font is self-hosted and covers Polish characters; keep that when changing it.

## Checking a change

Run `npm test` and `npm run build` (the build also type-checks). Neither one sees layout, scrolling or the zoom, so for UI changes also try it in a browser with one project, with about 40 projects, and with a todo list taller than the window.
