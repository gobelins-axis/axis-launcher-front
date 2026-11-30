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

// Auto scroll to a card (scrollToGameAndSelect): the whole scroll aims at
// AUTO_SCROLL_DURATION, each step lasting between MIN and MAX. Once there,
// the card is shown for LAND_DELAY before being selected.
const AUTO_SCROLL_DURATION = 1.5;
const AUTO_SCROLL_STEP_MIN = 0.06;
const AUTO_SCROLL_STEP_MAX = 0.18;
const AUTO_SCROLL_LAND_DELAY = 1;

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
        this.isAutoScrolling = false;
        this.direction = 0;
        this.setupEventListeners();
    },

    beforeDestroy() {
        this.removeEventListeners();
        this.timelineAutoScroll?.kill();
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

        // `url` overrides the game's url (e.g. one of its sub-pages).
        selectGame(url) {
            if (!this.isNavigationEnabled) return;

            if (this.games[this.gameIndex].isPlaceholder || this.games[this.gameIndex].fields.isComingSoon) return;
            this.isGameSelected = true;
            saveLastGame(this.games[this.gameIndex].id);
            this.$refs.details[this.gameIndex].select(url);
            this.$root.webgl.hideGallery();
            this.$emit('selectGame', this.games[this.gameIndex]);
        },

        // Scrolls card by card (as the joystick would) to the nearest card of
        // game `id`, then selects it, opening `url` if given. User navigation
        // is ignored meanwhile. Returns false when ignored (game not in the
        // list, navigation off, a game already selected or a scroll running).
        scrollToGameAndSelect(id, url) {
            if (!this.isNavigationEnabled || this.isGameSelected || this.isAutoScrolling) return false;

            const steps = this.stepsToGame(id);
            if (steps === null) return false;

            this.isAutoScrolling = true;
            const count = Math.abs(steps);
            const interval = math.clamp(AUTO_SCROLL_DURATION / Math.max(count, 1), AUTO_SCROLL_STEP_MIN, AUTO_SCROLL_STEP_MAX);

            this.timelineAutoScroll?.kill();
            this.timelineAutoScroll = gsap.timeline({
                onComplete: () => {
                    this.isAutoScrolling = false;
                    this.selectGame(url);
                },
            });
            for (let i = 0; i < count; i++) {
                this.timelineAutoScroll.call(() => {
                    // Fell asleep on the way: stop there.
                    if (!this.isNavigationEnabled) return this.stopAutoScroll();
                    if (steps > 0) this.goToNext();
                    else this.goToPrevious();
                }, null, i * interval);
            }
            // Land: let the card's details appear before selecting it.
            this.timelineAutoScroll.set({}, {}, (count ? (count - 1) * interval + DEBOUNCE_DELAY : 0) + AUTO_SCROLL_LAND_DELAY);

            return true;
        },

        stopAutoScroll() {
            this.timelineAutoScroll?.kill();
            this.isAutoScrolling = false;
        },

        // Signed number of steps from the focused card to the nearest card of
        // game `id` (the list repeats short game lists), or null if absent.
        stepsToGame(id) {
            const length = this.gameList.length;
            let best = null;
            this.gameList.forEach((game, index) => {
                if (game.id !== id || game.isPlaceholder) return;
                let delta = modulo(index - this.gameIndex, length);
                if (delta > length / 2) delta -= length;
                if (best === null || Math.abs(delta) < Math.abs(best)) best = delta;
            });
            return best;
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
            if (this.isGameSelected || this.isAutoScrolling) return;

            if (e.key === 'a' || e.key === 'Enter') this.selectGame();
            if (e.key === 'i') this.openScores();
            if (e.key === 'x') this.closeScores();
        },

        keydownHandler(e) {
            if (this.isGameSelected || this.isAutoScrolling) return;

            // Debug
            if (e.key === 'ArrowUp') this.goToPrevious();
            if (e.key === 'ArrowDown') this.goToNext();
        },

        joystickMoveHandler(e) {
            if (this.isGameSelected || this.isAutoScrolling) return;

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
