const library = id => 'https://www.prlib.ru/item/'+id;
const image = file => 'https://www.prlib.ru/sites/default/files/book_preview/'+file;

const moscowStreet = {
  type:'photo', title:'Московская улица в дни осадного положения',
  src:image('a5a427aa-bbfe-468e-8b5f-bb24b0e3a33b/343204_doc1.jpg'),
  caption:'Октябрь 1941 года. Центральный государственный архив Москвы.',
  record:library(1366956)
};
const defensePhoto = {
  type:'photo', title:'Артиллерийское орудие на площади Маяковского',
  src:image('d6e55045-6d28-43c4-a169-d348390a63b1/343201_doc1.jpg'),
  caption:'Фотография А. В. Устинова. Центральный государственный архив Москвы.',
  record:library(1366959)
};
const taifun = {
  type:'document', title:'Директива о подготовке операции «Тайфун»',
  src:'https://wwii.germandocsinrussia.org/system/pages/001/161/37/images/small/2de3137ae7edb3d6325d7f0bb56037dd1f9fd2e7.jpg?1428509651',
  pages:["https://wwii.germandocsinrussia.org/system/pages/001/161/37/images/small/2de3137ae7edb3d6325d7f0bb56037dd1f9fd2e7.jpg?1428509651","https://wwii.germandocsinrussia.org/system/pages/001/161/39/images/small/24a5f7735c91dab887f9000efd7a7e6243bdd4fd.jpg?1428509665","https://wwii.germandocsinrussia.org/system/pages/001/161/41/images/small/e51b24a1f278712a2775c4d9c358ff006b8698e9.jpg?1428509679"],
  caption:'Первые листы немецкого машинописного экземпляра от 16 сентября 1941 года. ЦАМО РФ, ф. 500, оп. 12454, д. 157.',
  record:'https://wwii.germandocsinrussia.org/de/nodes/158',
  notesTitle:'Перевод начала документа',
  notes:['Указание для новой операции. Группа армий после подхода новых сил переходит в наступление не позднее начала октября.'],
  translation:'https://docs.historyrussia.org/ru/nodes/189092'
};
const germanMap = {
  type:'document', title:'Карта положения группы армий «Центр» на 25 октября',
  src:image('297869ca-29c1-4b82-8c30-6d9d6b42b753/198284_doc1.jpg'),
  caption:'Немецкая карта обстановки на московском направлении. Президентская библиотека.',
  record:library(1863533), notesTitle:'Что показано на карте',
  notes:['Карта относится к исходу 25 октября. Волоколамск оставили двумя днями позже. Поэтому она показывает обстановку накануне отхода, а дату оставления города фиксирует отдельное советское донесение.']
};
const film = {
  type:'film', title:'Разгром немецких войск под Москвой',
  caption:'Документальный фильм Центральной студии кинохроники, 1942 год. Монтаж о ходе битвы и контрнаступлении.',
  record:'https://www.net-film.ru/film-53693/'
};

