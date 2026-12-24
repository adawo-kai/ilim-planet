// Тексты. Каждая остановка: заголовок, один абзац, ссылки.
// где лежат асыки: [место вдоль дороги 0..1, в сторону от неё]
export const ASYKS = [[0.055, 2.9], [0.19, -4.6], [0.285, 5.0], [0.44, -3.4], [0.57, 5.4], [0.742, -4.6], [0.94, 4.4]];
export const LANGS = { ru: ['/', 'RU', 'Русский'], ky: ['/ky/', 'KG', 'Кыргызча'], en: ['/en/', 'EN', 'English'] };
// «Планета Айгерим», «Planet Aigerim», «Айгеримдин планетасы»: в кыргызском окончание зависит от последней гласной и последней буквы
export function planetOf(l, name) {
  if (l !== 'ky') return (l === 'en' ? 'Planet ' : 'Планета ') + name;
  name = name.replace(/[ьъ]$/, ''); const s = name.toLowerCase(), v = s.match(/[аыяоёуюеэиөү]/g)?.at(-1); if (!v || !/[а-яёөүң]$/.test(s)) return 'Планета: ' + name;
  const e = s.at(-1), c = /[аыяоёуюеэиөү]/.test(e) ? 'н' : /[кпстшчфхцщ]/.test(e) ? 'т' : 'д', h = /[аыя]/.test(v) ? 'ы' : /[оёую]/.test(v) ? 'у' : /[өү]/.test(v) ? 'ү' : 'и';
  return `${name}${c}${h}н планетасы`;
}
export const T = {
  ru: {
    title: 'Планета Илима — 3D-портфолио из войлока', desc: 'Маленькая войлочная планета, по которой скачет конь. Проекты Илима Алишерова стоят вдоль дороги-шырдака.',
    skip: 'К проектам', ride: 'Поехать самому', back: 'Вернуться к рассказу', hide: 'Свернуть', soundOn: 'Включить звук', soundOff: 'Выключить звук', load: 'Валяем планету', scroll: 'Листайте, конь поскачет', map: 'Остановки',
    hint: 'Стрелки или WASD, Shift быстрее. Найдите семь асыков — золотых косточек. Стрелка вверху ведёт к ближайшему', hintTouch: 'Ведите пальцем по экрану. Найдите семь асыков — золотых косточек. Стрелка вверху ведёт к ближайшему', found: 'Асыки', win: 'Все семь асыков! Конь стал тулпаром. Пробел — взлететь', winTouch: 'Все семь асыков! Конь стал тулпаром. Коснитесь вторым пальцем, чтобы взлететь', sec: 'с', again: 'Ещё раз', dare: 'Вызвать друга', done: 'Семь асыков за {t}', best: 'Ваш рекорд: {t}', newbest: 'Новый рекорд!', dared: 'Друг собрал семь асыков за {t}. Сможете быстрее?', beat: 'Вы обогнали друга!', lost: 'Друг был быстрее: {t}', dareText: 'Семь асыков за {t}. Сможешь быстрее?',
    shot: 'Главный экран', nameBtn: 'Вписать имя', nameOther: 'Другое имя', nameTitle: 'Чья это планета?', nameText: 'Напишите имя, и на холме вырастут войлочные буквы. Имя остаётся в вашем браузере.', nameLabel: 'Имя, до 24 букв', next: 'Дальше:', nameGo: 'Свалять буквы', nameBad: 'Нужна хотя бы одна буква или цифра', card: 'Скачать открытку', share: 'Поделиться', copied: 'Скопировано', bar: 'Ссылка в адресной строке', close: 'Закрыть',
    stops: [
      { name: 'Начало', h: 'Планета Илима', p: 'Я Илим Алишеров, разработчик из Бишкека. Мои проекты стоят вдоль этой дороги. Моё имя по-кыргызски значит «знание».', a: [] },
      { name: 'JawView', h: 'JawView', p: 'Открывает 3D-снимок зубов с диска клиники прямо в браузере и объясняет его простыми словами. Снимок не покидает ваше устройство. Первое место на конкурсе «Стартап за партой».', a: [['Открыть демо', 'https://jawview-delta.vercel.app'], ['Код', 'https://github.com/adawo-kai/jawview']] },
      { name: 'Мугалим', h: 'Мугалим', p: 'Рабочий кабинет учителя: ИИ готовит черновик годового плана, урока и теста, а решает всегда учитель. Пилот идёт в школе-гимназии №1 города Кант.', a: [['Открыть сайт', 'https://mugalim.aalam.team']] },
      { name: 'Meyman', h: 'Meyman', p: 'Поездки по Кыргызстану и система для отелей и гостевых домов. Мы делаем её командой AALAM, я один из разработчиков.', a: [['Открыть сайт', 'https://meyman.app']] },
      { name: 'Studio 3D', h: 'Studio 3D', p: 'Конфигуратор: товар можно покрутить, сменить ткань и металл, а потом поставить в комнату через камеру телефона.', a: [['Открыть конфигуратор', 'https://configurator-blush-rho.vercel.app'], ['Код', 'https://github.com/adawo-kai/studio3d-configurator']] },
      { name: 'Живой Аалам', h: 'Живой Аалам', p: 'Вы печатаете строку, и появляются солнце, горы, город и галактика. В конце звёзды складываются в ваше имя.', a: [['Создать свой мир', 'https://aalam-mir.vercel.app'], ['Код', 'https://github.com/adawo-kai/aalam-mir']] },
      { name: 'Ролики', h: 'Ролики из кода', p: 'Мои видео не монтируются на таймлайне. Каждый кадр рисует программа: камеру, свет, движение и звук.', a: [['Смотреть в Instagram', 'https://www.instagram.com/adawo.kai/']] },
      { name: 'Письмо', h: 'Напишите мне', p: 'Нужен сайт, 3D или система для бизнеса? Расскажите, что хотите сделать.', a: [['Написать в Telegram', 'https://t.me/adawokai'], ['GitHub', 'https://github.com/adawo-kai'], ['Портфолио', 'https://ilim-alisherov.vercel.app/ru']] },
    ],
  },
  ky: {
    title: 'Илимдин планетасы — кийизден жасалган 3D-портфолио', desc: 'Ат чаап жүргөн кичинекей кийиз планета. Илим Алишеровдун долбоорлору шырдак жолдун боюнда турат.',
    skip: 'Долбоорлорго өтүү', ride: 'Өзүм чабам', back: 'Баянга кайтуу', hide: 'Жыйыштыруу', soundOn: 'Үндү күйгүзүү', soundOff: 'Үндү өчүрүү', load: 'Планета кийизден жасалууда', scroll: 'Ылдый жылдырсаңыз, ат чабат', map: 'Аялдамалар',
    hint: 'Жебелер же WASD, Shift — тезирээк. Жети алтын чүкөнү табыңыз. Жогорудагы жебе эң жакын чүкөнү көрсөтөт', hintTouch: 'Экранда манжаңызды жылдырыңыз. Жети алтын чүкөнү табыңыз. Жогорудагы жебе эң жакын чүкөнү көрсөтөт', found: 'Чүкөлөр', win: 'Жети чүкөнүн баары табылды! Атыңыз тулпарга айланды. Учуу үчүн боштук баскычын басыңыз', winTouch: 'Жети чүкөнүн баары табылды! Атыңыз тулпарга айланды. Учуу үчүн экинчи манжаңызды тийгизиңиз', sec: 'сек', again: 'Дагы бир жолу', dare: 'Досту чакыруу', done: 'Жети чүкө — {t}', best: 'Рекордуңуз: {t}', newbest: 'Жаңы рекорд!', dared: 'Досуңуз жети чүкөнү {t} ичинде чогултту. Сиз тезирээк чогулта аласызбы?', beat: 'Досуңуздан оздуңуз!', lost: 'Досуңуз тезирээк болду: {t}', dareText: 'Жети чүкө — {t}. Сен тезирээк чогулта аласыңбы?',
    shot: 'Башкы экран:', nameBtn: 'Ысым жазуу', nameOther: 'Башка ысым', nameTitle: 'Бул кимдин планетасы?', nameText: 'Ысымды жазыңыз, дөбөнүн үстүндө кийиз тамгалар пайда болот. Ысым браузериңизде гана калат.', nameLabel: 'Ысым, 24 тамгага чейин', next: 'Кийинкиси:', nameGo: 'Тамгаларды жасоо', nameBad: 'Жок дегенде бир тамга же сан керек', card: 'Открытканы жүктөп алуу', share: 'Бөлүшүү', copied: 'Көчүрүлдү', bar: 'Шилтеме дарек тилкесинде', close: 'Жабуу',
    stops: [
      { name: 'Башы', h: 'Илимдин планетасы', p: 'Мен Илим Алишеров, бишкектик программистмин. Долбоорлорум ушул жолдун боюнда турат. Ысымымдын мааниси — илим, билим.', a: [] },
      { name: 'JawView', h: 'JawView', p: 'Клиниканын дискиндеги тиштин 3D-сүрөтүн браузерде ачып, жөнөкөй сөз менен түшүндүрөт. Сүрөт түзмөгүңүздөн чыкпайт. «Стартап за партой» сынагында биринчи орун алган.', a: [['Демону ачуу', 'https://jawview-delta.vercel.app'], ['Код', 'https://github.com/adawo-kai/jawview']] },
      { name: 'Мугалим', h: 'Мугалим', p: 'Мугалимдин жумушчу кабинети: жасалма интеллект жылдык пландын, сабактын жана тесттин каралама нускасын даярдайт, чечимди болсо ар дайым мугалим кабыл алат. Пилот Кант шаарындагы №1 мектеп-гимназияда жүрүп жатат.', a: [['Сайтты ачуу', 'https://mugalim.aalam.team']] },
      { name: 'Meyman', h: 'Meyman', p: 'Кыргызстан боюнча саякаттар жана мейманканалар менен конок үйлөр үчүн система. Аны AALAM командасы жасайт, мен иштеп чыгуучулардын биримин.', a: [['Сайтты ачуу', 'https://meyman.app']] },
      { name: 'Studio 3D', h: 'Studio 3D', p: 'Конфигуратор: буюмду айландырып, кездемесин жана металлын алмаштырып, анан телефондун камерасы аркылуу бөлмөңүзгө коюп көрөсүз.', a: [['Конфигураторду ачуу', 'https://configurator-blush-rho.vercel.app'], ['Код', 'https://github.com/adawo-kai/studio3d-configurator']] },
      { name: 'Тирүү Аалам', h: 'Тирүү Аалам', p: 'Сиз бир сап жазасыз, ошондо күн, тоолор, шаар жана галактика пайда болот. Аягында жылдыздар сиздин ысымыңызды түзөт.', a: [['Өз дүйнөңүздү жаратуу', 'https://aalam-mir.vercel.app'], ['Код', 'https://github.com/adawo-kai/aalam-mir']] },
      { name: 'Роликтер', h: 'Коддон жаралган роликтер', p: 'Видеолорумду монтаж программасында жасабайм. Ар бир кадрды код тартат: камераны, жарыкты, кыймылды жана үндү.', a: [['Instagramдан көрүү', 'https://www.instagram.com/adawo.kai/']] },
      { name: 'Кат', h: 'Мага жазыңыз', p: 'Сайт, 3D же бизнес үчүн система керекпи? Эмне жасагыңыз келгенин айтып бериңиз.', a: [['Telegramга жазуу', 'https://t.me/adawokai'], ['GitHub', 'https://github.com/adawo-kai'], ['Портфолио', 'https://ilim-alisherov.vercel.app/ru']] },
    ],
  },
  en: {
    title: 'Planet Ilim — a 3D portfolio made of felt', desc: 'A tiny felt planet with a horse galloping around it. Projects by Ilim Alisherov stand along a shyrdak road.',
    skip: 'Skip to projects', ride: 'Ride it yourself', back: 'Back to the story', hide: 'Hide', soundOn: 'Turn sound on', soundOff: 'Turn sound off', load: 'Felting the planet', scroll: 'Scroll and the horse gallops', map: 'Stops',
    hint: 'Arrows or WASD, Shift to go faster. Find seven golden knucklebones. The arrow at the top points to the nearest one', hintTouch: 'Drag anywhere to ride. Find seven golden knucklebones. The arrow at the top points to the nearest one', found: 'Knucklebones', win: 'All seven found! Your horse is now a Tulpar. Press Space to fly', winTouch: 'All seven found! Your horse is now a Tulpar. Tap with a second finger to fly', sec: 's', again: 'Try again', dare: 'Challenge a friend', done: 'Seven knucklebones in {t}', best: 'Your best: {t}', newbest: 'New record!', dared: 'Your friend found all seven in {t}. Can you go faster?', beat: 'You beat your friend!', lost: 'Your friend was faster: {t}', dareText: 'Seven knucklebones in {t}. Can you go faster?',
    shot: 'Home screen of', nameBtn: 'Add your name', nameOther: 'Another name', nameTitle: 'Whose planet is this?', nameText: 'Type a name and felt letters will grow on the hill. The name stays in your browser.', nameLabel: 'Name, up to 24 letters', next: 'Next:', nameGo: 'Felt the letters', nameBad: 'Type at least one letter or digit', card: 'Save a postcard', share: 'Share', copied: 'Copied', bar: 'Link is in the address bar', close: 'Close',
    stops: [
      { name: 'Start', h: 'Planet Ilim', p: 'I am Ilim Alisherov, a developer from Bishkek. My projects stand along this road. My name means “knowledge” in Kyrgyz.', a: [] },
      { name: 'JawView', h: 'JawView', p: 'Opens a 3D dental scan from the clinic’s disc right in the browser and explains it in plain words. The scan never leaves your device. First place in a school startup competition.', a: [['Open the demo', 'https://jawview-delta.vercel.app'], ['Code', 'https://github.com/adawo-kai/jawview']] },
      { name: 'Mugalim', h: 'Mugalim', p: 'A workspace for teachers: AI drafts the yearly plan, the lesson and the test, and the teacher always decides. The pilot runs at School-Gymnasium No. 1 in Kant.', a: [['Open the site', 'https://mugalim.aalam.team']] },
      { name: 'Meyman', h: 'Meyman', p: 'Trips around Kyrgyzstan and a system for hotels and guest houses. Built by the AALAM team, where I am one of the developers.', a: [['Open the site', 'https://meyman.app']] },
      { name: 'Studio 3D', h: 'Studio 3D', p: 'A configurator: spin a product, change its fabric and metal, then place it in your room through the phone camera.', a: [['Open the configurator', 'https://configurator-blush-rho.vercel.app'], ['Code', 'https://github.com/adawo-kai/studio3d-configurator']] },
      { name: 'Living Aalam', h: 'Living Aalam', p: 'You type a line and a sun, mountains, a city and a galaxy appear. At the end the stars spell your name.', a: [['Create your world', 'https://aalam-mir.vercel.app'], ['Code', 'https://github.com/adawo-kai/aalam-mir']] },
      { name: 'Films', h: 'Films from code', p: 'I don’t edit my videos on a timeline. A program draws every frame: camera, light, motion and sound.', a: [['Watch on Instagram', 'https://www.instagram.com/adawo.kai/']] },
      { name: 'Letter', h: 'Write to me', p: 'Need a website, 3D or a system for your business? Tell me what you want to make.', a: [['Message on Telegram', 'https://t.me/adawokai'], ['GitHub', 'https://github.com/adawo-kai'], ['Portfolio', 'https://ilim-alisherov.vercel.app']] },
    ],
  },
};
