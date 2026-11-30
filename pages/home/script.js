// Vendor
import { mapGetters } from 'vuex';
import { gsap } from 'gsap';

// Components
import GameSplashScreen from '@/components/GameSplashScreen';
import GameList from '@/components/GameList';
import Inputs from '@/components/Inputs';
import AlternativeControllerNotification from '@/components/AlternativeControllerNotification';

// Config
import axisTools from '@/config/axis-tools';

// Mixins
import pageTransitions from '@/mixins/pageTransitions';

export default {
    mixins: [pageTransitions],

    data() {
        return {
            selectedGame: null,
        };
    },

    computed: {
        ...mapGetters({
            games: 'data/gameList',
            inputs: 'inputs/inputs',
        }),

        // The Axis Tools game, if it is in the list (not disabled).
        toolsGame() {
            return this.games.find(game => game.id === axisTools.gameId && game.fields.url) || null;
        },
    },

    methods: {
        /**
         * Public
         */
        transitionIn(done, routeInfos) {
            this.timelineIn = new gsap.timeline();
            this.timelineIn.add(this.$refs.gameList.transitionIn(), 1.5);
            this.timelineIn.call(this.$refs.gameList.enableNavigation, null, 1.8);
            this.timelineIn.add(this.$refs.inputs.transitionIn(), 2);
            if (done) this.timelineIn.call(done, null);
        },

        transitionOut(done, routeInfos) {
            if (done) done();
        },

        /**
         * Private
         */
        // From the alternative controller notification (S): scroll to the Axis
        // Tools card and launch it straight on its input debugger.
        openInputDebugger() {
            const game = this.toolsGame;
            if (!game) return;

            const base = game.fields.url.endsWith('/') ? game.fields.url : `${game.fields.url}/`;
            const url = new URL(axisTools.inputsPath, base).href;
            if (this.$refs.gameList.scrollToGameAndSelect(game.id, url)) this.$refs.alternativeNotification.hide();
        },

        selectGameHandler(e) {
            this.$refs.alternativeNotification.hide();
            this.selectedGame = e;
            this.$refs.inputs.transitionOut();
            this.$refs.gameSplashScreen.transitionIn();
        },
    },

    components: {
        GameList,
        Inputs,
        GameSplashScreen,
        AlternativeControllerNotification,
    },
};
