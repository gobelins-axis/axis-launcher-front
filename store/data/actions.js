// Utils
import { takeLastGame } from '@/utils/lastGame';

const actions = {
    setGames({ commit }, games) {
        commit('SET_GAMES', games);
        commit('SET_START_GAME', takeLastGame());
    },
};

export default actions;
