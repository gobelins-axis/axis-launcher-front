// Vendor
import { gsap } from 'gsap';
import { mapGetters } from 'vuex';

// Components
import InputIndicator from '@/components/InputIndicator';

// Utils
import AudioManager from '@/utils/AudioManager';

// Seconds the notification stays on screen.
const VISIBLE_DURATION = 6;

// On page load axis-api asks the launcher for the boards already plugged in
// (`alternative:list`) and reports each one as connected: those are not new,
// ignore them. Milliseconds since navigation start.
const STARTUP_GRACE_MS = 3000;

/**
 * Shows "controller connected / disconnected" when an alternative controller
 * (any USB serial board, see axis-api AlternativeController) is plugged in or
 * out while the menu is open. While visible, S emits `open` (the parent opens
 * the input debugger and hides the notification).
 */
export default {
    props: {
        // S does something (the Axis Tools game is in the list).
        canOpen: { type: Boolean, default: false },
    },

    data() {
        return {
            name: '',
            isConnected: true,
            action: { key: 's', label: 'Tester les entrées' },
        };
    },

    computed: {
        ...mapGetters({
            isSleeping: 'sleep/isSleeping',
        }),
    },

    watch: {
        isSleeping(isSleeping) {
            if (isSleeping) this.hide();
        },
    },

    mounted() {
        this.isVisible = false;
        gsap.set(this.$el, { autoAlpha: 0 });
        this.setupEventListeners();
    },

    beforeDestroy() {
        this.removeEventListeners();
        this.timeline?.kill();
        this.hideCall?.kill();
    },

    methods: {
        /**
         * Public
         */
        show({ name, isConnected }) {
            this.name = name;
            this.isConnected = isConnected;

            // Already on screen: swap the text in place and restart the timer.
            if (!this.isVisible) {
                this.isVisible = true;
                this.timeline?.kill();
                this.timeline = gsap.timeline();
                this.timeline.fromTo(this.$el, { autoAlpha: 0, y: -20 }, { duration: 0.5, autoAlpha: 1, y: 0, ease: 'sine.out' });
                AudioManager.playEffect('open');
            }

            this.hideCall?.kill();
            this.hideCall = gsap.delayedCall(VISIBLE_DURATION, this.hide);
        },

        hide() {
            this.hideCall?.kill();
            if (!this.isVisible) return;

            this.isVisible = false;
            this.timeline?.kill();
            this.timeline = gsap.timeline();
            this.timeline.to(this.$el, { duration: 0.3, autoAlpha: 0, ease: 'sine.inOut' });
        },

        /**
         * Private
         */
        setupEventListeners() {
            this.$axis.addEventListener('alternative:connected', this.alternativeConnectedHandler);
            this.$axis.addEventListener('alternative:disconnected', this.alternativeDisconnectedHandler);
            this.$axis.addEventListener('keydown', this.axisKeydownHandler);
        },

        removeEventListeners() {
            this.$axis.removeEventListener('alternative:connected', this.alternativeConnectedHandler);
            this.$axis.removeEventListener('alternative:disconnected', this.alternativeDisconnectedHandler);
            this.$axis.removeEventListener('keydown', this.axisKeydownHandler);
        },

        alternativeConnectedHandler(e) {
            if (performance.now() < STARTUP_GRACE_MS) return;
            if (this.isSleeping) return;
            this.show({ name: e.name, isConnected: true });
        },

        alternativeDisconnectedHandler(e) {
            if (this.isSleeping) return;
            this.show({ name: e.name, isConnected: false });
        },

        axisKeydownHandler(e) {
            if (e.key !== 's' || !this.isVisible || !this.canOpen) return;
            this.$emit('open');
        },
    },

    components: {
        InputIndicator,
    },
};