export const articleMedia = {
  'smolensk-1941':[{type:'audio',title:'Сообщение Совинформбюро о взятии Ельни',src:'https://content.prlib.ru/audio/public/32B8A878-2DD9-417B-A839-917323C2AC21/0/177665_doc1.mp3',caption:'Юрий Левитан читает сообщение от 8 сентября 1941 года. Запись сделана в 1960-е годы. Продолжительность 1 минута 29 секунд. Слушать в Президентской библиотеке.',record:library(1355434)}],
  'women-earthworks-june':[{
    type:'photo', title:'Строительство оборонительных укреплений на подступах к Москве',
    src:image('a50b37f3-6ce7-4d98-b15c-e7c639ed1ff6/343228_doc1.jpg'),
    caption:'Фотография А. В. Устинова. Осень 1941 года, спустя несколько месяцев после описанного выезда. Центральный государственный архив Москвы.',
    record:library(1366977)
  }],
  'event-0':[{
    type:'audio', title:'Радиовыступление В. М. Молотова 22 июня 1941 года',
    src:'https://content.prlib.ru/audio/public/22D475CC-0611-446A-AB4E-C4719A55E96C/0/177623_doc1.mp3',
    caption:'8 мин 34 с. Российский государственный архив фонодокументов. Ф. 1. Оп. 15 ш/ф. Ед. уч. 398.',
    record:library(1354995), transcript:['В. М. Молотов. Сегодня в четыре часа утра германские войска напали на нашу страну без объявления войны. Авиация бомбила Житомир, Киев, Севастополь и Каунас. Уже после нападения германский посол сделал заявление, которое советское правительство отвергает.','Правительство поручило нашим войскам отразить нападение. Нам нужно сплотиться и поддержать армию. Наше дело правое. Враг будет разбит. Победа будет за нами.']
  }],
  'event-1':[{
    type:'document', title:'Постановление ГКО № 10 о народном ополчении',
    src:image('c296e4b9-0495-4788-8986-472c11040e5c/14772551_doc1.jpg'),
    caption:'РГАСПИ. Архивная копия решения о добровольной мобилизации.',
    record:library(1333694), notesTitle:'О чём постановление',
    notes:['В Москве и Московской области создавались дивизии народного ополчения. Постановление закрепило добровольный набор трудящихся в эти формирования.']
  }],
  'event-2':[taifun], 'event-3':[taifun],
  'event-4':[germanMap], 'event-8':[germanMap], 'event-11':[germanMap],
  'event-12':[defensePhoto,moscowStreet], 'milestone-45':[moscowStreet],
  'event-14':[
    {type:'video', title:'Парад на Красной площади · «XXIV-й Октябрь»',
      src:'https://streammtk.prlib.ru/6818.mp4',
      caption:'Фрагмент кинохроники из Российского государственного архива кинофотодокументов.',
      record:library(1428506)},
    {type:'audio', title:'Речь И. В. Сталина на параде 7 ноября',
      src:'https://content.prlib.ru/audio/public/7BE3631F-BF22-4101-BCA7-093A2542FD67/0/177653_doc1.mp3',
      caption:'Архивная фонограмма. Российский государственный архив фонодокументов.',
      record:library(1355409), transcript:['И. В. Сталин. Товарищи красноармейцы и краснофлотцы, командиры и политработники, рабочие, колхозники и интеллигенция! Сегодня мы отмечаем годовщину Октябрьской революции в тяжёлое время. Страна переживала опасные дни и прежде, в 1918 году. Мы сумели отстоять её тогда и верим в свои силы сейчас.','Мир смотрит на вас как на силу, способную остановить захватчиков. Пусть в этой войне вас вдохновляет память о защитниках страны. Под знаменем Ленина — вперёд к победе!']}
  ],
  'event-25':[{
    type:'document', title:'План-карта Западного фронта от 30 ноября',
    src:'archive/western-front-plan-1941-11-30.jpg',
    caption:'ЦАМО РФ. Ф. 28. Оп. 11627. Д. 988а. Л. 1.',
    record:library(1863906),
    notesTitle:'Карта и пояснительная записка',
    notes:['Стрелки показывают намеченные направления. Карта составлена до начала наступления. Отдельная записка объясняет, как командование связывало задачи армий в общем плане.'],
    translation:'https://docs.historyrussia.org/ru/nodes/189216', translationLabel:'Открыть пояснительную записку'
  }],
  'event-26':[film], 'event-34':[film], 'event-42':[film]
};

