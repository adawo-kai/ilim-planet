// Проверка текстов: одинаковые ключи во всех языках и кыргызские окончания имён.
import { T, planetOf } from '../src/content.js';
const want = { Айгерим: 'Айгеримдин', Илим: 'Илимдин', Нурсултан: 'Нурсултандын', Өмүрбек: 'Өмүрбектин', Чынгыз: 'Чынгыздын', Гүлжаңыл: 'Гүлжаңылдын', Бакыт: 'Бакыттын', Жылдыз: 'Жылдыздын', Динара: 'Динаранын', Кайрат: 'Кайраттын', Үмүт: 'Үмүттүн', Нургүл: 'Нургүлдүн', Айсулуу: 'Айсулуунун', Асель: 'Аселдин', Айтматов: 'Айтматовдун', Өмүрбеков: 'Өмүрбековдун' };
let bad = 0;
for (const [n, w] of Object.entries(want)) { const g = planetOf('ky', n); if (g !== w + ' планетасы') { bad++; console.log('НЕ ТАК', n, '→', g, 'ждали', w); } }
const keys = (o) => Object.keys(o).sort().join();
for (const l of ['ky', 'en']) { if (keys(T[l]) !== keys(T.ru)) { bad++; console.log('разные ключи', l); } T.ru.stops.forEach((s, i) => { if (T[l].stops[i].a.length !== s.a.length) { bad++; console.log('разные ссылки', l, i); } }); }
console.log(bad ? 'ошибок: ' + bad : 'тексты в порядке', planetOf('ky', 'Maria'));
process.exit(bad ? 1 : 0);
