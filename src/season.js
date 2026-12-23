// The season. It follows the real date, the right way round for where the player lives, unless one is picked in the settings. A room uses its creator's for everyone. Pure, so test.js can run it in Node.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter']
// Time zones below the equator, near which the seasons are turned round
const SOUTH = /^(Australia|Antarctica|America\/Argentina)\/|^America\/(Araguaina|Asuncion|Bahia|Belem|Buenos_Aires|Campo_Grande|Coyhaique|Cuiaba|Fortaleza|Guayaquil|La_Paz|Lima|Maceio|Manaus|Montevideo|Noronha|Porto_Velho|Punta_Arenas|Recife|Rio_Branco|Santiago|Sao_Paulo)$|^Africa\/(Blantyre|Bujumbura|Dar_es_Salaam|Gaborone|Harare|Johannesburg|Kigali|Kinshasa|Luanda|Lubumbashi|Lusaka|Maputo|Maseru|Mbabane|Nairobi|Windhoek)$|^Asia\/(Dili|Jakarta|Jayapura|Makassar)$|^Atlantic\/(South_Georgia|St_Helena|Stanley)$|^Indian\/(Antananarivo|Christmas|Cocos|Comoro|Mauritius|Mayotte|Reunion)$|^Pacific\/(Apia|Auckland|Bougainville|Chatham|Easter|Efate|Fakaofo|Fiji|Funafuti|Gambier|Guadalcanal|Marquesas|Niue|Norfolk|Noumea|Pago_Pago|Pitcairn|Port_Moresby|Rarotonga|Tahiti|Tongatapu|Wallis)$|^NZ/
export const isSouth = zone => SOUTH.test(zone)
// As a number, for a room to pass on: 0 the date up north, 1 the date down south, 2 to 5 a season somebody picked
export const seasonCode = (pick, zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '') => SEASONS.includes(pick) ? 2 + SEASONS.indexOf(pick) : +isSouth(zone)
export const seasonOf = (code, date = new Date()) => code > 1 ? Math.min(code - 2, 3) : (Math.floor((date.getUTCMonth() + 10) % 12 / 3) + code * 2) % 4 // whole months: spring starts with March, or with September

const LOOK = [ // leaves on the trees by their place in the wood, what a low jet tears off or blows up, and for the shaders: snow, blossom, green
  { trees: [0x4d6340, 0x6d8a45, 0x7d9a4a, 0x8fae56, 0xe89aae, 0xf2bcc6, 0xf9e4e6], bits: [0xf2bcc6, 0xf9e4e6, 0xe89aae, 0x8fae56], glsl: [0, 1, 1] },
  { trees: [0x3d5443, 0x4d6340, 0x5a7a40, 0x4d6340, 0x6d8a45, 0x5a7a40, 0x7d9a4a], bits: [0x7d8a4a, 0x5a7a40, 0x6d8a45, 0x7d9a4a], glsl: [0, 0, 1] },
  { trees: [0x4d6340, 0x7d8a4a, 0xc99232, 0xd97a30, 0xd2552c, 0xb83a2e, 0x9a2c34], bits: [0x7d8a4a, 0xc99232, 0xd2552c, 0x9a2c34], glsl: [0, 0, 0] },
  { trees: [0x2e4a48, 0x3d5443, 0x5f5562, 0x3d5443, 0x6a5a5c, 0x2e4a48, 0x78605b], bits: [0xf9f4f3, 0xdbd2d0, 0xf9f4f3, 0xcbd5db], glsl: [1, 0, 0] },
]
export const season = { now: 2, ...LOOK[2], get snow() { return this.now === 3 } }
export function setSeason(code) { const n = seasonOf(code), was = season.now; Object.assign(season, LOOK[n]); season.now = n; return n !== was }
