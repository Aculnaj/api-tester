/**
 * API Tester v2 - Design Module
 * Switches between the new and the classic design
 *
 * Runs in the head, after both sets of stylesheets, so the saved design
 * applies before the first paint. The page itself is never rebuilt:
 * inputs and responses survive a switch.
 */

const Design = {
    DESIGNS: {
        MODERN: 'modern',
        CLASSIC: 'classic'
    },

    // Current design
    current: 'modern',

    /**
     * Connect the switch in the header. Call once the DOM is ready.
     */
    init() {
        const toggle = document.getElementById('design-toggle');
        if (toggle) {
            toggle.checked = this.current === this.DESIGNS.MODERN;
            toggle.addEventListener('change', () => {
                this.apply(toggle.checked ? this.DESIGNS.MODERN : this.DESIGNS.CLASSIC);
                Storage.setDesign(this.current);
            });
        }
        this.placeTabs();
    },

    /**
     * Activate a design
     * @param {string} design - 'modern' or 'classic'
     */
    apply(design) {
        this.current = design === this.DESIGNS.CLASSIC ? design : this.DESIGNS.MODERN;
        document.documentElement.setAttribute('data-design', this.current);

        // Toggling media instead of disabled keeps both sets loaded
        document.querySelectorAll('link[data-stylesheet]').forEach(link => {
            link.media = link.dataset.stylesheet === this.current ? 'all' : 'not all';
        });

        this.placeTabs();
    },

    /**
     * The classic design shows the tabs above the request panel,
     * the new one inside its header
     */
    placeTabs() {
        const tabList = document.querySelector('.tab-list');
        const slot = document.querySelector(
            this.current === this.DESIGNS.CLASSIC ? '.generation-tabs' : '.request-panel .panel-header'
        );
        if (tabList && slot && tabList.parentElement !== slot) {
            slot.appendChild(tabList);
        }
    }
};

Design.apply(Storage.getDesign());

// Make Design available globally
window.Design = Design;
