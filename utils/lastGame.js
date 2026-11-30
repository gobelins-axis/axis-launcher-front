// Last game launched from the menu, so coming back from it (exit, or sleep
// from inside the game) reopens the menu on its card instead of the first
// one. The launcher reloads the menu page, so it has to survive a page load:
// localStorage, read once and forgotten.

const KEY = 'axis:last-game';

export function saveLastGame(id) {
    try {
        localStorage.setItem(KEY, id);
    } catch (error) {
        // Storage unavailable: the menu starts on the first card.
    }
}

/** The id saved before the last game started, or null. Forgets it. */
export function takeLastGame() {
    try {
        const id = localStorage.getItem(KEY);
        localStorage.removeItem(KEY);
        return id;
    } catch (error) {
        return null;
    }
}
