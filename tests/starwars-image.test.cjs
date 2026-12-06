const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../Övning 10/starwars.js'), 'utf8');

function setup(fetch) {
    const ids = ['buttonStarWars', 'starWarsOutput', 'inputNumber', 'inputName',
        'result', 'character-image', 'image-unavailable'];
    const elements = Object.fromEntries(ids.map(id => [id, {
        value: '', innerHTML: '', innerText: '', hidden: false,
        addEventListener(event, handler) { this[event] = handler; },
        removeAttribute(name) { delete this[name]; }
    }]));
    const document = { querySelector: selector => elements[selector.slice(1)] };
    const alerts = [];
    vm.runInNewContext(script, { document, fetch, alert: message => alerts.push(message) });
    return { elements, alerts };
}

const character = { uid: '1', description: 'A person', properties: {
    name: 'Luke Skywalker', homeworld: 'https://example.com/planet', url: 'https://example.com/person'
} };

test('shows the corresponding image for number and name searches', async () => {
    for (const byNumber of [true, false]) {
        const { elements } = setup(async () => ({
            json: async () => ({ result: byNumber ? character : [character] })
        }));
        elements.inputNumber.value = byNumber ? '1' : '';
        elements.inputName.value = byNumber ? '' : 'Luke';
        await elements.buttonStarWars.click();
        const image = elements['character-image'];
        assert.equal(image.src, 'https://raw.githubusercontent.com/vieraboschkova/swapi-gallery/main/static/assets/img/people/1.jpg');
        assert.equal(image.alt, 'Luke Skywalker');
        assert.equal(image.hidden, true);
        image.onload();
        assert.equal(image.hidden, false);
        assert.equal(elements['image-unavailable'].hidden, true);
    }
});

test('reports missing images and clears the previous image on a failed search', async () => {
    let fail = false;
    const { elements, alerts } = setup(async () => {
        if (fail) throw new Error('Network error');
        return { json: async () => ({ result: character }) };
    });
    elements.inputNumber.value = '1';
    await elements.buttonStarWars.click();
    elements['character-image'].onerror();
    assert.equal(elements['character-image'].hidden, true);
    assert.equal(elements['image-unavailable'].hidden, false);
    fail = true;
    await elements.buttonStarWars.click();
    assert.equal(elements['character-image'].src, undefined);
    assert.equal(elements['image-unavailable'].hidden, true);
    assert.equal(elements.result.innerHTML, '');
    assert.equal(elements.buttonStarWars.disabled, false);
    assert.match(alerts[0], /Network error/);
});

test('handles a character without a usable image ID', async () => {
    const { elements } = setup(async () => ({
        json: async () => ({ result: { ...character, uid: 'invalid' } })
    }));
    elements.inputNumber.value = '1';
    await elements.buttonStarWars.click();
    assert.equal(elements['character-image'].src, undefined);
    assert.equal(elements['image-unavailable'].hidden, false);
});
