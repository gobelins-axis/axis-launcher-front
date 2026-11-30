// Config
import placeholderGame from '@/config/placeholder-game';

const min = 9;

const mutations = {
    SET_GAMES(state, games) {
        // Games
        state.games = games;

        // Game List
        state.gameList = games;

        // Sort per created
        state.gameList = state.gameList.sort((a, b) => {
            return new Date(b.fields.createdAt) - new Date(a.fields.createdAt);
        });

        // Put coming soon games at the end
        state.gameList = state.gameList.sort((a) => {
            return a.fields.isComingSoon ? 1 : -1;
        });

        state.gameList.push(placeholderGame);

        while (state.gameList.length < min) {
            // state.gameList.push(placeholderGame);
            state.gameList = [...state.gameList, ...games];
        }
    },

    // First card of that game in the list (the list repeats short game
    // lists), or the first card if it's gone or none was saved.
    SET_START_GAME(state, id) {
        const index = id ? state.gameList.findIndex((game) => game.id === id && !game.isPlaceholder) : -1;
        state.startIndex = Math.max(0, index);
    },
};

export default mutations;
