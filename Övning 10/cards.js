const buttonCards = document.querySelector('#buttonCards');
const cardsOutput = document.querySelector('#cardsOutput');
const inputNumber = document.querySelector('#inputNumber');
const result = document.querySelector('#result');

const getCards = async () => {
    const count = Number(inputNumber.value);
    result.replaceChildren();
    cardsOutput.value = '';

    if (!inputNumber.value || !Number.isInteger(count) || count < 1 || count > 52) {
        result.textContent = 'Enter a whole number between 1 and 52.';
        return;
    }

    buttonCards.disabled = true;
    result.textContent = 'Drawing cards...';

    try {
        const response = await fetch(`https://deckofcardsapi.com/api/deck/new/draw/?count=${count}`);
        if (!response.ok) {
            throw new Error(`Request failed (${response.status}).`);
        }
        const data = await response.json();
        if (!data.success || !Array.isArray(data.cards) || data.cards.length !== count) {
            throw new Error(data.error || 'The deck service returned an unexpected response.');
        }

        result.replaceChildren();
        const summary = document.createElement('p');
        summary.textContent = `Cards remaining: ${data.remaining}`;
        result.append(summary);

        const list = document.createElement('div');
        list.className = 'drawn-cards';
        const lines = [`Cards remaining: ${data.remaining}`];
        data.cards.forEach(card => {
            const name = `${card.value} of ${card.suit}`;
            const item = document.createElement('div');
            item.className = 'drawn-card';
            const image = document.createElement('img');
            image.src = card.image;
            image.alt = name;
            const details = document.createElement('p');
            details.textContent = `${name} (${card.code})`;
            item.append(image, details);
            list.append(item);
            lines.push(details.textContent);
        });
        result.append(list);
        cardsOutput.value = lines.join('\n');
    } catch (error) {
        result.textContent = `Unable to draw cards: ${error.message}`;
    } finally {
        buttonCards.disabled = false;
    }
};

buttonCards.addEventListener('click', getCards);
