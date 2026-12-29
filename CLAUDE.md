# That's a lot

A project board that lives entirely in the browser: projects sit side by side, each with todos and notes. React + Vite, built to static files for Cloudflare Pages. Data stays in `localStorage`; there is no backend, account or network call, and new features keep it that way.

## Vocabulary

Use these words in code and UI copy.

- **Board**: the main view, one **column** per project, scrolling sideways.
- **Doing**: a page with only the doing todos of every project, as short cards (`#/doing`).
- **Focus**: a page with one todo at a time (`#/focus`). A doing todo gets there with its **eye**. The others in focus wait as blank cards underneath, the **deck**; "Later" puts the top one at the bottom. Focus hides everything that could distract, so new controls go elsewhere.
- **Completed**: a page with the todos finished today and, below them, in the 30 days before (`#/completed`). It is only for looking back: a todo is unticked in its project.
- **Screen**: one project zoomed in on its own, todos left and notes right, no wider than its text needs.
- **Zoom in / zoom out**: moving between a page and the screen (`#/p/<id>`). Zooming out leads back to the page it was opened from. The URL hash is the source of truth for all of these, so call `navigate()` or link to the hash and let `useRoute` do the rest.
- **Dock**: the bar at the bottom, with the switch between All, Doing and Focus, the double tick that opens Completed, the **menu** ("⋯"), on the board the minimap, and "New project". Keep it this short: what is seldom needed goes in the menu.
- **Minimap**: the board in small in the middle of the dock, one plain **tile** per project, with a blue **frame** around the ones on screen. Dragging it moves the board; tiles are not buttons. It is there only while the board is wider than the window, and not on phones.
- **Todo** status is `doing`, `todo` or `done`, shown as "Doing", "To do" and "Show 3 done".
- **Handle**: the dots beside a project's name on the board. Dragging them, or pressing the left and right arrow keys on them, moves the project.
- **Grip**: the same dots beside a todo. It moves the todo within its list and between "Doing" and "To do" (up and down arrow keys).
- **Pan**: dragging the board sideways with the mouse, from anywhere but a handle, a grip or text that is being edited. A press that does not move is still a click. The board shows no scrollbar; the minimap, a wheel or a swipe moves it too.
- **Look**: the text size and column width chosen in the menu. It belongs to the browser, so it is saved apart from the projects and never exported.
- **Backup**: the part of the menu to **export** every project to a file and **import** them from one.
- **Progress**: the small pie beside a project's name, filled by its share of done todos. Clicking it opens the **palette**, the eight colours in `src/colours.ts`.

## Data

- `src/store.ts` is the only module that touches `localStorage`. Components read with `useStore()` and change data through `store` methods.
- People's saved projects exist nowhere else. When the shape of `Project` or `Todo` changes, make `parse` upgrade older data, raise `version` when the old shape can't be told apart, and add a test that loads the old shape.
- Deleting a project asks for confirmation in a dialog; deleting a todo happens immediately. Both offer Undo in a toast. So does ticking a todo in Doing or Focus, where it leaves the page.
- Every done todo has a `doneAt`. The store sets and clears it whenever a todo enters or leaves Done, so change `status` only through the store.
- An exported file has the same shape as the saved data, so `parse` upgrades both. Import adds projects or, when asked, replaces the ones with the same id; it leaves every other project alone. `readExport` rejects a file with anything unexpected in it, so extend its checks along with the shape.
- Every open tab shares the same data through the `storage` event, so read current values from the store when writing.

## Styling

The look is calm: near-white cards on a cool grey page, soft shadows, one typeface (Figtree) and little colour.

- Each project has a `hue`. New projects get one nobody else has; people can then choose another, also one already in use. Colours inside a project come from the variables derived from `--hue`. Colour marks what matters: the progress pie, the headings and the tinted "Doing" block. The card itself carries only a trace of it.
- Text inside a project is sized in `--u`, one pixel scaled to the chosen text size: `calc(14 * var(--u))`. The dock, menus and dialogs keep fixed sizes. Column width is always `var(--column)`.
- `--blue` is a small accent on the app's own controls: the plus in "New project", the minimap's frame and sliders. `--red` is only for the button that confirms deleting or replacing something.
- All CSS is in `src/styles.css`, and every colour is a `light-dark()` pair.
- The zoom animation is a view transition. The column and the screen share `view-transition-name`s through the `.morph` class, and only one element on the page may carry each name. Todos have the same width in both, so their text does not rewrap on the way.
- Dragging a project and the minimap assume all columns have equal width.
- The font is self-hosted and covers Polish characters; keep that when changing it.

## Checking a change

Every push to `main` goes live: `.github/workflows/deploy.yml` runs the tests and the build, then publishes to Cloudflare Pages. So finish the checks below before pushing.

Run `npm test` and `npm run build` (the build also type-checks). Neither one sees layout, scrolling or the zoom, so for UI changes also try it in a browser with one project, with about 40 projects, and with a todo list taller than the window.
