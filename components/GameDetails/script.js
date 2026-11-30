// Vendor
import { gsap } from 'gsap';

// Utils
import AudioManager from '@/utils/AudioManager';

// Components
import GameCredits from '@/components/GameCredits';
import GameDate from '@/components/GameDate';
import GameLeaderboard from '@/components/GameLeaderboard';
import GameTags from '@/components/GameTags';

// Title fitting: the title shrinks (as a ratio of its CSS font-size) until it fits
// on one line. Below TITLE_MIN_SCALE it stops shrinking and wraps on two lines,
// which is the point where two lines fit in the title's max-height.
const TITLE_MIN_SCALE = 0.5;

export default {
    props: ['game', 'active'],

    mounted() {
        this.isLeaderboardOpen = false;
        this.isLeaderboardAvailable = this.game.fields.leaderboardActive && this.game.scores.length > 0;
        this.setupStyle();
        this.fitTitle();
        document.fonts?.ready.then(() => this.fitTitle());
    },

    beforeDestroy() {
        this.timelineSelect?.kill();
        this.timelineShow?.kill();
        this.timelineHide?.kill();
    },

    watch: {
        'game.fields.name'() {
            this.$nextTick(() => this.fitTitle());
        },

        active(current, previous) {
            if (current) clearTimeout(this.resetTimeout);
            if (previous && !current) {
                if (this.isLeaderboardAvailable && this.isLeaderboardOpen) {
                    this.resetTimeout = setTimeout(() => {
                        this.resetScores();
                    }, 1000);
                };
            }
        },
    },

    methods: {
        /**
         * Public
         */
        // `url` overrides the game's url (e.g. one of its sub-pages).
        select(url = this.game.fields.url) {
            this.timelineHide?.kill();
            this.timelineShow?.kill();

            this.timelineSelect = new gsap.timeline();
            this.timelineSelect.to(this.$el, { duration: 0.5, alpha: 0, ease: 'sine.inOut' });
            this.timelineSelect.call(() => { this.$axis.ipcRenderer?.send('url:changed', { url }); }, null, 3.5);

            AudioManager.playEffect('start-game');
        },

        show() {
            this.timelineHide?.kill();
            this.timelineShow = new gsap.timeline();
            this.timelineShow.to(this.$el, { duration: 1, alpha: 1, ease: 'sine.inOut' });
            this.timelineShow.to(this.$el, { duration: 1, alpha: 1, ease: 'sine.inOut' });

            this.timelineShow.call(() => {
                for (let i = 0; i < this.$axis.ledManager.leds.length; i++) {
                    this.$axis.ledManager.leds[i].setColor(this.game.fields.colors.first);
                }
            }, null, 0.1);

            const timeline = new gsap.timeline();

            for (let i = 0; i < this.$axis.ledManager.ledGroups[0].leds.length; i++) {
                const ledLeft = this.$axis.ledManager.ledGroups[0].leds[i];
                const ledRight = this.$axis.ledManager.ledGroups[1].leds[i];
                const stagger = 0.01;
                const delay = 0;
                const color = this.game.fields.colors.first;

                timeline.call(() => { ledLeft.setColor(color); }, null, i * stagger + delay);
                timeline.call(() => { ledRight.setColor(color); }, null, i * stagger + delay);
            }

            this.timelineShow.add(timeline, 0);

            this.setInputs();

            return this.timelineShow;
        },

        hide() {
            this.timelineShow?.kill();
            this.timelineHide = new gsap.timeline();
            this.timelineHide.to(this.$el, { duration: 0.1, alpha: 0, ease: 'sine.inOut' });

            // for (let i = 0; i < this.$axis.ledManager.leds.length; i++) {
            //     this.$axis.ledManager.leds[i].setColor('#000000');
            // }

            // for (let i = 0; i < this.$axis.ledManager.ledGroups.length; i++) {
            //     this.$axis.ledManager.ledGroups[i].setColor('#000000');
            // }

            return this.timelineHide;
        },

        openScores() {
            if (!this.isLeaderboardAvailable) return;
            if (this.isLeaderboardOpen) return;
            this.isLeaderboardOpen = true;
            this.$refs.leaderboard?.open();
            this.setInputs();

            AudioManager.playEffect('open');
        },

        closeScores() {
            if (!this.isLeaderboardAvailable) return;
            if (!this.isLeaderboardOpen) return;
            this.isLeaderboardOpen = false;
            this.$refs.leaderboard?.close();
            this.setInputs();

            AudioManager.playEffect('close');
        },

        resetScores() {
            this.isLeaderboardOpen = false;
            this.$refs.leaderboard?.reset();
        },

        /**
         * Private
         */
        setupStyle() {
            // if (this.active) this.$el.style.opacity = 1;
            // else this.$el.style.opacity = 0;
        },

        fitTitle() {
            const title = this.$refs.title;
            const label = this.$refs.titleLabel;
            if (!title || !label) return;

            // Measure at the natural size on a single line
            label.style.fontSize = '';
            label.classList.remove('is-wrapping');
            const available = title.clientWidth;
            const needed = label.scrollWidth;
            if (!available || !needed) return;

            const scale = Math.min(1, available / needed);
            if (scale >= TITLE_MIN_SCALE) {
                label.style.fontSize = scale < 1 ? `${scale}em` : '';
            } else {
                label.style.fontSize = `${TITLE_MIN_SCALE}em`;
                label.classList.add('is-wrapping');
            }
        },

        setInputs() {
            if (this.isLeaderboardOpen) {
                this.$store.dispatch('inputs/setInputs', [
                    { key: 'x', label: 'Retour' },
                ]);
            } else if (!this.isLeaderboardOpen && this.isLeaderboardAvailable) {
                this.$store.dispatch('inputs/setInputs', [
                    { key: 'a', label: 'Sélectionner' },
                    { key: 'i', label: 'Scores' },
                ]);
            } else {
                this.$store.dispatch('inputs/setInputs', [
                    { key: 'a', label: 'Sélectionner' },
                ]);
            }
        },
    },

    components: {
        GameDate,
        GameCredits,
        GameLeaderboard,
        GameTags,
    },
};
