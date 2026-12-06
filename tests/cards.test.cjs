const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../Övning 10/cards.js'), 'utf8');

function setup(fetch) {
    function element() {
        return {
            value: '',
            textContent: '',
            children: [],
            append(...children) { this.children.push(...children); },
            replaceChildren() { this.children = []; this.textContent = ''; },
            addEventListener(event, handler) { this[event] = handler; }
        };
    }

    const elements = Object.fromEntries(
        ['buttonCards', 'cardsOutput', 'inputNumber', 'result'].map(id => [id, element()])
    );
    const document = {
        querySelector: selector => elements[selector.slice(1)],
        createElement: element
    };
    vm.runInNewContext(script, { document, fetch });
    return elements;
}

for (const count of [1, 3, 52]) {
    test(`draws and displays all ${count} cards`, async () => {
        const cards = Array.from({ length: count }, (_, i) => ({
            value: String(i + 1), suit: 'HEARTS', code: `${i + 1}H`, image: `https://example.com/${i}.png`
        }));
        let url;
        const elements = setup(async requestUrl => {
            url = requestUrl;
            return { ok: true, json: async () => ({ success: true, cards, remaining: 52 - count }) };
        });
        elements.inputNumber.value = String(count);
        await elements.buttonCards.click();
        assert.equal(url, `https://deckofcardsapi.com/api/deck/new/draw/?count=${count}`);
        assert.equal(elements.result.children[1].children.length, count);
        assert.equal(elements.cardsOutput.value.split('\n').length, count + 1);
        assert.equal(elements.result.children[1].children[count - 1].children[0].alt, `${count} of HEARTS`);
        assert.equal(elements.buttonCards.disabled, false);
    });
}

test('rejects invalid counts without making a request', async () => {
    const elements = setup(() => assert.fail('Unexpected request'));
    for (const value of ['', '0', '53', '1.5', '-1']) {
        elements.inputNumber.value = value;
        await elements.buttonCards.click();
        assert.match(elements.result.textContent, /whole number between 1 and 52/);
    }
});

test('reports API and network errors and clears stale results', async () => {
    for (const fetch of [
        async () => ({ ok: false, status: 503 }),
        async () => ({ ok: true, json: async () => ({ success: false, error: 'Deck error' }) }),
        async () => { throw new Error('Network error'); }
    ]) {
        const elements = setup(fetch);
        elements.inputNumber.value = '2';
        elements.cardsOutput.value = 'Old result';
        await elements.buttonCards.click();
        assert.match(elements.result.textContent, /^Unable to draw cards:/);
        assert.equal(elements.cardsOutput.value, '');
        assert.equal(elements.buttonCards.disabled, false);
    }
});