export const articleScans = {
  'women-mozhaisk-fortifications':{
    type:'scan', title:'Постановление ГКО № 172сс о Можайской линии обороны',
    src:image('a5a34319-a10d-467b-a95d-0259bef13b4a/14778885_doc1.jpg'),
    record:library(1334115)
  },
  "first-air-raid": {"type":"scan","title":"Документ о последствиях налёта","src":"https://www.prlib.ru/sites/default/files/book_preview/0aa1fe4d-6ead-43fd-8219-dd74517408d4/15393762_doc1.jpg","record":"https://www.prlib.ru/item/1772502"},
  "ilyinsky-line": {"type":"scan","title":"Описание действий передового отряда","src":"https://www.prlib.ru/sites/default/files/book_preview/68fd8bd0-2cc3-4260-9ce7-3e34e8f758fb/15484869_doc1.jpg","record":"https://www.prlib.ru/item/1866227"},
  "bryansk-occupation": {"type":"scan","title":"Боевое донесение от 6 октября","src":"https://docs.historyrussia.org/system/pages/006/706/28/images/small/d4fe00e81c2d8444a0b2ababadc1328e2e1c53f0.jpg?1601111634","record":"https://docs.historyrussia.org/ru/nodes/189142"},
  "yelets-operation": {"type":"scan","title":"Распоряжение о действиях на Елецком направлении","src":"https://docs.historyrussia.org/system/pages/006/707/74/images/small/3ff78516175abab0d9d9c4331fcd4e8db0b6c23f.jpg?1601112319","record":"https://docs.historyrussia.org/ru/nodes/189233"},
  "milestone-43": {
    "type": "scan",
    "title": "Оперативная сводка штаба Западного фронта о переходе противника в наступление и боевых действиях войск фронта. 2 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/706/13/images/small/ed2f0a79781b4bb7987d9327b7d5f7b745080c95.jpg?1601111562",
    "record": "https://docs.historyrussia.org/ru/nodes/189131"
  },
  "milestone-44": {
    "type": "scan",
    "title": "Приказ командующего войсками Западного фронта командующему 16-й армией на овладение г. Вязьма и содействие выходу из окружения 19, 20 и 24-й армий. 8 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/706/37/images/small/e99cb1658bf38c68ac2786132b5a0ce071ff5bc7.jpg?1601111681",
    "record": "https://docs.historyrussia.org/ru/nodes/189150"
  },
  "event-5": {
    "type": "scan",
    "title": "Приказ Ставки ВГК командирам 5-й стрелковой дивизии и 17-й танковой бригады о нанесении удара в направлении Медынь, Юхнов. 5 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/706/23/images/small/dc96c92912a48cef7b60ffc182ea24dca9c771b2.jpg?1601111609",
    "record": "https://docs.historyrussia.org/ru/nodes/189138"
  },
  "event-6": {
    "type": "scan",
    "title": "Донесение командира 5-го армейского корпуса с оценкой обстановки в районе Яропольца и боевых качеств 316-й стрелковой дивизии Красной Армии. 23 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/705/74/images/small/a64d736554bd96924c44e0d45bb549a0ec343421.jpg?1601111378",
    "record": "https://docs.historyrussia.org/ru/nodes/189111"
  },
  "event-7": {
    "type": "scan",
    "title": "Директива Ставки ВГК командующим войсками Северо-Западного и Западного фронтов, заместителю командующего войсками Западного фронта генерал-полковнику И. С. Коневу о создании Калининского фронта. 17 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/706/60/images/small/421f423e5ec3544ac6301c28641375379dd24d06.jpg?1601111792",
    "record": "https://docs.historyrussia.org/ru/nodes/189167"
  },
  "event-9": {
    "type": "scan",
    "title": "Приказ № 06 об обороне на Серпуховском направлении",
    "src": "https://docs.historyrussia.org/system/pages/009/988/65/images/small/3a5bc61163d6184a99f363ee420d6939db480c2e.jpg?1629890481",
    "record": "https://docs.historyrussia.org/ru/nodes/273909"
  },
  "event-10": {
    "type": "scan",
    "title": "Донесение Военного совета 33-й армии командующему войсками Западного фронта об обстановке в районе г. Наро-Фоминск. 22 октября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/706/75/images/small/4e4e11c19d6b0932a3f5427fdd6aacd17885ec42.jpg?1601111864",
    "record": "https://docs.historyrussia.org/ru/nodes/189177"
  },
  "event-13": {
    "type": "scan",
    "title": "Доклад Военного совета 50-й армии командующему войсками Западного фронта о боевых действиях армии в районе г. Тула с 20 октября по 10 ноября 1941 г. 10 ноября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/10/images/small/b959bacc2d8158940eccf3b49bdef1219c6d65f8.jpg?1601112023",
    "record": "https://docs.historyrussia.org/ru/nodes/189193"
  },
  "milestone-46": {
    "type": "scan",
    "title": "Доклад Военного совета 50-й армии командующему войсками Западного фронта о боевых действиях армии в районе г. Тула с 20 октября по 10 ноября 1941 г. 10 ноября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/10/images/small/b959bacc2d8158940eccf3b49bdef1219c6d65f8.jpg?1601112023",
    "record": "https://docs.historyrussia.org/ru/nodes/189193"
  },
  "event-15": {
    "type": "scan",
    "title": "Директива Ставки ВГК командующим войсками Западного и Калининского фронтов о переподчинении 30-й армии. 17 ноября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/22/images/small/e5bebe2d6edc07e0d4948cca1cebf480a84d632f.jpg?1601112077",
    "record": "https://docs.historyrussia.org/ru/nodes/189200"
  },
  "event-18": {
    "type": "scan",
    "title": "Распоряжение штаба Западного фронта начальнику штаба 16-й армии о нанесении армией удара в тыл Солнечногорской группировки противника. 23 ноября 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/27/images/small/f30b6758cd4733ffdc6964a09248ba53b662d05a.jpg?1601112101",
    "record": "https://docs.historyrussia.org/ru/nodes/189204"
  },
  "event-19": {
    "type": "scan",
    "title": "Директива командующего войсками Западного фронта 20, 16 и 5-й армиям о переходе в наступление на Истринском направлении. 4 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/56/images/small/e33ad1a9e122f3e54e54095754dd5a15e6712928.jpg?1601112237",
    "record": "https://docs.historyrussia.org/ru/nodes/189224"
  },
  "milestone-47": {
    "type": "scan",
    "title": "Директива Ставки ВГК командующим войсками Западного фронта, 26-й и 10-й армиями о возложении обороны Коломно-Зарайского направления на 26-ю армию. 1 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/37/images/small/dc53ce1375d193814e2ce1f0740f2feba161fb5b.jpg?1601112148",
    "record": "https://docs.historyrussia.org/ru/nodes/189211"
  },
  "event-21": {
    "type": "scan",
    "title": "Приказ командующего войсками Западного фронта командующему 1-й ударной армией о нанесении удара в направлении Дмитров, Клин. 6 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/69/images/small/d752341fc7ee940e251be094e7fce6ed4acc3f08.jpg?1601112296",
    "record": "https://docs.historyrussia.org/ru/nodes/189229"
  },
  "event-24": {
    "type": "scan",
    "title": "Оперативная сводка штаба 33-й армии о переходе противника в наступление в районе г. Наро-Фоминск. 1 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/35/images/small/0121f94c5675a01add4c465496d9b2c44b167632.jpg?1601112140",
    "record": "https://docs.historyrussia.org/ru/nodes/189210"
  },
  "event-28": {
    "type": "scan",
    "title": "Директива командующего войсками Западного фронта 10-й резервной армии о переходе в наступление на Сталиногорском направлении. 4 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/55/images/small/920e38f07deca0cb17fcda75674386a0104d47c8.jpg?1601112232",
    "record": "https://docs.historyrussia.org/ru/nodes/189223"
  },
  "milestone-48": {
    "type": "scan",
    "title": "Доклад командующего войсками Западного фронта Верховному Главнокомандующему об итогах контрнаступления фронта с 6 по 10 декабря. 12 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/75/images/small/97e7b194b7ab1c7bc3202aa1fda65e475279d900.jpg?1601112324",
    "record": "https://docs.historyrussia.org/ru/nodes/189234"
  },
  "event-27": {
    "type": "scan",
    "title": "Директива штаба Западного фронта командующему 20-й армией о переходе в наступление на Солнечногорском направлении. 2 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/50/images/small/5d7fcf3c0eb9649bf59ad143d2c7e1ddcc72c722.jpg?1601112209",
    "record": "https://docs.historyrussia.org/ru/nodes/189220"
  },
  "milestone-50": {
    "type": "scan",
    "title": "Директива командующего войсками Западного фронта 20, 16 и 5-й армиям о переходе в наступление на Истринском направлении. 4 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/56/images/small/e33ad1a9e122f3e54e54095754dd5a15e6712928.jpg?1601112237",
    "record": "https://docs.historyrussia.org/ru/nodes/189224"
  },
  "event-29": {
    "type": "scan",
    "title": "Директива Ставки ВГК командующему войсками Западного фронта о задачах 30-й и 1-й ударной армий по разгрому Клинской группировки противника. 13 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/78/images/small/ae1a63b6d6ef62abcbd127661d70332c40f69bf4.jpg?1601112337",
    "record": "https://docs.historyrussia.org/ru/nodes/189236"
  },
  "milestone-52": {
    "type": "scan",
    "title": "Донесение командующего 30-й армией командующему войсками Западного фронта о ходе наступления армии на Клинском направлении. 16 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/94/images/small/8057488656a91bee6ac059531cdaafda61166374.jpg?1601112417",
    "record": "https://docs.historyrussia.org/ru/nodes/189245"
  },
  "milestone-53": {
    "type": "scan",
    "title": "Директива Ставки ВГК командующему войсками Калининского фронта о задачах 31-й армии по разгрому Калининской группировки противника. 13 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/707/80/images/small/1711cbf71e2f0c8dfc9aaedc6fd223c0048ba33b.jpg?1601112347",
    "record": "https://docs.historyrussia.org/ru/nodes/189237"
  },
  "event-31": {
    "type": "scan",
    "title": "Доклад командующего войсками Западного фронта Верховному Главнокомандующему о результатах наступления войск фронта во второй половине декабря и овладении г. Калуга. 31 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/708/10/images/small/03fae2f74a34d027225e6b2fa34abf1855c32a86.jpg?1601112490",
    "record": "https://docs.historyrussia.org/ru/nodes/189254"
  },
  "event-33": {
    "type": "scan",
    "title": "Приказ об овладении Боровском, Балабановом и Малоярославцем",
    "src": "https://docs.historyrussia.org/system/pages/009/990/81/images/small/810c234aace7412fd824b0215c6cac2ece316a80.jpg?1629891534",
    "record": "https://docs.historyrussia.org/ru/nodes/274053"
  },
  "event-30": {
    "type": "scan",
    "title": "Боевое донесение об освобождении Волоколамска",
    "src": "https://docs.historyrussia.org/system/pages/009/341/57/images/small/02a41d7528aee616f4f06828240e4cf0f9469759.jpg?1620290313",
    "record": "https://docs.historyrussia.org/ru/nodes/259185"
  },
  "milestone-56": {
    "type": "scan",
    "title": "Доклад командующего войсками Западного фронта Верховному Главнокомандующему о результатах наступления войск фронта во второй половине декабря и овладении г. Калуга. 31 декабря 1941 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/708/10/images/small/03fae2f74a34d027225e6b2fa34abf1855c32a86.jpg?1601112490",
    "record": "https://docs.historyrussia.org/ru/nodes/189254"
  },
  "milestone-58": {
    "type": "scan",
    "title": "Разгром немцев под Боровском",
    "src": "https://docs.historyrussia.org/system/pages/010/931/41/images/small/1693c4f982b7bcfda42df248c794cc196476f4cc.jpg?1644498635",
    "record": "https://docs.historyrussia.org/ru/nodes/298537"
  },
  "event-35": {
    "type": "scan",
    "title": "Боевой приказ командующего войсками Калининского фронта о развитии наступления с целью окружения и уничтожения Ржевско-Вяземской группировки противника. 8 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/708/61/images/small/4e9b31655ab837d280779c41c5b2fe79ac7bd896.jpg?1601112737",
    "record": "https://docs.historyrussia.org/ru/nodes/189288"
  },
  "milestone-59": {
    "type": "scan",
    "title": "Боевое донесение командования 3-й ударной армии командующему войсками Северо-Западного фронта о переходе в наступление. 9 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/708/67/images/small/d362fa8ca7122a602fb3f8e258b20a19a72d4a09.jpg?1601112765",
    "record": "https://docs.historyrussia.org/ru/nodes/189292"
  },
  "milestone-61": {
    "type": "scan",
    "title": "Донесение штаба 4-й армии в штаб группы армий «Центр» о положении войск в районе Медыни. 12 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/710/65/images/small/6007a32536e5ac2500cd00e3dfbca7462c2349a8.jpg?1601113674",
    "record": "https://docs.historyrussia.org/ru/nodes/189394"
  },
  "event-37": {
    "type": "scan",
    "title": "Приказ Военного совета Западного фронта командующему 33-й армией на наступление с целью выхода в тыл Вяземской группировки противника. 17 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/708/94/images/small/de1050ebd6a9f4b48bb67f039a1fe81065f4bb94.jpg?1601112892",
    "record": "https://docs.historyrussia.org/ru/nodes/189310"
  },
  "event-38": {
    "type": "scan",
    "title": "Боевой приказ штаба 4-го воздушно-десантного корпуса на десантирование. Калуга, 26 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/709/30/images/small/0ef04949f1be6648e5749cd28dfa763ecc8ff32c.jpg?1601113055",
    "record": "https://docs.historyrussia.org/ru/nodes/189324"
  },
  "milestone-62": {
    "type": "scan",
    "title": "Приказ о благодарности 160-й стрелковой дивизии за освобождение Вереи",
    "src": "https://docs.historyrussia.org/system/pages/010/931/81/images/small/ca281f6ecb16bf107dc0de5b47632e5351a80027.jpg?1644498914",
    "record": "https://docs.historyrussia.org/ru/nodes/298545"
  },
  "milestone-63": {
    "type": "scan",
    "title": "Директива командующего войсками Западного фронта 20, 16 и 5-й армиям на преследование и завершение разгрома Гжатско-Можайской группировки противника. 20 января 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/709/03/images/small/8094ed3ee01810e825a8c4e69344f676785d1ffe.jpg?1601112934",
    "record": "https://docs.historyrussia.org/ru/nodes/189315"
  },
  "milestone-64": {
    "type": "scan",
    "title": "Донесение 33-й армии об обстановке у Вязьмы, 4 февраля",
    "src": "https://docs.historyrussia.org/system/pages/009/083/65/images/small/70f32b56a96948c87ecede87a826bbc9016eaaf4.jpg?1617127519",
    "record": "https://docs.historyrussia.org/ru/nodes/253953"
  },
  "milestone-65": {
    "type": "scan",
    "title": "Сводка 49-й армии об освобождении Юхнова",
    "src": "https://docs.historyrussia.org/system/pages/010/983/79/images/small/b6a738c8d7bee1121785c98e18d5c0ca45b308fa.jpg?1644842026",
    "record": "https://docs.historyrussia.org/ru/nodes/300396"
  },
  "event-40": {
    "type": "scan",
    "title": "Директива командующего войсками Западного фронта командующим 33, 43 и 49-й армиями и командующему ВВС фронта о способах действий с целью обеспечить соединение группы М. Г. Ефремова с главными силами 43-й и 49-й армий. 11 апреля 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/710/47/images/small/459b8e148cefe8a382ea692b4d6a20992a657156.jpg?1601113593",
    "record": "https://docs.historyrussia.org/ru/nodes/189388"
  },
  "event-41": {
    "type": "scan",
    "title": "Доклад командующего войсками Западного фронта Верховному Главнокомандующему об обстановке в полосе фронта и действиях соединений 43-й армии с целью обеспечить выход из окружения группы М. Г. Ефремова. 18 апреля 1942 г.",
    "src": "https://docs.historyrussia.org/system/pages/006/710/54/images/small/529bfe3af738f3f05d6ab47d06897fc8d41c29d2.jpg?1601113625",
    "record": "https://docs.historyrussia.org/ru/nodes/189392"
  }
};
