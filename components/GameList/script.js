// Vendor
import { mapGetters } from 'vuex';
import { gsap } from 'gsap';

// Components
import GameDetails from '@/components/GameDetails';
import GameDetailsComingSoon from '@/components/GameDetailsComingSoon';
import AxisDetails from '@/components/AxisDetails';
import modulo from '@/utils/number/modulo';

// Utils
import debounce from '@/utils/debounce';
import AudioManager from '@/utils/AudioManager';
import math from '@/utils/math';
import { saveLastGame } from '@/utils/lastGame';

// Seconds
const DEBOUNCE_DELAY = 0.2;

export default {
    props: ['games'],

    data() {
        // Back from a game: open on its card (store/data startIndex).
        const startIndex = this.$store.state.data.startIndex;
        return {
            index: startIndex,
            gameIndex: startIndex,
        };
    },

    computed: {
        ...mapGetters({
            gameList: 'data/gameList',
            isSleeping: 'sleep/isSleeping',
        }),
    },

    watch: {
        isSleeping(isSleeping) {
            if (isSleeping) {
                this.disableNavigation();
            } else {
                setTimeout(() => { this.enableNavigation(); }, 500);
            }
        },
    },

    mounted() {
        this.settings = {
            speedFactor: 0.1,
            maxFrequency: 1.1,
        };
        this.frequencyOffset = 0;
        this.isNavigationEnabled = false;
        this.isGameSelected = false;
        this.direction = 0;
        this.setupEventListeners();
    },

    beforeDestroy() {
        this.removeEventListeners();
        this.openGameCall?.kill();
    },

    methods: {
        /**
         * Public
         */
        transitionIn() {
            this.timelineIn = new gsap.timeline();
            this.timelineIn.add(this.$refs.details[this.gameIndex].show());
            return this.timelineIn;
        },

        enableNavigation() {
            this.isNavigationEnabled = true;
        },

        disableNavigation() {
            this.isNavigationEnabled = false;
        },

        /**
         * Private
         */
        goToPrevious() {
            if (!this.isNavigationEnabled) return;

            const previousIndex = this.gameIndex;
            this.$refs.details[previousIndex].hide();
            this.index--;
            this.direction = -1;
            this.gameIndex = modulo(this.index, this.gameList.length);
            this.$root.webgl?.updateGalleryIndex(this.index);
            this.debounceKeyDown = debounce(this.keydownDebouncedHandler, DEBOUNCE_DELAY * 1000, this.debounceKeyDown);

            AudioManager.playEffect('navigation', 1, this.frequencyOffset);

            this.frequencyOffset += this.settings.speedFactor;
            this.frequencyOffset = Math.min(this.frequencyOffset, this.settings.maxFrequency);
        },

        goToNext() {
            if (!this.isNavigationEnabled) return;

            const previousIndex = this.gameIndex;
            this.$refs.details[previousIndex].hide();
            this.index++;
            this.direction = 1;
            this.gameIndex = modulo(this.index, this.gameList.length);
            this.$root.webgl?.updateGalleryIndex(this.index);
            this.debounceKeyDown = debounce(this.keydownDebouncedHandler, DEBOUNCE_DELAY * 1000, this.debounceKeyDown);

            AudioManager.playEffect('navigation', 1, this.frequencyOffset);

            this.frequencyOffset += this.settings.speedFactor;
            this.frequencyOffset = Math.min(this.frequencyOffset, this.settings.maxFrequency);
        },

        selectGame() {
            if (!this.isNavigationEnabled) return;

            if (this.games[this.gameIndex].isPlaceholder || this.games[this.gameIndex].fields.isComingSoon) return;
            this.isGameSelected = true;
            saveLastGame(this.games[this.gameIndex].id);
            this.$refs.details[this.gameIndex].select();
            this.$root.webgl.hideGallery();
            this.$emit('selectGame', this.games[this.gameIndex]);
        },

        // Launches `game` at `url` (e.g. one of its sub-pages) whatever card is
        // focused, with the same splash as a selection. Coming back opens the
        // menu on the focused card, not on `game`. Returns false when ignored.
        openGame(game, url) {
            if (!this.isNavigationEnabled || this.isGameSelected) return false;

            this.isGameSelected = true;
            const focused = this.games[this.gameIndex];
            if (focused && !focused.isPlaceholder) saveLastGame(focused.id);
            this.$refs.details[this.gameIndex]?.hide();
            this.$root.webgl?.hideGallery();
            this.$emit('selectGame', game);

            AudioManager.playEffect('start-game');
            this.openGameCall = gsap.delayedCall(3.5, () => { this.$axis.ipcRenderer?.send('url:changed', { url }); });

            return true;
        },

        openScores() {
            if (!this.isNavigationEnabled) return;

            if (this.$refs.details[this.gameIndex] && this.$refs.details[this.gameIndex].openScores) this.$refs.details[this.gameIndex].openScores();
        },

        closeScores() {
            if (!this.isNavigationEnabled) return;

            if (this.$refs.details[this.gameIndex] && this.$refs.details[this.gameIndex].closeScores) this.$refs.details[this.gameIndex].closeScores();
        },

        /**
         * Events
         */
        setupEventListeners() {
            this.$axis.addEventListener('keydown', this.axisKeydownHandler);
            this.$axis.joystick1.addEventListener('joystick:quickmove', this.joystickMoveHandler);

            // Debug
            window.addEventListener('keydown', this.keydownHandler);
        },

        removeEventListeners() {
            this.$axis.removeEventListener('keydown', this.axisKeydownHandler);
            this.$axis.joystick1.removeEventListener('joystick:quickmove', this.joystickMoveHandler);

            // Debug
            window.removeEventListener('keydown', this.keydownHandler);
        },

        axisKeydownHandler(e) {
            if (this.isGameSelected) return;

            if (e.key === 'a' || e.key === 'Enter') this.selectGame();
            if (e.key === 'i') this.openScores();
            if (e.key === 'x') this.closeScores();
        },

        keydownHandler(e) {
            if (this.isGameSelected) return;

            // Debug
            if (e.key === 'ArrowUp') this.goToPrevious();
            if (e.key === 'ArrowDown') this.goToNext();
        },

        joystickMoveHandler(e) {
            if (this.isGameSelected) return;

            if (e.direction === 'up') this.goToPrevious();
            if (e.direction === 'down') this.goToNext();
        },

        keydownDebouncedHandler() {
            if (this.isGameSelected) return;

            this.frequencyOffset = 0;

            this.$refs.details[this.gameIndex].show();
            this.$root.webgl.updateGalleryFocusIndex(this.gameIndex, this.direction);
            this.$axis.ledManager.leds[0].setColor(this.games[this.gameIndex].fields.colors.secondary);
        },
    },

    components: {
        GameDetails,
        GameDetailsComingSoon,
        AxisDetails,
    },
};
