// Kontinente und Länder für den Reiter Urlaube (Etappe 22). Feste Liste, keine persönlichen Daten.
// Kürzel = Name der Datei in icons/flaggen/ (ISO 3166; England, Schottland, Wales und Nordirland stehen zusätzlich einzeln da).
// Jedes Land zählt zu genau einem Kontinent: Russland und Zypern zu Europa, die Türkei und Georgien zu Asien,
// Mittelamerika und die Karibik zu Nordamerika.
export const KONTINENTE = [
    { id: 'eu', name: 'Europa', laender: {
        AX: 'Ålandinseln', AL: 'Albanien', AD: 'Andorra', BY: 'Belarus', BE: 'Belgien', BA: 'Bosnien und Herzegowina', BG: 'Bulgarien',
        DK: 'Dänemark', DE: 'Deutschland', 'GB-ENG': 'England', EE: 'Estland', FO: 'Färöer', FI: 'Finnland', FR: 'Frankreich', GI: 'Gibraltar',
        GR: 'Griechenland', GG: 'Guernsey', IE: 'Irland', IS: 'Island', IM: 'Isle of Man', IT: 'Italien', JE: 'Jersey', XK: 'Kosovo', HR: 'Kroatien',
        LV: 'Lettland', LI: 'Liechtenstein', LT: 'Litauen', LU: 'Luxemburg', MT: 'Malta', MD: 'Moldau', MC: 'Monaco', ME: 'Montenegro',
        NL: 'Niederlande', 'GB-NIR': 'Nordirland', MK: 'Nordmazedonien', NO: 'Norwegen', AT: 'Österreich', PL: 'Polen', PT: 'Portugal',
        RO: 'Rumänien', RU: 'Russland', SM: 'San Marino', 'GB-SCT': 'Schottland', SE: 'Schweden', CH: 'Schweiz', RS: 'Serbien', SK: 'Slowakei',
        SI: 'Slowenien', ES: 'Spanien', SJ: 'Spitzbergen und Jan Mayen', CZ: 'Tschechien', UA: 'Ukraine', HU: 'Ungarn', VA: 'Vatikanstadt',
        GB: 'Vereinigtes Königreich', 'GB-WLS': 'Wales', CY: 'Zypern'
    } },
    { id: 'as', name: 'Asien', laender: {
        AF: 'Afghanistan', AM: 'Armenien', AZ: 'Aserbaidschan', BH: 'Bahrain', BD: 'Bangladesch', BT: 'Bhutan', BN: 'Brunei', CN: 'China',
        GE: 'Georgien', HK: 'Hongkong', IN: 'Indien', ID: 'Indonesien', IQ: 'Irak', IR: 'Iran', IL: 'Israel', JP: 'Japan', YE: 'Jemen',
        JO: 'Jordanien', KH: 'Kambodscha', KZ: 'Kasachstan', QA: 'Katar', KG: 'Kirgisistan', KW: 'Kuwait', LA: 'Laos', LB: 'Libanon', MO: 'Macau',
        MY: 'Malaysia', MV: 'Malediven', MN: 'Mongolei', MM: 'Myanmar', NP: 'Nepal', KP: 'Nordkorea', OM: 'Oman', PK: 'Pakistan', PS: 'Palästina',
        PH: 'Philippinen', SA: 'Saudi-Arabien', SG: 'Singapur', LK: 'Sri Lanka', KR: 'Südkorea', SY: 'Syrien', TJ: 'Tadschikistan', TW: 'Taiwan',
        TH: 'Thailand', TL: 'Timor-Leste', TR: 'Türkei', TM: 'Turkmenistan', UZ: 'Usbekistan', AE: 'Vereinigte Arabische Emirate', VN: 'Vietnam'
    } },
    { id: 'af', name: 'Afrika', laender: {
        EG: 'Ägypten', DZ: 'Algerien', AO: 'Angola', GQ: 'Äquatorialguinea', ET: 'Äthiopien', BJ: 'Benin', BW: 'Botsuana',
        IO: 'Britisches Territorium im Indischen Ozean', BF: 'Burkina Faso', BI: 'Burundi', CD: 'Demokratische Republik Kongo', DJ: 'Dschibuti',
        CI: 'Elfenbeinküste', ER: 'Eritrea', SZ: 'Eswatini', GA: 'Gabun', GM: 'Gambia', GH: 'Ghana', GN: 'Guinea', GW: 'Guinea-Bissau', CM: 'Kamerun',
        CV: 'Kap Verde', KE: 'Kenia', KM: 'Komoren', LS: 'Lesotho', LR: 'Liberia', LY: 'Libyen', MG: 'Madagaskar', MW: 'Malawi', ML: 'Mali',
        MA: 'Marokko', MR: 'Mauretanien', MU: 'Mauritius', YT: 'Mayotte', MZ: 'Mosambik', NA: 'Namibia', NE: 'Niger', NG: 'Nigeria',
        CG: 'Republik Kongo', RE: 'Réunion', RW: 'Ruanda', ZM: 'Sambia', ST: 'São Tomé und Príncipe', SN: 'Senegal', SC: 'Seychellen',
        SL: 'Sierra Leone', ZW: 'Simbabwe', SO: 'Somalia', SH: 'St. Helena', ZA: 'Südafrika', SD: 'Sudan', SS: 'Südsudan', TZ: 'Tansania', TG: 'Togo',
        TD: 'Tschad', TN: 'Tunesien', UG: 'Uganda', EH: 'Westsahara', CF: 'Zentralafrikanische Republik'
    } },
    { id: 'na', name: 'Nordamerika', laender: {
        VI: 'Amerikanische Jungferninseln', UM: 'Amerikanische Überseeinseln', AI: 'Anguilla', AG: 'Antigua und Barbuda', AW: 'Aruba', BS: 'Bahamas',
        BB: 'Barbados', BZ: 'Belize', BM: 'Bermuda', VG: 'Britische Jungferninseln', CR: 'Costa Rica', CW: 'Curaçao', DM: 'Dominica',
        DO: 'Dominikanische Republik', SV: 'El Salvador', GD: 'Grenada', GL: 'Grönland', GP: 'Guadeloupe', GT: 'Guatemala', HT: 'Haiti',
        HN: 'Honduras', JM: 'Jamaika', KY: 'Kaimaninseln', CA: 'Kanada', BQ: 'Karibische Niederlande', CU: 'Kuba', MQ: 'Martinique', MX: 'Mexiko',
        MS: 'Montserrat', NI: 'Nicaragua', PA: 'Panama', PR: 'Puerto Rico', SX: 'Sint Maarten', BL: 'St. Barthélemy', KN: 'St. Kitts und Nevis',
        LC: 'St. Lucia', MF: 'St. Martin', PM: 'St. Pierre und Miquelon', VC: 'St. Vincent und die Grenadinen', TT: 'Trinidad und Tobago',
        TC: 'Turks- und Caicosinseln', US: 'USA'
    } },
    { id: 'sa', name: 'Südamerika', laender: {
        AR: 'Argentinien', BO: 'Bolivien', BR: 'Brasilien', CL: 'Chile', EC: 'Ecuador', FK: 'Falklandinseln', GF: 'Französisch-Guayana', GY: 'Guyana',
        CO: 'Kolumbien', PY: 'Paraguay', PE: 'Peru', SR: 'Suriname', UY: 'Uruguay', VE: 'Venezuela'
    } },
    { id: 'oz', name: 'Ozeanien', laender: {
        AS: 'Amerikanisch-Samoa', AU: 'Australien', CK: 'Cookinseln', FJ: 'Fidschi', PF: 'Französisch-Polynesien', GU: 'Guam', KI: 'Kiribati',
        CC: 'Kokosinseln', MH: 'Marshallinseln', FM: 'Mikronesien', NR: 'Nauru', NC: 'Neukaledonien', NZ: 'Neuseeland', NU: 'Niue',
        MP: 'Nördliche Marianen', NF: 'Norfolkinsel', PW: 'Palau', PG: 'Papua-Neuguinea', PN: 'Pitcairninseln', SB: 'Salomonen', WS: 'Samoa',
        TK: 'Tokelau', TO: 'Tonga', TV: 'Tuvalu', VU: 'Vanuatu', WF: 'Wallis und Futuna', CX: 'Weihnachtsinsel'
    } },
    { id: 'an', name: 'Antarktis', laender: {
        AQ: 'Antarktis', BV: 'Bouvetinsel', TF: 'Französische Süd- und Antarktisgebiete', HM: 'Heard und McDonaldinseln',
        GS: 'Südgeorgien und die Südlichen Sandwichinseln'
    } }
];

// Kürzel → { name, kontinent }
export const LAENDER = new Map(KONTINENTE.flatMap((k) => Object.entries(k.laender).map(([kuerzel, name]) => [kuerzel, { name, kontinent: k.id }])));

// Name (Groß und Klein egal) → Kürzel, sonst leer
export function landKuerzel(name) {
    const n = String(name).trim().toLowerCase();
    for (const [kuerzel, land] of LAENDER) if (land.name.toLowerCase() === n) return kuerzel;
    return '';
}
