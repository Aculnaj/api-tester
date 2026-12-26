const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');

/**
 * App, Forms and Providers on top of a minimal model dropdown + text field.
 */
function load({ options = [], selected = 'custom', custom = '', fetch } = {}) {
    const select = {
        options: ['custom', ...options].map(value => ({ value })),
        value: selected,
        set innerHTML(html) { this.options = [{ value: 'custom' }]; this.value = 'custom'; },
        appendChild(option) { this.options.push(option); }
    };
    const input = {
        value: custom,
        hidden: selected !== 'custom',
        classList: { toggle: (name, force) => { input.hidden = force; } }
    };
    const elements = { 'model-select': select, 'custom-model-input': input };
    const saved = {};
    const toasts = [];
    const sandbox = {
        window: {},
        document: {
            getElementById: id => elements[id] || null,
            createElement: () => ({}),
            addEventListener() {}
        },
        console: { log() {}, error() {} },
        Storage: { setModelList() {}, setProviderSettings: s => Object.assign(saved, s) },
        Toast: {
            show: t => toasts.push(t.type),
            success: () => toasts.push('success'),
            warning: () => toasts.push('warning')
        },
        fetch
    };
    vm.createContext(sandbox);
    for (const file of ['js/ui/forms.js', 'js/api/providers.js', 'js/app.js']) {
        vm.runInContext(fs.readFileSync(path.join(rootDir, file), 'utf8'), sandbox);
    }
    return { ...sandbox.window, select, input, saved, toasts };
}

const respond = (status, body) => async () => ({
    ok: status < 400, status, statusText: 'Status', json: async () => body
});

test('a failed model fetch keeps the chosen model usable for requests', async () => {
    const ctx = load({ options: ['my-model'], selected: 'my-model', custom: 'old', fetch: respond(404, {}) });

    await ctx.App.handleRefreshModels();

    assert.equal(ctx.input.value, 'my-model');
    assert.equal(ctx.input.hidden, false);
    assert.equal(ctx.Providers.getModelName(ctx.Forms.getProviderSettings()), 'my-model');
    assert.equal(ctx.saved.customModel, 'my-model');
    assert.deepEqual(ctx.toasts, ['error']);
});

test('a failed model fetch keeps a typed model name', async () => {
    const ctx = load({ custom: 'typed-model', fetch: respond(500, {}) });

    await ctx.App.handleRefreshModels();

    assert.equal(ctx.input.hidden, false);
    assert.equal(ctx.Providers.getModelName(ctx.Forms.getProviderSettings()), 'typed-model');
});

test('an empty model list keeps the chosen model as custom model', async () => {
    const ctx = load({ options: ['my-model'], selected: 'my-model', fetch: respond(200, { data: [] }) });

    await ctx.App.handleRefreshModels();

    assert.equal(ctx.select.value, 'custom');
    assert.equal(ctx.input.value, 'my-model');
    assert.equal(ctx.input.hidden, false);
});

test('a later successful fetch selects the typed model in the list again', async () => {
    const ctx = load({ custom: 'my-model', fetch: respond(200, { data: [{ id: 'other' }, { id: 'my-model' }] }) });

    await ctx.App.handleRefreshModels();

    assert.equal(ctx.select.value, 'my-model');
    assert.equal(ctx.input.hidden, true);
});

test('restoring settings with an unlisted model shows it in the text field', () => {
    const ctx = load({ options: ['other'], selected: 'other' });

    ctx.Forms.setProviderSettings({ model: 'my-model', customModel: 'old' });

    assert.equal(ctx.select.value, 'custom');
    assert.equal(ctx.input.value, 'my-model');
    assert.equal(ctx.input.hidden, false);
});
