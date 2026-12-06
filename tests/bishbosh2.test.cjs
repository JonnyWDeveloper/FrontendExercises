const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../Övning 9/Bish-Bosh2.0/bishbosh.js'), 'utf8');

function setup() {
    const elements = Object.fromEntries(
        ['bishbutton', 'output', 'start', 'stopNumber', 'bish', 'bosh', 'error'].map(id => [
            id, { value: '', textContent: '', innerHTML: '', addEventListener(event, handler) { this[event] = handler; } }
        ])
    );
    vm.runInNewContext(script, { document: { querySelector: selector => elements[selector.slice(1)] } });
    return elements;
}

test('accepts numeric ranges and identifies common multiples', () => {
    const elements = setup();
    Object.assign(elements.start, { value: '1' });
    Object.assign(elements.stopNumber, { value: '12' });
    Object.assign(elements.bish, { value: '2' });
    Object.assign(elements.bosh, { value: '4' });
    elements.bishbutton.click();
    assert.equal(elements.error.textContent, '');
    assert.match(elements.output.innerHTML, /Bish-Bosh/);
    assert.equal((elements.output.innerHTML.match(/Bish-Bosh/g) || []).length, 3);
});

test('rejects reversed numeric ranges', () => {
    const elements = setup();
    elements.start.value = '10';
    elements.stopNumber.value = '2';
    elements.bish.value = '3';
    elements.bosh.value = '4';
    elements.bishbutton.click();
    assert.match(elements.error.textContent, /out of range|our of range/);
    assert.equal(elements.output.innerHTML, '');
});
