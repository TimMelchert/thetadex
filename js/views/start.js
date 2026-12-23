// Startseite: Name, Version, Kacheln der sichtbaren Reiter und Hinweis auf die Ersteinrichtung.

import { el } from '../ui/dom.js';
import { istEingerichtet } from '../store.js';
import { START } from '../config.js';

export function render(container, ctx) {
    container.append(
        el('h1', { class: 'start-logo' }, [
            el('img', { attrs: { src: 'icons/thetadex-karte.svg', alt: '', width: '80', height: '88' } }),
            el('span', { text: 'Thetadex' })
        ]),
        el('p', { class: 'leise start-version', text: 'Version ' + ctx.version })
    );

    // Reihenfolge der Kacheln (16.3): zuerst wie in START, dann der Rest wie in der Leiste
    const platz = (b) => (START.includes(b.id) ? START.indexOf(b.id) : START.length + ctx.sichtbar.indexOf(b));
    // Reiter mit startBereich (ab 1.12.8: Aktivismus) stehen nicht zwischen den Kacheln, sondern darunter in einem eigenen Bereich
    const kacheln = ctx.sichtbar.filter((b) => !b.startBereich).sort((a, b) => platz(a) - platz(b));
    const kachel = (b, titel, adresse) => el('li', {}, [
        el('a', { class: 'kachel-link', attrs: { href: adresse, 'data-bereich': b.id } }, [
            b.zusatzSymbol
                ? el('span', { class: 'reiter-symbole' }, [b.id, b.zusatzSymbol].map((s) => el('span', { class: 'reiter-symbol', attrs: { 'data-symbol': s, 'aria-hidden': 'true' } })))
                : el('span', { class: 'reiter-symbol', attrs: { 'data-symbol': b.id, 'aria-hidden': 'true' } }),
            el('span', { text: titel })
        ])
    ]);
    if (kacheln.length) {
        container.append(el('ul', { class: 'kacheln' }, kacheln.map((b) => kachel(b, b.titel, '#/' + b.id))));
    }
    ctx.sichtbar.filter((b) => b.startBereich).forEach((b) => {
        container.append(el('section', { class: 'start-bereich', attrs: { 'data-bereich': b.id, 'aria-labelledby': 'start-' + b.id } }, [
            el('h2', { class: 'start-bereich-titel', attrs: { id: 'start-' + b.id } }, [
                b.emoji ? el('span', { text: b.emoji + ' ', attrs: { 'aria-hidden': 'true' } }) : null,
                el('span', { text: b.titel })
            ]),
            el('ul', { class: 'kacheln' }, b.startBereich.map((k) => kachel(b, k.titel, k.adresse)))
        ]));
    });

    if (!istEingerichtet()) {
        container.append(el('div', { class: 'karte' }, [
            el('h2', { text: 'Noch nicht eingerichtet' }),
            el('p', { text: 'Trage einmal dein Passwort und die Adressen deiner Skripte ein. Sie bleiben nur auf diesem Gerät.' }),
            el('a', { class: 'knopf', text: 'Zu den Einstellungen', attrs: { href: '#/einstellungen' } })
        ]));
    }
}
