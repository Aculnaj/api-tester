const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');

function loadPage(stored = {}) {
    const links = ['modern', 'classic'].map(name => ({ dataset: { stylesheet: name }, media: '' }));
    const toggle = { checked: true, addEventListener(type, fn) { this[type] = fn; } };
    const root = { setAttribute(name, value) { this[name] = value; } };
    const localStorage = {
        getItem: key => (key in stored ? stored[key] : null),
        setItem: (key, value) => { stored[key] = value; },
        removeItem: key => { delete stored[key]; }
    };
    const document = {
        documentElement: root,
        querySelectorAll: () => links,
        querySelector: () => null,
        getElementById: () => toggle
    };
    const context = vm.createContext({ window: {}, document, localStorage, console });
    for (const file of ['js/storage.js', 'js/ui/design.js']) {
        vm.runInContext(fs.readFileSync(path.join(rootDir, file), 'utf8'), context);
    }
    context.window.Design.init();
    return { root, toggle, stored, media: () => links.map(link => link.media) };
}

test('new design is active by default', () => {
    const page = loadPage();
    assert.equal(page.root['data-design'], 'modern');
    assert.equal(page.toggle.checked, true);
    assert.deepEqual(page.media(), ['all', 'not all']);
});

test('switch activates the classic design and remembers it', () => {
    const page = loadPage();
    page.toggle.checked = false;
    page.toggle.change();
    assert.deepEqual(page.media(), ['not all', 'all']);

    const reloaded = loadPage(page.stored);
    assert.equal(reloaded.root['data-design'], 'classic');
    assert.equal(reloaded.toggle.checked, false);
});
