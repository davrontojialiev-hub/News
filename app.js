(() => {
  'use strict';

  const STORAGE_KEY = 'pulse24.v1';
  const MAX_ITEMS = 500;
  const PROXY = 'https://api.allorigins.win/raw?url=';
  const FEEDS = [
    { name: 'Lenta.ru', url: 'https://lenta.ru/rss/news' },
    { name: 'BBC Russian', url: 'https://feeds.bbci.co.uk/russian/rss.xml' }
  ];

  const CATS = {
    world:   { name: 'Мир',        color: '#4D9FFF', cls: 'cat-world' },
    sport:   { name: 'Спорт',      color: '#3DF08C', cls: 'cat-sport' },
    music:   { name: 'Музыка',     color: '#FF4FD8', cls: 'cat-music' },
    tech:    { name: 'Технологии', color: '#29D3E8', cls: 'cat-tech' },
    science: { name: 'Наука',      color: '#B07CFF', cls: 'cat-science' },
    culture: { name: 'Культура',   color: '#FFC24D', cls: 'cat-culture' },
    economy: { name: 'Экономика',  color: '#FF8A3D', cls: 'cat-economy' },
    space:   { name: 'Космос',     color: '#8B93FF', cls: 'cat-space' }
  };

  const CAT_RULES = [
    ['sport',   /спорт|матч|турнир|олимп|футбол|хоккей|теннис|чемпионат|гол|лига|тренер/i],
    ['music',   /музык|альбом|концерт|песн|певец|певиц|симфон|оркестр|джаз|рэп/i],
    ['space',   /космос|космонавт|лун[аыуе]|марс|спутник|ракет|орбит|астероид|телескоп/i],
    ['science', /наук|учёны|учены|исследов|вакцин|физик|биолог|генетик|нейро|экзопланет/i],
    ['tech',    /технол|нейросет|смартфон|чип|процессор|софт|приложен|кибер|гаджет|браузер|разработ/i],
    ['economy', /эконом|рубл|доллар|бирж|ставк|инфляц|рынок|рынк|банк|акци|инвестиц|экспорт/i],
    ['culture', /культур|театр|кино|фильм|выставк|музе|книг|фестивал|художник|спектакл/i]
  ];

  const GEN_SRC = {
    world: 'Мировой вестник',
    sport: 'Арена-Спорт',
    music: 'Звуковая волна',
    tech: 'ТехноКурьер',
    science: 'Наука сегодня',
    culture: 'Культурный слой',
    economy: 'Биржевой пульс',
    space: 'Орбита-Инфо'
  };

  const GEN = {
    world: [
      { t: 'Прибрежные города северного альянса согласовали общий стандарт защиты портов от штормов', s: 'Программа рассчитана на шесть лет и объединяет 14 морских терминалов.' },
      { t: 'Международный консорциум открыл свободный реестр маршрутов для гуманитарной логистики', s: 'Цифровая карта обновляется каждые два часа и помогает координировать поставки.' },
      { t: 'Три горных региона запустили единую систему раннего оповещения о паводках', s: 'Датчики уровня воды передают данные по автономному радиоканалу без сотовой связи.' }
    ],
    sport: [
      { t: 'Велогонка «Золотой перевал» завершилась фотофинишем с разрывом в две сотые секунды', s: 'Победитель определился только после покадрового разбора на финишной черте.' },
      { t: 'Молодёжная сборная по хоккею отыграла три шайбы в третьем периоде выставочного матча', s: 'Решающий бросок в большинстве состоялся за сорок секунд до сирены.' },
      { t: 'Легкоатлетическая лига утвердила новую систему квалификации на зимний чемпионат', s: 'Спортсмены смогут набирать рейтинговые очки на шести континентальных стартах.' }
    ],
    music: [
      { t: 'Камерный ансамбль «Стеклянный мост» записал цикл пьес для препарированного рояля', s: 'Пластинка выйдет ограниченным тиражом на прозрачном виниле и в цифровом формате.' },
      { t: 'Независимый лейбл открыл архив редких магнитофонных записей конца прошлого века', s: 'Оцифровано более двухсот часов концертных выступлений с подробными аннотациями.' },
      { t: 'Акустический фестиваль в старом депо собрал двенадцать электронных и хоровых коллективов', s: 'Для каждого выступления инженеры выстроили отдельную пространственную схему звука.' }
    ],
    tech: [
      { t: 'Представлен компактный компилятор WebAssembly с нулевой зависимостью от рантайма', s: 'Размер выходного модуля сократился вдвое при сохранении полной скорости исполнения.' },
      { t: 'Разработчики открыли протокол локальной синхронизации заметок без облачных серверов', s: 'Устройства обмениваются зашифрованными дельтами напрямую через домашнюю сеть.' },
      { t: 'Новый контроллер питания для ноутбуков снизил фоновый расход батареи в режиме сна на 40%', s: 'Прошивка уже тестируется на серийных платах и не требует замены аккумулятора.' }
    ],
    science: [
      { t: 'Глубоководный аппарат обнаружил колонию светящихся губок на глубине четырёх километров', s: 'Биологи зафиксировали необычный фермент, работающий при экстремальном давлении.' },
      { t: 'Химики синтезировали пористый кристалл для улавливания влаги из сухого пустынного воздуха', s: 'Материал регенерируется при обычном солнечном нагреве без электрических насосов.' },
      { t: 'Палеонтологи восстановили по микрослоям эмали сезонный рацион древних травоядных', s: 'Анализ показал, что стада меняли пастбища каждые три месяца вслед за дождями.' }
    ],
    culture: [
      { t: 'Реставраторы вернули первоначальную роспись куполу бывшей городской обсерватории', s: 'Под тремя слоями поздней краски сохранилась карта созвездий девятнадцатого века.' },
      { t: 'Киноархив опубликовал программу показов отреставрированной немой хроники с живым тапёром', s: 'Зрители увидят редкие городские панорамы, считавшиеся утерянными полвека.' },
      { t: 'Книжная ярмарка независимых издательств впервые заняла два этажа речного вокзала', s: 'Свои новинки привезли сорок небольших редакций и мастерских ручной печати.' }
    ],
    economy: [
      { t: 'Региональные железнодорожные операторы перешли на единый электронный коносамент', s: 'Оформление транзитных грузов на стыковых станциях ускорилось в три раза.' },
      { t: 'Индекс промышленной автоматизации показал рост заказов на модульные сборочные линии', s: 'Средние предприятия активнее инвестируют в перенастраиваемую робототехнику.' },
      { t: 'Портовые терминалы расширили ночные окна приёма контейнеров для разгрузки магистралей', s: 'Гибкий тариф позволил снизить дневные очереди автотранспорта на четверть.' }
    ],
    space: [
      { t: 'Автоматический буксир успешно перевёл отработавший метеоспутник на орбиту захоронения', s: 'Операция заняла шесть часов и прошла полностью по автономному сценарию сближения.' },
      { t: 'Инфракрасный телескоп зафиксировал водяной пар в атмосфере далёкой каменистой планеты', s: 'Спектральный сигнал подтвердился в трёх независимых сериях наблюдений.' },
      { t: 'Испытательный стенд ионного двигателя отработал пять тысяч часов без деградации сопла', s: 'Тяга оставалась стабильной на всём протяжении ресурсного марафона.' }
    ]
  };

  const DEFAULT_F = { cat: 'all', q: '', time: 'all', imp: 'all', unread: false, fav: false, sort: 'new' };

  const DEFAULT_VIEWS = () => ([
    { id: 'v-urgent', name: 'Срочные • сутки', f: { ...DEFAULT_F, time: '24h', imp: 'breaking' } },
    { id: 'v-fav',    name: 'Избранное',       f: { ...DEFAULT_F, fav: true } },
    { id: 'v-unread', name: 'Непрочитанное',   f: { ...DEFAULT_F, unread: true } }
  ]);

  const DEMO_SEED = [
    { m: 8, cat: 'tech', imp: 'breaking', src: 'ТехноКурьер',
      t: 'Открытый браузерный движок полностью переведён на Rust: релиз 1.0 уже доступен',
      s: 'Команда из 400 контрибьюторов завершила пятилетнюю миграцию. Первые сборки показывают на 30% меньше сбоев памяти.',
      b: 'Релиз 1.0 стал финальной точкой миграции: последние модули на C++ переписаны за квартал до срока.\n\nДоля ошибок памяти упала на 30%, холодный старт ускорился на 18%. Мейнтейнеры приглашают тестировать сборки на встраиваемых устройствах.',
      tags: ['rust', 'опенсорс', 'браузеры'] },
    { m: 12, cat: 'world', imp: 'breaking', src: 'Мировой вестник',
      t: 'Двенадцать стран северного коридора подписали пакт о единой цифровой таможне',
      s: 'Единый реестр деклараций сократит простои на сухопутных переходах вдвое уже к началу лета.',
      b: 'Соглашение унифицирует форматы транспортных накладных и фитосанитарных сертификатов без бумажного дублирования.\n\nПилотный запуск на четырёх пограничных пунктах показал сокращение оформления фуры с пяти часов до сорока минут.',
      tags: ['логистика', 'соглашение', 'граница'] },
    { m: 18, cat: 'economy', imp: 'high', src: 'Биржевой пульс',
      t: 'Аналитики зафиксировали рекордный приток инвестиций в локальные дата-центры',
      s: 'За год объём вложений в вычислительные мощности вырос на 42% на фоне спроса на периферийные вычисления.',
      b: 'Основной прирост пришёлся на модульные площадки мощностью от пяти до двадцати мегаватт рядом с промышленными узлами.\n\nЭксперты отмечают снижение стоимости аренды стоек за счёт перехода на замкнутое жидкостное охлаждение.',
      tags: ['инвестиции', 'инфраструктура', 'цод'] },
    { m: 28, cat: 'sport', imp: 'breaking', src: 'Арена-Спорт',
      t: 'Финал Кубка континента: гол на 94-й минуте принёс «Северным волкам» титул',
      s: '«Прибрежный союз» вёл в счёте до компенсированного времени, но стандарт и навес решили всё. Первый трофей клуба за 17 лет.',
      b: 'Решающая атака началась с перехвата на своей половине: три паса — и мяч в сетке.\n\nТренер посвятил трофей академии: восемь игроков финального состава — её воспитанники.',
      tags: ['футбол', 'финал', 'кубок'] },
    { m: 40, cat: 'music', imp: 'high', src: 'Звуковая волна',
      t: 'Синт-волновый дуэт «Неон-12» выпустил альбом без единого живого инструмента',
      s: 'Все 11 треков собраны из синтезированных тембров и полевых записей города.',
      b: 'Даже «перкуссия» — обработанные звуки эскалаторов и светофоров.\n\nАльбом вышел с открытыми стемами: ремиксы разрешены при указании авторства.',
      tags: ['синтвейв', 'альбом', 'электроника'], fav: true },
    { m: 55, cat: 'science', imp: 'high', src: 'Наука сегодня',
      t: 'Биологи расшифровали механизм регенерации плавников у глубоководных рыб',
      s: 'Ключевую роль играет каскад из четырёх генов, активирующийся в первые шесть часов после травмы.',
      b: 'Исследователи проследили деление клеток с помощью флуоресцентной микроскопии в реальном времени.\n\nПонимание этого сигнала поможет в работах по восстановлению хрящевой ткани без рубцов.',
      tags: ['генетика', 'биология', 'исследование'] },
    { m: 60, cat: 'space', imp: 'high', src: 'Орбита-Инфо',
      t: 'Тяжёлая ракета «Альтаир-4» вывела на орбиту сразу три телекоммуникационных аппарата',
      s: 'Первая ступень совершила мягкую посадку на морскую платформу через девять минут после старта.',
      b: 'Спутники займут рабочие точки на геопереходной орбите в течение ближайших двух недель.\n\nПовторное использование ступени уже седьмой раз подряд подтвердило ресурс теплозащиты.',
      tags: ['ракета', 'орбита', 'запуск'] },
    { m: 70, cat: 'culture', imp: 'normal', src: 'Культурный слой',
      t: 'В старом трамвайном парке открылась выставка кинетических скульптур из вторсырья',
      s: 'Двадцать мастеров собрали движущиеся инсталляции из деталей списанных вагонов и часов.',
      b: 'Экспозиция работает в полумраке: каждая конструкция подсвечена узким лучом и реагирует на шаги зрителей.\n\nОрганизаторы подготовили бесплатные вечерние мастер-классы по простой механике для подростков.',
      tags: ['выставка', 'скульптура', 'арт'] },
    { m: 95, cat: 'tech', imp: 'high', src: 'ТехноКурьер',
      t: 'Новый открытый кодек сжимает 4K-видео на четверть эффективнее без потери деталей',
      s: 'Декодер уже интегрирован в тестовые сборки двух популярных медиаплееров.',
      b: 'Алгоритм лучше сохраняет мелкое зерно и тонкие градиенты в тёмных сценах ночной съёмки.\n\nПри этом нагрузка на мобильный процессор при воспроизведении выросла менее чем на три процента.',
      tags: ['видео', 'кодек', 'опенсорс'] },
    { m: 120, cat: 'world', imp: 'normal', src: 'Мировой вестник',
      t: 'Островной энергоузел полностью перешёл на приливные турбины и накопители',
      s: 'Станция в проливе обеспечивает электричеством сорок тысяч домов без резервных дизелей.',
      b: 'Подводные роторы вращаются медленно и безопасны для морской фауны, подтвердил годичный мониторинг.\n\nИзбыток энергии в пик течения закачивается в литий-железо-фосфатные блоки на берегу.',
      tags: ['энергетика', 'экология', 'остров'] },
    { m: 130, cat: 'sport', imp: 'high', src: 'Арена-Спорт',
      t: 'Теннисистка Кира Соколова обыграла первую ракетку тура в трёхсетовом марафоне',
      s: 'Встреча длилась почти три часа и завершилась тай-брейком в решающей партии.',
      b: 'Соколова отыграла два матчбола на чужой подаче благодаря серии точных укороченных ударов.\n\nВ полуфинале турнира её ждёт встреча с победительницей вечерней сессии.',
      tags: ['теннис', 'турнир', 'матч'] },
    { m: 180, cat: 'music', imp: 'normal', src: 'Звуковая волна',
      t: 'Камерный оркестр «Резонанс» проведёт серию ночных концертов в планетарии',
      s: 'Программа объединит минималистичную классику и живые проекции звёздного неба.',
      b: 'Зрители разместятся в откидных креслах под куполом, а акустику настроят под круговое звучание.\n\nПервые четыре сеанса раскупили за сутки, добавлены дополнительные даты.',
      tags: ['оркестр', 'концерт', 'классика'] },
    { m: 200, cat: 'economy', imp: 'normal', src: 'Биржевой пульс',
      t: 'Средний срок доставки посылок между региональными хабами сократился до 18 часов',
      s: 'Логистические компании обновили ночные графики сортировочных центров.',
      b: 'Автоматические конвейеры с оптическим распознаванием адресов уменьшили долю ручной переборки.\n\nБизнес отмечает, что предсказуемость сроков снизила возвраты в электронной торговле.',
      tags: ['доставка', 'рынок', 'логистика'] },
    { m: 240, cat: 'science', imp: 'high', src: 'Наука сегодня',
      t: 'Физики охладили оптический резонатор до рекордно низкого уровня тепловых шумов',
      s: 'Это повысит точность атомных часов и лазерных интерферометров нового поколения.',
      b: 'Кристаллическое зеркало изолировали от вибраций с помощью многоступенчатой магнитной подвески.\n\nМетодика не требует жидкого гелия и подходит для компактных лабораторных установок.',
      tags: ['физика', 'оптика', 'точность'], fav: true },
    { m: 300, cat: 'tech', imp: 'normal', src: 'ТехноКурьер',
      t: 'Вышел минималистичный текстовый редактор с поддержкой локальных нейромоделей',
      s: 'Проверка стиля и автодополнение работают полностью офлайн на встроенной графике.',
      b: 'Приложение занимает меньше сорока мегабайт и запускается мгновенно даже на старых машинах.\n\nВсе черновики хранятся в обычных markdown-файлах без привязки к проприетарным форматам.',
      tags: ['софт', 'редактор', 'офлайн'] },
    { m: 320, cat: 'culture', imp: 'normal', src: 'Культурный слой',
      t: 'Театр на набережной поставил спектакль-променад по забытым городским хроникам',
      s: 'Зрители в наушниках проходят маршрут через пять дворов и старую пристань.',
      b: 'Актёры появляются среди обычных прохожих, стирается граница между сценой и улицей.\n\nАудиодорожка сочетает живые голоса, архивные шумы и оригинальный саундтрек.',
      tags: ['театр', 'спектакль', 'город'] },
    { m: 380, cat: 'world', imp: 'normal', src: 'Мировой вестник',
      t: 'Муниципалитеты запустили программу озеленения крыш общественных зданий',
      s: 'Покрытие из неприхотливого мха снижает летний нагрев помещений на четыре градуса.',
      b: 'Первыми участниками стали двенадцать школ и три городские библиотеки.\n\nРастительный слой также задерживает до половины ливневых осадков, разгружая стоки.',
      tags: ['город', 'климат', 'архитектура'] },
    { m: 420, cat: 'sport', imp: 'normal', src: 'Арена-Спорт',
      t: 'Баскетбольный клуб «Гранитный щит» подписал контракт с лучшим снайпером лиги',
      s: 'Соглашение рассчитано на два сезона с опцией продления по итогам плей-офф.',
      b: 'Игрок реализовал 44% трёхочковых бросков в минувшем регулярном чемпионате.\n\nГлавный тренер рассчитывает усилить позиционное нападение и игру на периметре.',
      tags: ['баскетбол', 'трансфер', 'лига'] },
    { m: 480, cat: 'space', imp: 'normal', src: 'Орбита-Инфо',
      t: 'Зонд передал снимки обратного полюса Луны с разрешением 30 сантиметров',
      s: 'На кадрах различимы валуны у края кратера — будущей площадки полярной базы.',
      b: 'Серия из 400 снимков открыта в публичном архиве миссии.\n\nДва гребня получают солнце 86% лунного года — удобные точки для панелей.',
      tags: ['луна', 'зонд', 'съёмка'], fav: true },
    { m: 540, cat: 'music', imp: 'normal', src: 'Звуковая волна',
      t: 'Фестиваль «Тёплый винил» объединил тридцать независимых мастеринговых студий',
      s: 'Посетители смогли сравнить звучание одних и тех же мастер-лент на разной акустике.',
      b: 'Отдельный зал посвятили ремонту винтажных проигрывателей и балансировке тонармов.\n\nИтогом встречи стал общий сборник живых импровизаций, записанный за один вечер.',
      tags: ['винил', 'фестиваль', 'звук'] },
    { m: 1200, cat: 'economy', imp: 'normal', src: 'Биржевой пульс',
      t: 'Производители модульного жилья отчитались о росте спроса на загородные дома',
      s: 'Сборка типового каркаса на участке занимает пять дней вместо нескольких месяцев.',
      b: 'Покупателей привлекает фиксированная смета и готовая заводская теплоизоляция.\n\nБанки адаптировали ипотечные программы под быстровозводимые конструкции.',
      tags: ['строительство', 'рынок', 'ипотека'] },
    { m: 1320, cat: 'tech', imp: 'normal', src: 'ТехноКурьер',
      t: 'Инженеры представили механическую клавиатуру с солнечной подпиткой от монитора',
      s: 'Тонкая фотопанель улавливает свет экрана и продлевает автономность до полугода.',
      b: 'Корпус выполнен из фрезерованного алюминия, а переключатели легко меняются без пайки.\n\nПодключение поддерживается как по кабелю, так и через три беспроводных профиля.',
      tags: ['гаджеты', 'железо', 'клавиатура'] },
    { m: 1440, cat: 'science', imp: 'normal', src: 'Наука сегодня',
      t: 'Метеорологи уточнили модель образования серебристых облаков в высоких широтах',
      s: 'Анализ спутниковых данных за десять лет выявил связь с колебаниями влажности в мезосфере.',
      b: 'Тонкие ледяные кристаллы формируются на высоте около восьмидесяти километров на пылевых ядрах.\n\nОбновлённый алгоритм позволяет точнее прогнозировать яркие ночные появления облаков.',
      tags: ['атмосфера', 'наука', 'климат'] },
    { m: 1560, cat: 'culture', imp: 'normal', src: 'Культурный слой',
      t: 'Городская библиотека оцифровала две тысячи редких афиш начала двадцатого века',
      s: 'Коллекция доступна в высоком разрешении с поиском по художникам и типографиям.',
      b: 'Среди находок — ранние конструктивистские плакаты и программы любительских театров.\n\nКаждый лист сопровождается краткой исторической справкой от хранителей фонда.',
      tags: ['архив', 'дизайн', 'история'], read: true },
    { m: 1680, cat: 'world', imp: 'normal', src: 'Мировой вестник',
      t: 'Скоростной паром на водородных топливных элементах вышел на регулярный маршрут',
      s: 'Судно перевозит до ста пятидесяти пассажиров между тремя бухтами без выхлопа.',
      b: 'Заправка баллонов на причале занимает пятнадцать минут и полностью автоматизирована.\n\nУровень шума в пассажирском салоне сопоставим с тихим пригородным электропоездом.',
      tags: ['транспорт', 'водород', 'судоходство'], read: true },
    { m: 1800, cat: 'sport', imp: 'normal', src: 'Арена-Спорт',
      t: 'Шахматный супертурнир в Ветрогорске завершился победой юного гроссмейстера',
      s: 'Девятнадцатилетний участник прошёл дистанцию в девять туров без единого поражения.',
      b: 'В решающей партии он пожертвовал качество за долгосрочную инициативу на ферзевом фланге.\n\nЭта победа вывела его в первую десятку мирового рейтинга по классическим шахматам.',
      tags: ['шахматы', 'турнир', 'рейтинг'], read: true },
    { m: 1920, cat: 'music', imp: 'normal', src: 'Звуковая волна',
      t: 'Группа «Северный трамвай» анонсировала акустический тур по малым залам',
      s: 'Музыканты откажутся от фонограмм и сыграют редкие песни в камерных аранжировках.',
      b: 'В каждом городе к составу присоединятся местные струнные квартеты.\n\nЧасть билетов передадут студентам музыкальных училищ и волонтёрам.',
      tags: ['тур', 'акустика', 'концерт'] },
    { m: 2160, cat: 'space', imp: 'normal', src: 'Орбита-Инфо',
      t: 'Астрономы открыли двойной астероид с необычно вытянутой орбитой за Марсом',
      s: 'Меньший спутник совершает полный оборот вокруг основного тела за шестнадцать часов.',
      b: 'Наблюдения с трёх наземных обсерваторий помогли точно оценить плотность и форму обоих объектов.\n\nУчёные полагают, что пара образовалась после недавнего гравитационного сближения.',
      tags: ['астероид', 'астрономия', 'орбита'], read: true }
  ];

  // Полифилл Promise.any
  const promiseAny = Promise.any ? (arr) => Promise.any(arr) : (arr) => new Promise((resolve, reject) => {
    const list = Array.from(arr);
    if (!list.length) { reject(new Error('Empty')); return; }
    let left = list.length;
    const errs = [];
    list.forEach((p, idx) => {
      Promise.resolve(p).then(resolve, (e) => {
        errs[idx] = e;
        if (--left === 0) reject(errs);
      });
    });
  });

  // Утилиты
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

  const trunc = (s, n) => {
    const str = String(s || '').trim();
    return str.length > n ? str.slice(0, n - 1).trimEnd() + '…' : str;
  };

  const normT = (t) => String(t || '')
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]/gi, '')
    .slice(0, 90);

  const hl = (text, q) => {
    const t = String(text || '');
    if (!q) return esc(t);
    const parts = t.split(new RegExp('(' + escRe(q) + ')', 'ig'));
    return parts.map((p, i) => (i % 2 ? '<mark>' + esc(p) + '</mark>' : esc(p))).join('');
  };

  const absFmt = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
  const dateFmt = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short', day: 'numeric', month: 'short'
  });

  const rel = (ts) => {
    const d = Math.max(0, Date.now() - ts);
    if (d < 60e3) return 'только что';
    if (d < 36e5) return Math.floor(d / 60e3) + ' мин назад';
    if (d < 864e5) return Math.floor(d / 36e5) + ' ч назад';
    return Math.floor(d / 864e5) + ' дн назад';
  };

  const abs = (ts) => absFmt.format(new Date(ts));

  const fmtHHMM = (ts) => {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  const originLabel = (item) => {
    if (item.manual) return 'Ручная запись';
    if (item.auto && !item.demo) return 'Авто • RSS';
    if (item.auto && item.demo) return 'Авто • демо';
    return 'Демо-архив';
  };

  const classifyCat = (text) => {
    for (const [cat, re] of CAT_RULES) {
      if (re.test(text)) return cat;
    }
    return 'world';
  };

  // DOM-ссылки
  const $ = (id) => document.getElementById(id);
  const el = {
    liveDot: $('liveDot'), modeText: $('modeText'), clockDate: $('clockDate'), clock: $('clock'),
    navFeed: $('navFeed'), soundBtn: $('soundBtn'), soundIco: $('soundIco'), addBtn: $('addBtn'),
    ticker: $('ticker'), tickerLabel: $('tickerLabel'), tickerTrack: $('tickerTrack'),
    sidebar: $('sidebar'), sideClose: $('sideClose'), catList: $('catList'), timeSel: $('timeSel'),
    spark: $('spark'), sparkPeak: $('sparkPeak'),
    viewList: $('viewList'), viewSaveRow: $('viewSaveRow'), viewName: $('viewName'),
    viewOk: $('viewOk'), viewCancel: $('viewCancel'), saveViewBtn: $('saveViewBtn'),
    autoDot: $('autoDot'), autoText: $('autoText'), autoToggle: $('autoToggle'),
    intervalSel: $('intervalSel'), refreshBtn: $('refreshBtn'), refreshIco: $('refreshIco'),
    lastSync: $('lastSync'), exportBtn: $('exportBtn'), resetBtn: $('resetBtn'),
    feed: $('feed'), frontpage: $('frontpage'), lead: $('lead'), brief: $('brief'),
    stats: $('stats'), stTotal: $('stTotal'), stHour: $('stHour'), stUnread: $('stUnread'), stFav: $('stFav'),
    search: $('search'), searchClear: $('searchClear'), sortSel: $('sortSel'), impSel: $('impSel'),
    unreadChip: $('unreadChip'), favChip: $('favChip'), densityBtn: $('densityBtn'),
    bulkBtn: $('bulkBtn'), filtersBtn: $('filtersBtn'), fbadge: $('fbadge'),
    resultCount: $('resultCount'), resetFilters: $('resetFilters'), manualHint: $('manualHint'),
    list: $('list'), empty: $('empty'), emptyTitle: $('emptyTitle'), emptyText: $('emptyText'),
    emptyReset: $('emptyReset'), emptySeed: $('emptySeed'), emptyAdd: $('emptyAdd'),
    newPill: $('newPill'), newPillCount: $('newPillCount'),
    bulkbar: $('bulkbar'), selAll: $('selAll'), bbCount: $('bbCount'),
    bbRead: $('bbRead'), bbFav: $('bbFav'), bbExport: $('bbExport'), bbDelete: $('bbDelete'), bbExit: $('bbExit'),
    scrim: $('scrim'), toasts: $('toasts'),
    detail: $('detail'), detailClose: $('detailClose'), detailContent: $('detailContent'),
    formDrawer: $('formDrawer'), formTitle: $('formTitle'), formClose: $('formClose'), newsForm: $('newsForm'),
    fTitle: $('fTitle'), fTitleCount: $('fTitleCount'), fCat: $('fCat'),
    fSum: $('fSum'), fSumCount: $('fSumCount'), fBody: $('fBody'), fSource: $('fSource'),
    fUrl: $('fUrl'), fTags: $('fTags'),
    eTitle: $('eTitle'), eCat: $('eCat'), eSum: $('eSum'), eUrl: $('eUrl'),
    formCancel: $('formCancel'), formSave: $('formSave')
  };

  // Состояние
  const state = {
    items: [],
    order: [],
    views: [],
    prefs: { sound: true, auto: true, interval: 60, density: 'cozy' },
    filters: { ...DEFAULT_F },
    ui: {
      bulk: false,
      selected: new Set(),
      busy: false,
      mode: 'idle',
      feedName: '',
      lastSync: null,
      newCount: 0,
      storageWarned: false,
      openDetailId: null,
      editId: null,
      prevLeadId: null,
      tickerSig: '',
      flashId: null,
      prevStats: { total: -1, hour: -1, unread: -1, fav: -1 }
    }
  };

  const genUsed = new Set();
  const focusStack = [];
  let autoTimer = null;
  let searchTimer = null;
  let dragId = null;
  let apiReady = false;

  function apiReq(method, url, body) {
    if (!apiReady) return Promise.resolve(null);
    const opts = { method, headers: {} };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(url, opts).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }

  // Звук (§10)
  let audioCtx = null;
  let masterGain = null;

  function initAudioOnce() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.14;
      masterGain.connect(audioCtx.destination);
    } catch (_) {
      audioCtx = null;
    }
  }
  document.addEventListener('pointerdown', initAudioOnce, { once: true, capture: true });

  function playTone(type, freq, startOffset, dur, vol = 1) {
    if (!audioCtx || !masterGain) return;
    const t0 = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function sound(kind) {
    if (!state.prefs.sound || !audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (kind === 'wire') {
      playTone('sine', 880, 0, 0.09);
      playTone('sine', 1318, 0.09, 0.14);
    } else if (kind === 'chord') {
      playTone('triangle', 523, 0, 0.22);
      playTone('triangle', 659, 0.06, 0.22);
      playTone('triangle', 784, 0.12, 0.22);
    } else if (kind === 'thud') {
      playTone('sine', 150, 0, 0.18);
      playTone('sine', 90, 0, 0.22);
    } else if (kind === 'tick') {
      playTone('square', 1900, 0, 0.04, 0.12);
    }
  }

  // Демо-данные
  function buildDemoItems() {
    const now = Date.now();
    return DEMO_SEED.map((d) => ({
      id: uid(),
      cat: d.cat,
      imp: d.imp,
      t: d.t,
      s: d.s,
      b: d.b,
      src: d.src,
      url: '',
      tags: [...d.tags],
      createdAt: now - d.m * 60e3,
      manual: false,
      auto: false,
      demo: true,
      read: Boolean(d.read),
      fav: Boolean(d.fav)
    }));
  }

  function sanitizeOrder() {
    const idSet = new Set(state.items.map((x) => x.id));
    const seen = new Set();
    const clean = [];
    for (const id of state.order) {
      if (idSet.has(id) && !seen.has(id)) {
        seen.add(id);
        clean.push(id);
      }
    }
    const missing = [];
    for (const it of state.items) {
      if (!seen.has(it.id)) missing.push(it.id);
    }
    state.order = missing.concat(clean);
  }

  function persist() {
    try {
      const payload = JSON.stringify({
        items: state.items,
        order: state.order,
        views: state.views,
        prefs: state.prefs
      });
      localStorage.setItem(STORAGE_KEY, payload);
    } catch (_) {
      if (!state.ui.storageWarned) {
        state.ui.storageWarned = true;
        toast('Не удалось сохранить локально — сделайте экспорт JSON', 'warn');
      }
    }
  }

  function load() {
    let loaded = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch (_) {
      loaded = null;
    }

    if (loaded && Array.isArray(loaded.items) && loaded.items.length > 0) {
      state.items = loaded.items;
      state.order = Array.isArray(loaded.order) ? loaded.order : [];
      state.views = Array.isArray(loaded.views) ? loaded.views : DEFAULT_VIEWS();
      if (loaded.prefs && typeof loaded.prefs === 'object') {
        state.prefs = { ...state.prefs, ...loaded.prefs };
      }
      sanitizeOrder();
    } else {
      state.items = buildDemoItems();
      state.order = state.items.map((x) => x.id);
      state.views = DEFAULT_VIEWS();
      persist();
    }
  }

  // Лимит 500 (§6.4)
  function enforceLimit() {
    while (state.items.length > MAX_ITEMS) {
      let oldestIdx = -1;
      let oldestTs = Infinity;
      for (let i = 0; i < state.items.length; i++) {
        const it = state.items[i];
        if (!it.manual && !it.fav && it.createdAt < oldestTs) {
          oldestTs = it.createdAt;
          oldestIdx = i;
        }
      }
      if (oldestIdx === -1) break;
      const [removed] = state.items.splice(oldestIdx, 1);
      state.order = state.order.filter((id) => id !== removed.id);
      state.ui.selected.delete(removed.id);
    }
  }

  // Тосты (§8.13)
  const TOAST_ICONS = {
    success: 'i-check',
    info: 'i-info',
    warn: 'i-alert',
    danger: 'i-trash'
  };

  function toast(msg, type = 'info', opts = {}) {
    const dur = opts.dur || 5200;
    while (el.toasts.children.length >= 4) {
      el.toasts.firstElementChild.remove();
    }

    const node = document.createElement('div');
    node.className = 'toast ' + type;

    const icoWrap = document.createElement('span');
    icoWrap.className = 'toast-ico';
    icoWrap.innerHTML = '<svg><use href="#' + (TOAST_ICONS[type] || 'i-info') + '"/></svg>';

    const msgEl = document.createElement('span');
    msgEl.className = 'toast-msg';
    msgEl.textContent = msg;

    node.append(icoWrap, msgEl);

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'toast-act';
      actBtn.textContent = opts.actionLabel;
      actBtn.addEventListener('click', () => {
        node.remove();
        opts.onAction();
      });
      node.appendChild(actBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-x';
    closeBtn.setAttribute('aria-label', 'Закрыть уведомление');
    closeBtn.innerHTML = '<svg><use href="#i-x"/></svg>';
    closeBtn.addEventListener('click', () => node.remove());

    const prog = document.createElement('div');
    prog.className = 'toast-prog';
    prog.style.animationDuration = dur + 'ms';
    prog.addEventListener('animationend', () => node.remove());

    node.append(closeBtn, prog);
    el.toasts.appendChild(node);
  }

  // Выборка и сортировка (§7.4)
  const IMP_WEIGHT = { breaking: 3, high: 2, normal: 1 };
  const TIME_MS = { '1h': 36e5, '24h': 864e5, '7d': 6048e5 };

  function getVisible() {
    const f = state.filters;
    const now = Date.now();
    const limitMs = TIME_MS[f.time] || 0;
    const q = f.q.trim().toLowerCase();

    const filtered = state.items.filter((it) => {
      if (f.cat !== 'all' && it.cat !== f.cat) return false;
      if (f.imp !== 'all' && it.imp !== f.imp) return false;
      if (f.unread && it.read) return false;
      if (f.fav && !it.fav) return false;
      if (limitMs && now - it.createdAt > limitMs) return false;
      if (q) {
        const hay = (it.t + ' ' + it.s + ' ' + it.src + ' ' + (it.tags || []).join(' ')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const orderIdx = new Map();
    if (f.sort === 'manual') {
      state.order.forEach((id, idx) => orderIdx.set(id, idx));
    }

    filtered.sort((a, b) => {
      if (f.sort === 'new') return b.createdAt - a.createdAt;
      if (f.sort === 'old') return a.createdAt - b.createdAt;
      if (f.sort === 'imp') {
        const dw = (IMP_WEIGHT[b.imp] || 1) - (IMP_WEIGHT[a.imp] || 1);
        return dw || (b.createdAt - a.createdAt);
      }
      if (f.sort === 'az') return a.t.localeCompare(b.t, 'ru');
      if (f.sort === 'manual') {
        const ia = orderIdx.has(a.id) ? orderIdx.get(a.id) : Infinity;
        const ib = orderIdx.has(b.id) ? orderIdx.get(b.id) : Infinity;
        return ia - ib;
      }
      return 0;
    });

    return filtered;
  }

  function applyVisibleOrder(newVisIds) {
    const visSet = new Set(newVisIds);
    const queue = [...newVisIds];
    state.order = state.order.map((id) => (visSet.has(id) ? queue.shift() : id));
    persist();
    apiReq('PUT', '/api/order', { order: state.order });
  }

  function countActiveFilters() {
    const f = state.filters;
    let c = 0;
    if (f.cat !== 'all') c++;
    if (f.time !== 'all') c++;
    if (f.imp !== 'all') c++;
    if (f.unread) c++;
    if (f.fav) c++;
    if (f.q.trim()) c++;
    return c;
  }

  function filterSig(f) {
    const x = f || DEFAULT_F;
    return [x.cat || 'all', String(x.q || '').trim(), x.time || 'all', x.imp || 'all', x.unread ? 1 : 0, x.fav ? 1 : 0, x.sort || 'new'].join('|');
  }

  // Undo (§7.6)
  function restoreMerge(snap) {
    const existing = new Set(state.items.map((x) => x.id));
    for (const it of snap.items) {
      if (!existing.has(it.id)) {
        state.items.push(it);
        existing.add(it.id);
      }
    }
    state.order = snap.order.filter((id) => existing.has(id));
    const inOrder = new Set(state.order);
    for (const it of state.items) {
      if (!inOrder.has(it.id)) {
        state.order.unshift(it.id);
        inOrder.add(it.id);
      }
    }
    persist();
    apiReq('POST', '/api/items/restore', snap);
    renderAll();
    toast('Восстановлено', 'success');
    sound('chord');
  }

  function replaceSnap(snap) {
    state.items = snap.items;
    state.order = snap.order;
    state.ui.selected.clear();
    persist();
    apiReq('POST', '/api/reset-demo', { items: state.items, order: state.order });
    renderAll();
    toast('Восстановлено', 'success');
    sound('chord');
  }

  // Рендер-функции (§8)
  function updateStatVal(node, val, key) {
    node.textContent = String(val);
    if (state.ui.prevStats[key] !== -1 && state.ui.prevStats[key] !== val) {
      node.classList.remove('bump');
      void node.offsetWidth;
      node.classList.add('bump');
    }
    state.ui.prevStats[key] = val;
  }

  function renderStats() {
    const now = Date.now();
    let hour = 0;
    let unread = 0;
    let fav = 0;
    for (const it of state.items) {
      if (now - it.createdAt <= 36e5) hour++;
      if (!it.read) unread++;
      if (it.fav) fav++;
    }
    updateStatVal(el.stTotal, state.items.length, 'total');
    updateStatVal(el.stHour, hour, 'hour');
    updateStatVal(el.stUnread, unread, 'unread');
    updateStatVal(el.stFav, fav, 'fav');
  }

  function renderCats() {
    const counts = {};
    for (const k of Object.keys(CATS)) counts[k] = 0;
    for (const it of state.items) {
      if (counts[it.cat] !== undefined) counts[it.cat]++;
    }
    const maxCat = Math.max(1, ...Object.values(counts));
    const active = state.filters.cat;

    let html = `<button class="cat-row${active === 'all' ? ' active' : ''}" type="button" data-cat="all">
      <span class="cat-dot"></span>
      <span class="cat-name">Все новости</span>
      <span class="cat-bar-bg"><span class="cat-bar" style="width:100%"></span></span>
      <span class="cat-cnt">${state.items.length}</span>
    </button>`;

    for (const [k, info] of Object.entries(CATS)) {
      const cnt = counts[k];
      const pct = Math.round((cnt / maxCat) * 100);
      html += `<button class="cat-row ${info.cls}${active === k ? ' active' : ''}" type="button" data-cat="${k}">
        <span class="cat-dot"></span>
        <span class="cat-name">${esc(info.name)}</span>
        <span class="cat-bar-bg"><span class="cat-bar" style="width:${pct}%"></span></span>
        <span class="cat-cnt">${cnt}</span>
      </button>`;
    }
    el.catList.innerHTML = html;
  }

  function renderSpark() {
    const buckets = new Array(24).fill(0);
    const now = Date.now();
    for (const it of state.items) {
      const ageH = Math.floor((now - it.createdAt) / 36e5);
      if (ageH >= 0 && ageH < 24) {
        buckets[23 - ageH]++;
      }
    }
    const peak = Math.max(0, ...buckets);
    const denom = Math.max(1, peak);
    el.sparkPeak.textContent = 'пик ' + peak + '/ч';

    let html = '';
    for (let i = 0; i < 24; i++) {
      const n = buckets[i];
      const hPct = Math.max(5, Math.round((n / denom) * 100));
      const hue1 = Math.round(225 + (i * 120) / 23);
      const hue2 = hue1 + 45;
      const hrsAgo = 23 - i;
      const lbl = hrsAgo === 0 ? 'текущий час' : hrsAgo + ' ч назад';
      html += `<div class="spark-bar" style="height:${hPct}%;background:linear-gradient(180deg,hsl(${hue2},88%,62%),hsl(${hue1},85%,56%))" title="${esc(lbl)}: ${n}"></div>`;
    }
    el.spark.innerHTML = html;
  }

  function renderViews() {
    if (!state.views.length) {
      el.viewList.innerHTML = '<p class="view-empty">Сохранённых видов пока нет.</p>';
      return;
    }
    const curSig = filterSig(state.filters);
    el.viewList.innerHTML = state.views.map((v) => {
      const active = filterSig(v.f) === curSig;
      return `<div class="view-row${active ? ' active' : ''}">
        <button class="view-apply" type="button" data-view="${esc(v.id)}">
          <svg><use href="#i-bookmark"/></svg>
          <span>${esc(v.name)}</span>
        </button>
        <button class="view-del" type="button" data-vdel="${esc(v.id)}" aria-label="Удалить вид ${esc(v.name)}" title="Удалить вид">
          <svg><use href="#i-x"/></svg>
        </button>
      </div>`;
    }).join('');
  }

  function impBadgeHtml(imp) {
    if (imp === 'breaking') return '<span class="imp-badge breaking">СРОЧНО</span>';
    if (imp === 'high') return '<span class="imp-badge high">ВАЖНО</span>';
    return '';
  }

  function catChipHtml(catKey) {
    const c = CATS[catKey] || CATS.world;
    return `<span class="cat-chip ${c.cls}"><span class="cat-chip-dot"></span>${esc(c.name)}</span>`;
  }

  function renderList(animate = false) {
    const vis = getVisible();
    const total = state.items.length;
    const q = state.filters.q.trim();
    const activeCnt = countActiveFilters();
    const isManual = state.filters.sort === 'manual' && !state.ui.bulk;

    el.resultCount.textContent = `${vis.length} из ${total} материалов`;
    el.resetFilters.hidden = activeCnt === 0;
    el.manualHint.hidden = !isManual || vis.length < 2;

    el.list.classList.toggle('compact', state.prefs.density === 'compact');
    el.list.classList.toggle('bulk', state.ui.bulk);
    if (animate) {
      el.list.classList.remove('anim');
      void el.list.offsetWidth;
      el.list.classList.add('anim');
    } else {
      el.list.classList.remove('anim');
    }

    if (vis.length === 0) {
      el.list.innerHTML = '';
      el.empty.hidden = false;
      if (total === 0) {
        el.emptyTitle.textContent = 'Лента пуста';
        el.emptyText.textContent = 'Добавьте первую новость вручную или загрузите демонстрационный архив.';
        el.emptyReset.hidden = true;
        el.emptySeed.hidden = false;
      } else {
        el.emptyTitle.textContent = 'Ничего не найдено';
        el.emptyText.textContent = 'Попробуйте смягчить фильтры или изменить поисковый запрос.';
        el.emptyReset.hidden = false;
        el.emptySeed.hidden = true;
      }
      return;
    }

    el.empty.hidden = true;
    const now = Date.now();
    const flashId = state.ui.flashId;
    state.ui.flashId = null;

    const html = vis.map((it, idx) => {
      const c = CATS[it.cat] || CATS.world;
      const isStale = now - it.createdAt >= 36e5;
      const cls = [
        'card',
        c.cls,
        it.read ? 'is-read' : '',
        isStale ? 'stale' : '',
        it.id === flashId ? 'flash' : ''
      ].filter(Boolean).join(' ');

      const checked = state.ui.selected.has(it.id) ? ' checked' : '';
      const selHtml = state.ui.bulk
        ? `<input class="card-sel" type="checkbox" data-sel="${esc(it.id)}" aria-label="Выбрать материал"${checked}>`
        : '';

      const tagsHtml = (it.tags || []).map((tg) => `<span class="tag">#${esc(tg)}</span>`).join('');
      const gripHtml = isManual ? '<span class="grip-ico" title="Перетащите"><svg><use href="#i-grip"/></svg></span>' : '';

      return `<article class="${cls}" data-id="${esc(it.id)}" data-created="${it.createdAt}" draggable="${isManual ? 'true' : 'false'}" style="--i:${Math.min(idx, 14)}">
        ${selHtml}
        <div class="card-meta">
          ${catChipHtml(it.cat)}
          ${impBadgeHtml(it.imp)}
          <span class="card-src">${hl(it.src, q)}</span>
          <span class="card-time" data-reltime="${it.createdAt}">${esc(rel(it.createdAt))}</span>
          <span class="new-badge">NEW</span>
          ${it.fav ? '<span class="card-fav-mark" title="В избранном"><svg><use href="#i-star"/></svg></span>' : ''}
        </div>
        <h3 class="card-title">${!it.read ? '<span class="unread-dot"></span>' : ''}<span>${hl(it.t, q)}</span></h3>
        <p class="card-sum">${hl(it.s, q)}</p>
        <div class="card-foot">
          <div class="card-tags">${tagsHtml}</div>
          <div class="card-acts">
            ${gripHtml}
            <button class="act-btn${it.fav ? ' on' : ''}" type="button" data-act="fav" title="${it.fav ? 'Убрать из избранного' : 'В избранное'}" aria-label="Избранное"><svg><use href="#i-star"/></svg></button>
            <button class="act-btn${it.read ? ' read-on' : ''}" type="button" data-act="read" title="${it.read ? 'Отметить непрочитанным' : 'Отметить прочитанным'}" aria-label="Прочитано"><svg><use href="#i-eye"/></svg></button>
            <button class="act-btn" type="button" data-act="edit" title="Править" aria-label="Править"><svg><use href="#i-pen"/></svg></button>
            <button class="act-btn del" type="button" data-act="del" title="Удалить" aria-label="Удалить"><svg><use href="#i-trash"/></svg></button>
          </div>
        </div>
      </article>`;
    }).join('');

    el.list.innerHTML = html;
  }

  function renderFront() {
    const vis = getVisible();
    if (state.ui.bulk || vis.length < 3) {
      el.frontpage.hidden = true;
      return;
    }
    el.frontpage.hidden = false;

    let leadItem = vis[0];
    if (state.filters.sort !== 'manual') {
      leadItem = vis.find((x) => x.imp === 'breaking')
        || vis.find((x) => x.imp === 'high')
        || vis[0];
    }

    const c = CATS[leadItem.cat] || CATS.world;
    const swapped = state.ui.prevLeadId && state.ui.prevLeadId !== leadItem.id;
    state.ui.prevLeadId = leadItem.id;

    el.lead.className = 'lead ' + c.cls + (swapped ? ' swap' : '');
    const tagsHtml = (leadItem.tags || []).map((tg) => `<span class="tag">#${esc(tg)}</span>`).join('');

    el.lead.innerHTML = `
      <div class="lead-watermark" aria-hidden="true">${esc(c.name)}</div>
      ${leadItem.imp === 'breaking' ? '<div class="lead-ribbon" aria-hidden="true">МОЛНИЯ</div>' : ''}
      <div class="lead-kicker"><span class="lead-kicker-dot"></span>ПЕРЕДОВИЦА • обновлено ${esc(fmtHHMM(leadItem.createdAt))}</div>
      <div class="lead-meta">
        ${catChipHtml(leadItem.cat)}
        ${impBadgeHtml(leadItem.imp)}
        <span>${esc(leadItem.src)}</span>
        <span data-reltime="${leadItem.createdAt}">${esc(rel(leadItem.createdAt))}</span>
      </div>
      <h2 class="lead-title">${esc(leadItem.t)}</h2>
      <p class="lead-sum">${esc(leadItem.s)}</p>
      <div class="card-tags">${tagsHtml}</div>
      <div class="lead-actions">
        <button class="btn btn-primary btn-sm" type="button" data-lead="open" data-id="${esc(leadItem.id)}">Читать материал</button>
        <button class="btn btn-icon btn-sm fav-toggle${leadItem.fav ? ' on' : ''}" type="button" data-lead="fav" data-id="${esc(leadItem.id)}" title="Избранное" aria-label="Избранное">
          <svg><use href="#i-star"/></svg>
        </button>
        <button class="btn btn-ghost btn-sm" type="button" data-lead="edit" data-id="${esc(leadItem.id)}">Править</button>
      </div>
    `;

    const now = Date.now();
    const hourItems = state.items.filter((x) => now - x.createdAt <= 36e5).sort((a, b) => b.createdAt - a.createdAt);
    const hasHour = hourItems.length > 0;
    const briefItems = (hasHour ? hourItems : [...state.items].sort((a, b) => b.createdAt - a.createdAt)).slice(0, 4);

    el.brief.innerHTML = `
      <div class="brief-head">
        <h3 class="brief-title">${hasHour ? 'Сводка за час' : 'Последнее в ленте'}</h3>
        <button class="link-btn" type="button" data-brief-all="${hasHour ? '1h' : 'all'}">${hasHour ? 'Открыть всё за час' : 'Показать свежие'}</button>
      </div>
      <div class="brief-list">
        ${briefItems.map((it, idx) => `
          <button class="brief-row" type="button" data-brief="${esc(it.id)}">
            <span class="brief-idx">0${idx + 1}</span>
            <span class="brief-txt">${esc(it.t)}</span>
            <span class="brief-time" data-reltime="${it.createdAt}">${esc(rel(it.createdAt))}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderTicker() {
    const now = Date.now();
    let pool = state.items
      .filter((it) => it.imp === 'breaking' || (it.imp === 'high' && now - it.createdAt < 6 * 36e5))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 8);

    const calm = pool.length === 0;
    if (calm) {
      pool = [...state.items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    }

    const sig = (calm ? 'C:' : 'U:') + pool.map((x) => x.id).join(',');
    if (sig === state.ui.tickerSig) return;
    state.ui.tickerSig = sig;

    el.tickerLabel.classList.toggle('calm', calm);
    el.tickerLabel.querySelector('span:last-child').textContent = calm ? 'ЛЕНТА' : 'СРОЧНО';

    if (!pool.length) {
      el.tickerTrack.innerHTML = '';
      return;
    }

    const itemsHtml = pool.map((it) => {
      const c = CATS[it.cat] || CATS.world;
      return `<span class="tk-item ${c.cls}" data-id="${esc(it.id)}" role="button" tabindex="0">
        <span class="tk-cat-dot"></span>
        <span class="tk-title">${esc(trunc(it.t, 92))}</span>
        <span class="tk-time" data-reltime="${it.createdAt}">${esc(rel(it.createdAt))}</span>
      </span>`;
    }).join('');

    const chars = pool.reduce((acc, it) => acc + it.t.length + 14, 0);
    const dur = Math.max(26, Math.min(90, chars * 0.16));
    el.tickerTrack.style.setProperty('--tk-dur', dur.toFixed(1) + 's');
    el.tickerTrack.innerHTML = `<div class="tk-half">${itemsHtml}</div><div class="tk-half" aria-hidden="true">${itemsHtml}</div>`;
  }

  function renderAuto() {
    const u = state.ui;
    const autoOn = state.prefs.auto;

    let dotCls = 'idle';
    let headTxt = 'запуск…';
    let sideTxt = 'Ожидание сети…';

    if (u.busy) {
      dotCls = 'busy';
      headTxt = 'обновление…';
      sideTxt = 'Обновление…';
    } else if (!autoOn) {
      dotCls = 'off';
      headTxt = 'авто выкл.';
      sideTxt = 'Автообновление выключено';
    } else if (u.mode === 'online') {
      dotCls = 'online';
      headTxt = 'RSS онлайн';
      sideTxt = 'RSS • ' + (u.feedName || 'онлайн');
    } else if (u.mode === 'demo') {
      dotCls = 'demo';
      headTxt = 'демо-режим';
      sideTxt = 'Демо-генератор (офлайн)';
    }

    el.liveDot.className = 'live-dot ' + dotCls;
    el.autoDot.className = 'live-dot ' + dotCls;
    el.modeText.textContent = headTxt;
    el.autoText.textContent = sideTxt;

    el.autoToggle.setAttribute('aria-checked', autoOn ? 'true' : 'false');
    el.intervalSel.value = String(state.prefs.interval);
    el.refreshBtn.disabled = u.busy;
    el.refreshIco.classList.toggle('spin', u.busy);
    el.lastSync.textContent = 'синхронизация: ' + (u.lastSync ? fmtHHMM(u.lastSync) : '—');
  }

  function renderBulk() {
    const active = state.ui.bulk;
    el.bulkBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    el.bulkbar.hidden = !active;
    if (!active) return;

    const vis = getVisible();
    const visSelected = vis.filter((it) => state.ui.selected.has(it.id)).length;
    const n = state.ui.selected.size;

    el.bbCount.textContent = 'Выбрано: ' + n;
    el.selAll.checked = vis.length > 0 && visSelected === vis.length;
    el.selAll.indeterminate = visSelected > 0 && visSelected < vis.length;

    const none = n === 0;
    el.bbRead.disabled = none;
    el.bbFav.disabled = none;
    el.bbExport.disabled = none;
    el.bbDelete.disabled = none;
  }

  function syncControls() {
    const f = state.filters;
    if (document.activeElement !== el.search) {
      el.search.value = f.q;
    }
    el.searchClear.hidden = !el.search.value;
    el.sortSel.value = f.sort;
    el.impSel.value = f.imp;
    el.timeSel.value = f.time;
    el.unreadChip.setAttribute('aria-pressed', f.unread ? 'true' : 'false');
    el.favChip.setAttribute('aria-pressed', f.fav ? 'true' : 'false');
    el.densityBtn.setAttribute('aria-pressed', state.prefs.density === 'compact' ? 'true' : 'false');

    const cnt = countActiveFilters();
    el.fbadge.textContent = String(cnt);
    el.fbadge.hidden = cnt === 0;

    el.soundBtn.setAttribute('aria-pressed', state.prefs.sound ? 'true' : 'false');
    el.soundIco.setAttribute('href', state.prefs.sound ? '#i-snd' : '#i-mute');
    el.soundBtn.title = state.prefs.sound ? 'Звук ленты: включён' : 'Звук ленты: выключен';
  }

  function renderDetailContent(item) {
    const vis = getVisible();
    const idx = vis.findIndex((x) => x.id === item.id);
    const isManual = state.filters.sort === 'manual';
    const related = state.items
      .filter((x) => x.cat === item.cat && x.id !== item.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 3);

    const paragraphs = String(item.b || '')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${esc(p)}</p>`)
      .join('');

    const tagsHtml = (item.tags || []).map((tg) => `<span class="tag">#${esc(tg)}</span>`).join('');
    const urlHtml = item.url
      ? `<a class="btn btn-ghost btn-sm" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"><svg><use href="#i-ext"/></svg><span>Открыть источник</span></a>`
      : '';

    const moveHtml = isManual ? `
      <button class="btn btn-ghost btn-sm" type="button" data-da="up" ${idx <= 0 ? 'disabled' : ''}>
        <svg><use href="#i-up"/></svg><span>Выше в ленте</span>
      </button>
      <button class="btn btn-ghost btn-sm" type="button" data-da="down" ${idx === -1 || idx >= vis.length - 1 ? 'disabled' : ''}>
        <svg><use href="#i-down"/></svg><span>Ниже в ленте</span>
      </button>` : '';

    const relHtml = related.length ? `
      <div class="dt-related">
        <h4 class="dt-rel-h">Похожие • ${esc((CATS[item.cat] || CATS.world).name)}</h4>
        ${related.map((r) => `
          <button class="dt-rel-item" type="button" data-rel="${esc(r.id)}">
            <span class="dt-rel-t">${esc(r.t)}</span>
            <span class="dt-rel-time" data-reltime="${r.createdAt}">${esc(rel(r.createdAt))}</span>
          </button>
        `).join('')}
      </div>` : '';

    el.detailContent.innerHTML = `
      <div class="dt-badges">
        ${catChipHtml(item.cat)}
        ${impBadgeHtml(item.imp)}
        ${!item.read ? '<span class="dt-unread">НЕ ПРОЧИТАНО</span>' : ''}
      </div>
      <h2 class="dt-title">${esc(item.t)}</h2>
      <div class="dt-grid">
        <div><div class="dt-kv-k">Источник</div><div class="dt-kv-v">${esc(item.src)}</div></div>
        <div><div class="dt-kv-k">Происхождение</div><div class="dt-kv-v">${esc(originLabel(item))}</div></div>
        <div><div class="dt-kv-k">Опубликовано</div><div class="dt-kv-v">${esc(abs(item.createdAt))}</div></div>
        <div><div class="dt-kv-k">Давность</div><div class="dt-kv-v" data-reltime="${item.createdAt}">${esc(rel(item.createdAt))}</div></div>
      </div>
      ${urlHtml ? `<div>${urlHtml}</div>` : ''}
      ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
      <p class="dt-lead">${esc(item.s)}</p>
      <div class="dt-body">${paragraphs}</div>
      <div class="dt-actions">
        <button class="btn btn-ghost btn-sm fav-toggle${item.fav ? ' on' : ''}" type="button" data-da="fav">
          <svg><use href="#i-star"/></svg><span>${item.fav ? 'В избранном' : 'В избранное'}</span>
        </button>
        <button class="btn btn-ghost btn-sm" type="button" data-da="read">
          <svg><use href="#i-eye"/></svg><span>${item.read ? 'Прочитано' : 'Отметить'}</span>
        </button>
        <button class="btn btn-ghost btn-sm" type="button" data-da="edit">
          <svg><use href="#i-pen"/></svg><span>Править</span>
        </button>
        <button class="btn btn-ghost btn-sm btn-danger-ghost" type="button" data-da="del">
          <svg><use href="#i-trash"/></svg><span>Удалить</span>
        </button>
        ${moveHtml}
      </div>
      ${relHtml}
    `;
  }

  function renderAll(animate = false) {
    renderStats();
    renderCats();
    renderSpark();
    renderViews();
    renderList(animate);
    renderFront();
    renderTicker();
    renderAuto();
    renderBulk();
    syncControls();

    if (state.ui.openDetailId) {
      const it = state.items.find((x) => x.id === state.ui.openDetailId);
      if (it) {
        renderDetailContent(it);
      } else {
        closePanel('detail');
      }
    }
  }

  // Слои и фокус (§9)
  function anyLayerOpen() {
    return el.formDrawer.classList.contains('open')
      || el.detail.classList.contains('open')
      || el.sidebar.classList.contains('open');
  }

  function openPanel(id) {
    const panel = $(id);
    if (!panel || panel.classList.contains('open')) return;
    focusStack.push(document.activeElement);
    panel.classList.add('open');
    el.scrim.classList.add('open');
    document.body.classList.add('locked');

    setTimeout(() => {
      const target = panel.querySelector('input, select, textarea, button:not([disabled])');
      if (target) target.focus();
    }, 120);
  }

  function closePanel(id) {
    const panel = $(id);
    if (!panel || !panel.classList.contains('open')) return;
    panel.classList.remove('open');
    if (id === 'detail') state.ui.openDetailId = null;
    if (id === 'formDrawer') state.ui.editId = null;

    if (!anyLayerOpen()) {
      el.scrim.classList.remove('open');
      document.body.classList.remove('locked');
    }
    const prev = focusStack.pop();
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  function openDetail(id) {
    const it = state.items.find((x) => x.id === id);
    if (!it) return;
    if (!it.read) {
      it.read = true;
      persist();
      apiReq('PUT', '/api/items/' + encodeURIComponent(id), { read: true });
    }
    state.ui.openDetailId = id;
    renderAll();
    el.detailContent.scrollTop = 0;
    openPanel('detail');
  }

  function clearFormErrors() {
    el.newsForm.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
    el.newsForm.querySelectorAll('.field-err.show').forEach((e) => {
      e.classList.remove('show');
      e.textContent = '';
    });
  }

  function updateFormCounts() {
    el.fTitleCount.textContent = el.fTitle.value.length + '/140';
    el.fSumCount.textContent = el.fSum.value.length + '/400';
  }

  function openForm(editId = null) {
    if (el.detail.classList.contains('open')) {
      closePanel('detail');
    }
    clearFormErrors();
    state.ui.editId = editId;

    if (editId) {
      const it = state.items.find((x) => x.id === editId);
      if (!it) return;
      el.formTitle.textContent = 'РЕДАКТИРОВАНИЕ';
      el.formSave.textContent = 'Сохранить';
      el.fTitle.value = it.t;
      el.fCat.value = it.cat;
      const radio = el.newsForm.querySelector(`input[name="fImp"][value="${it.imp}"]`);
      if (radio) radio.checked = true;
      el.fSum.value = it.s;
      el.fBody.value = it.b || '';
      el.fSource.value = it.src || '';
      el.fUrl.value = it.url || '';
      el.fTags.value = (it.tags || []).join(', ');
    } else {
      el.formTitle.textContent = 'НОВАЯ НОВОСТЬ';
      el.formSave.textContent = 'Опубликовать';
      el.newsForm.reset();
      const radio = el.newsForm.querySelector('input[name="fImp"][value="normal"]');
      if (radio) radio.checked = true;
    }

    updateFormCounts();
    openPanel('formDrawer');
  }

  // Удаление с Undo
  function deleteItems(ids) {
    const idSet = new Set(ids);
    const snap = {
      items: state.items.filter((x) => idSet.has(x.id)),
      order: [...state.order]
    };
    if (!snap.items.length) return;

    state.items = state.items.filter((x) => !idSet.has(x.id));
    state.order = state.order.filter((id) => !idSet.has(id));
    for (const id of idSet) state.ui.selected.delete(id);
    if (state.ui.openDetailId && idSet.has(state.ui.openDetailId)) {
      closePanel('detail');
    }
    persist();
    apiReq('POST', '/api/items/bulk', { action: 'delete', ids });
    renderAll();
    sound('thud');

    const msg = snap.items.length === 1
      ? `Удалено: «${trunc(snap.items[0].t, 36)}»`
      : `Удалено материалов: ${snap.items.length}`;

    toast(msg, 'danger', {
      dur: 6500,
      actionLabel: 'Отменить',
      onAction: () => restoreMerge(snap)
    });
  }

  // Добавление пачки (автолента / генератор)
  function addItems(arr, label) {
    if (!arr.length) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      state.items.unshift(arr[i]);
      state.order.unshift(arr[i].id);
    }
    enforceLimit();
    persist();
    apiReq('POST', '/api/items', { items: arr });
    renderAll(true);
    sound('wire');
    toast(`+${arr.length} в ленте • ${label}`, 'success', { dur: 4200 });

    if (state.filters.sort === 'new' && window.scrollY > 260) {
      state.ui.newCount += arr.length;
      el.newPillCount.textContent = state.ui.newCount + ' новых';
      el.newPill.hidden = false;
    }
  }

  // RSS и офлайн-генератор (§7.8, §7.9)
  function fetchWithTimeout(url, ms) {
    if (typeof AbortController === 'function') {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), ms);
      return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
    }
    return Promise.race([
      fetch(url),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Timeout')), ms))
    ]);
  }

  function stripTags(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function parseRssXml(xmlText, feedName) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML parse error');

    const rawItems = Array.from(doc.querySelectorAll('item')).slice(0, 12);
    const parsed = rawItems.map((node) => {
      const title = (node.querySelector('title')?.textContent || '').trim();
      const link = (node.querySelector('link')?.textContent || '').trim();
      const desc = trunc(stripTags(node.querySelector('description')?.textContent || ''), 300);
      const pubDate = (node.querySelector('pubDate')?.textContent || '').trim();
      return { title, link, description: desc, pubDate, feedName };
    }).filter((x) => x.title.length >= 6);

    if (!parsed.length) throw new Error('Empty feed');
    return parsed;
  }

  async function fetchFeed(feed) {
    const res = await fetchWithTimeout(PROXY + encodeURIComponent(feed.url), 6500);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const xmlText = await res.text();
    return parseRssXml(xmlText, feed.name);
  }

  async function fetchServerRss() {
    const res = await fetchWithTimeout('/api/rss', 7000);
    if (!res.ok) throw new Error('Server RSS unavailable');
    const feedName = decodeURIComponent(res.headers.get('X-Feed-Name') || 'RSS');
    const xmlText = await res.text();
    return parseRssXml(xmlText, feedName);
  }

  function generateDemoBatch(count) {
    const cats = Object.keys(CATS);
    const now = Date.now();
    const out = [];

    for (let i = 0; i < count; i++) {
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const pool = GEN[cat];
      let avail = pool.map((tpl, idx) => ({ tpl, key: cat + ':' + idx }))
        .filter((x) => !genUsed.has(x.key));

      if (!avail.length) {
        for (let k = 0; k < pool.length; k++) genUsed.delete(cat + ':' + k);
        avail = pool.map((tpl, idx) => ({ tpl, key: cat + ':' + idx }));
      }
      const pick = avail[Math.floor(Math.random() * avail.length)];
      genUsed.add(pick.key);

      const r = Math.random();
      const imp = r < 0.1 ? 'breaking' : r < 0.35 ? 'high' : 'normal';
      const createdAt = now - Math.floor(Math.random() * 41) * 1000;

      out.push({
        id: uid(),
        cat,
        imp,
        t: pick.tpl.t,
        s: pick.tpl.s,
        b: pick.tpl.s + '\n\nМатериал сформирован автоматической лентой в демонстрационном режиме. При доступной сети вместо генератора используются реальные RSS-источники.',
        src: GEN_SRC[cat] + ' • авто',
        url: '',
        tags: [CATS[cat].name.toLowerCase(), 'автолента'],
        createdAt,
        manual: false,
        auto: true,
        demo: true,
        read: false,
        fav: false
      });
    }
    return out;
  }

  async function refreshNow(manual = false) {
    if (state.ui.busy) return;
    state.ui.busy = true;
    state.ui.mode = 'busy';
    renderAuto();

    try {
      const rawList = apiReady
        ? await fetchServerRss().catch(() => promiseAny(FEEDS.map(fetchFeed)))
        : await promiseAny(FEEDS.map(fetchFeed));
      const now = Date.now();
      const seen = new Set(state.items.map((x) => normT(x.t)));
      const weekAgo = now - 7 * 864e5;
      const fresh = [];

      for (const r of rawList) {
        const key = normT(r.title);
        if (!key || seen.has(key)) continue;
        let ts = Date.parse(r.pubDate);
        if (Number.isNaN(ts) || ts > now) ts = now;
        if (ts < weekAgo) continue;
        seen.add(key);

        const cat = classifyCat(r.title + ' ' + r.description);
        const imp = /срочно|молния|urgent/i.test(r.title) ? 'breaking' : 'normal';
        const url = /^https?:\/\//i.test(r.link) ? r.link : '';
        const sText = r.description || r.title;

        fresh.push({
          id: uid(),
          cat,
          imp,
          t: trunc(r.title, 140),
          s: trunc(sText, 400),
          b: sText + '\n\nЗаголовок получен автоматически из открытого RSS-потока ' + r.feedName + '.',
          src: r.feedName,
          url,
          tags: [CATS[cat].name.toLowerCase(), 'rss'],
          createdAt: ts,
          manual: false,
          auto: true,
          demo: false,
          read: false,
          fav: false
        });
      }

      fresh.sort((a, b) => b.createdAt - a.createdAt);
      const batch = fresh.slice(0, 6);
      state.ui.mode = 'online';
      state.ui.feedName = rawList[0]?.feedName || 'RSS';

      if (batch.length) {
        addItems(batch, state.ui.feedName);
      } else if (manual) {
        toast('Свежих материалов пока нет — лента актуальна', 'info');
      }
    } catch (_) {
      state.ui.mode = 'demo';
      const count = manual ? 3 : 1 + Math.floor(Math.random() * 2);
      const batch = generateDemoBatch(count);
      addItems(batch, 'Демо-генератор');
    } finally {
      state.ui.busy = false;
      state.ui.lastSync = Date.now();
      renderAuto();
    }
  }

  function resetAutoTimer() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    if (state.prefs.auto) {
      autoTimer = setInterval(() => {
        if (!document.hidden && !state.ui.busy) {
          refreshNow(false);
        }
      }, state.prefs.interval * 1000);
    }
  }

  // Экспорт JSON
  function exportJson(itemsToExport) {
    const data = JSON.stringify(itemsToExport, null, 2);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pulse24-export-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Лента выгружена в JSON (${itemsToExport.length} материалов)`, 'success');
  }

  function resetAllFilters() {
    state.filters = { ...DEFAULT_F, sort: state.filters.sort };
    renderAll(true);
  }

  // Инициализация категорий в форме
  function populateFormCats() {
    const opts = Object.entries(CATS)
      .map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`)
      .join('');
    el.fCat.insertAdjacentHTML('beforeend', opts);
  }

  // События
  function bindEvents() {
    // Статистика bump cleanup
    el.stats.addEventListener('animationend', (e) => {
      if (e.target.classList.contains('stat-val')) {
        e.target.classList.remove('bump');
      }
    });

    // Шапка
    el.soundBtn.addEventListener('click', () => {
      state.prefs.sound = !state.prefs.sound;
      persist();
      apiReq('PUT', '/api/prefs', state.prefs);
      syncControls();
      if (state.prefs.sound) sound('tick');
      toast(state.prefs.sound ? 'Звук ленты включён' : 'Звук выключен', 'info');
    });

    el.addBtn.addEventListener('click', () => openForm(null));
    el.emptyAdd.addEventListener('click', () => openForm(null));

    el.filtersBtn.addEventListener('click', () => openPanel('sidebar'));
    el.sideClose.addEventListener('click', () => closePanel('sidebar'));
    el.detailClose.addEventListener('click', () => closePanel('detail'));
    el.formClose.addEventListener('click', () => closePanel('formDrawer'));
    el.formCancel.addEventListener('click', () => closePanel('formDrawer'));

    el.scrim.addEventListener('click', () => {
      if (el.formDrawer.classList.contains('open')) closePanel('formDrawer');
      else if (el.detail.classList.contains('open')) closePanel('detail');
      else if (el.sidebar.classList.contains('open')) closePanel('sidebar');
    });

    // Сайдбар: категории
    el.catList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.filters.cat = btn.dataset.cat;
      sound('tick');
      renderAll(true);
      if (window.innerWidth <= 920) closePanel('sidebar');
    });

    el.timeSel.addEventListener('change', () => {
      state.filters.time = el.timeSel.value;
      sound('tick');
      renderAll(true);
    });

    // Виды
    el.saveViewBtn.addEventListener('click', () => {
      el.viewSaveRow.hidden = false;
      el.viewName.value = '';
      el.viewName.focus();
    });

    el.viewCancel.addEventListener('click', () => {
      el.viewSaveRow.hidden = true;
      el.viewName.value = '';
    });

    const saveCurrentView = () => {
      const name = el.viewName.value.trim();
      if (!name) {
        el.viewName.focus();
        return;
      }
      if (state.views.some((v) => v.name.toLowerCase() === name.toLowerCase())) {
        toast('Вид с таким названием уже существует', 'warn');
        sound('thud');
        return;
      }
      const newView = { id: uid(), name: trunc(name, 32), f: { ...state.filters } };
      state.views.push(newView);
      el.viewSaveRow.hidden = true;
      el.viewName.value = '';
      persist();
      apiReq('POST', '/api/views', newView);
      renderViews();
      sound('chord');
      toast(`Вид «${name}» сохранён`, 'success');
    };

    el.viewOk.addEventListener('click', saveCurrentView);
    el.viewName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveCurrentView();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        el.viewSaveRow.hidden = true;
      }
    });

    el.viewList.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-vdel]');
      if (delBtn) {
        const vid = delBtn.dataset.vdel;
        const idx = state.views.findIndex((v) => v.id === vid);
        if (idx === -1) return;
        const [removed] = state.views.splice(idx, 1);
        persist();
        apiReq('DELETE', '/api/views/' + encodeURIComponent(vid));
        renderViews();
        sound('thud');
        toast(`Вид «${removed.name}» удалён`, 'danger', {
          dur: 6500,
          actionLabel: 'Отменить',
          onAction: () => {
            state.views.splice(Math.min(idx, state.views.length), 0, removed);
            persist();
            apiReq('POST', '/api/views', { ...removed, idx });
            renderViews();
            toast(`Вид «${removed.name}» восстановлен`, 'success');
          }
        });
        return;
      }
      const applyBtn = e.target.closest('[data-view]');
      if (applyBtn) {
        const view = state.views.find((v) => v.id === applyBtn.dataset.view);
        if (!view) return;
        state.filters = { ...DEFAULT_F, ...view.f };
        sound('tick');
        renderAll(true);
        toast(`Вид «${view.name}» применён`, 'info');
        if (window.innerWidth <= 920) closePanel('sidebar');
      }
    });

    // Автолента в пульте
    el.autoToggle.addEventListener('click', () => {
      state.prefs.auto = !state.prefs.auto;
      persist();
      apiReq('PUT', '/api/prefs', state.prefs);
      resetAutoTimer();
      renderAuto();
      sound('tick');
    });

    el.intervalSel.addEventListener('change', () => {
      state.prefs.interval = Number(el.intervalSel.value) || 60;
      persist();
      apiReq('PUT', '/api/prefs', state.prefs);
      resetAutoTimer();
      sound('tick');
    });

    el.refreshBtn.addEventListener('click', () => refreshNow(true));

    // Данные
    el.exportBtn.addEventListener('click', () => exportJson(state.items));

    el.resetBtn.addEventListener('click', () => {
      const snap = { items: state.items.map((x) => ({ ...x })), order: [...state.order] };
      state.items = buildDemoItems();
      state.order = state.items.map((x) => x.id);
      state.ui.selected.clear();
      persist();
      apiReq('POST', '/api/reset-demo', { items: state.items, order: state.order });
      renderAll(true);
      sound('chord');
      toast('Демо-данные пересозданы', 'warn', {
        dur: 7000,
        actionLabel: 'Отменить',
        onAction: () => replaceSnap(snap)
      });
    });

    // Toolbar
    el.search.addEventListener('input', () => {
      el.searchClear.hidden = !el.search.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.filters.q = el.search.value;
        renderAll(false);
      }, 180);
    });

    el.searchClear.addEventListener('click', () => {
      el.search.value = '';
      state.filters.q = '';
      el.searchClear.hidden = true;
      renderAll(false);
      el.search.focus();
    });

    el.sortSel.addEventListener('change', () => {
      state.filters.sort = el.sortSel.value;
      sound('tick');
      renderAll(true);
    });

    el.impSel.addEventListener('change', () => {
      state.filters.imp = el.impSel.value;
      sound('tick');
      renderAll(true);
    });

    el.unreadChip.addEventListener('click', () => {
      state.filters.unread = !state.filters.unread;
      sound('tick');
      renderAll(true);
    });

    el.favChip.addEventListener('click', () => {
      state.filters.fav = !state.filters.fav;
      sound('tick');
      renderAll(true);
    });

    el.densityBtn.addEventListener('click', () => {
      state.prefs.density = state.prefs.density === 'cozy' ? 'compact' : 'cozy';
      persist();
      apiReq('PUT', '/api/prefs', state.prefs);
      sound('tick');
      renderAll(false);
    });

    el.bulkBtn.addEventListener('click', () => {
      state.ui.bulk = !state.ui.bulk;
      if (!state.ui.bulk) state.ui.selected.clear();
      sound('tick');
      renderAll(false);
    });

    el.resetFilters.addEventListener('click', resetAllFilters);
    el.emptyReset.addEventListener('click', resetAllFilters);

    el.emptySeed.addEventListener('click', () => {
      state.items = buildDemoItems();
      state.order = state.items.map((x) => x.id);
      persist();
      apiReq('POST', '/api/reset-demo', { items: state.items, order: state.order });
      renderAll(true);
      sound('chord');
      toast('Демо-архив загружен: 28 материалов', 'success');
    });

    // Передовица и сводка
    el.lead.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lead]');
      if (!btn) return;
      const act = btn.dataset.lead;
      const id = btn.dataset.id;
      const it = state.items.find((x) => x.id === id);
      if (!it) return;
      if (act === 'open') openDetail(id);
      else if (act === 'edit') openForm(id);
      else if (act === 'fav') {
        it.fav = !it.fav;
        persist();
        apiReq('PUT', '/api/items/' + encodeURIComponent(id), { fav: it.fav });
        sound('tick');
        renderAll();
      }
    });

    el.brief.addEventListener('click', (e) => {
      const allBtn = e.target.closest('[data-brief-all]');
      if (allBtn) {
        state.filters.time = allBtn.dataset.briefAll === '1h' ? '1h' : 'all';
        state.filters.sort = 'new';
        renderAll(true);
        el.feed.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const row = e.target.closest('[data-brief]');
      if (row) openDetail(row.dataset.brief);
    });

    // Тикер
    el.tickerTrack.addEventListener('click', (e) => {
      const item = e.target.closest('.tk-item[data-id]');
      if (item) openDetail(item.dataset.id);
    });

    // Список карточек: клик
    el.list.addEventListener('click', (e) => {
      const card = e.target.closest('.card[data-id]');
      if (!card) return;
      const id = card.dataset.id;

      const selBox = e.target.closest('[data-sel]');
      if (selBox) {
        if (selBox.checked) state.ui.selected.add(id);
        else state.ui.selected.delete(id);
        renderBulk();
        return;
      }

      const actBtn = e.target.closest('[data-act]');
      if (actBtn) {
        e.stopPropagation();
        const act = actBtn.dataset.act;
        const it = state.items.find((x) => x.id === id);
        if (!it) return;
        if (act === 'fav') {
          it.fav = !it.fav;
          persist();
          apiReq('PUT', '/api/items/' + encodeURIComponent(id), { fav: it.fav });
          sound('tick');
          renderAll();
        } else if (act === 'read') {
          it.read = !it.read;
          persist();
          apiReq('PUT', '/api/items/' + encodeURIComponent(id), { read: it.read });
          sound('tick');
          renderAll();
        } else if (act === 'edit') {
          openForm(id);
        } else if (act === 'del') {
          deleteItems([id]);
        }
        return;
      }

      if (state.ui.bulk) {
        if (state.ui.selected.has(id)) state.ui.selected.delete(id);
        else state.ui.selected.add(id);
        renderAll();
      } else {
        openDetail(id);
      }
    });

    // Список карточек: Drag-and-drop (§7.5)
    el.list.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.card[data-id]');
      if (!card || state.filters.sort !== 'manual' || state.ui.bulk) {
        e.preventDefault();
        return;
      }
      dragId = card.dataset.id;
      card.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragId);
      }
    });

    el.list.addEventListener('dragover', (e) => {
      if (!dragId || state.filters.sort !== 'manual' || state.ui.bulk) return;
      const card = e.target.closest('.card[data-id]');
      if (!card || card.dataset.id === dragId) return;
      e.preventDefault();
      el.list.querySelectorAll('.drop-a,.drop-b').forEach((n) => n.classList.remove('drop-a', 'drop-b'));
      const rect = card.getBoundingClientRect();
      const before = e.clientY < rect.top + rect.height / 2;
      card.classList.add(before ? 'drop-a' : 'drop-b');
    });

    el.list.addEventListener('drop', (e) => {
      if (!dragId || state.filters.sort !== 'manual' || state.ui.bulk) return;
      const card = e.target.closest('.card[data-id]');
      if (!card || card.dataset.id === dragId) return;
      e.preventDefault();

      const rect = card.getBoundingClientRect();
      const before = e.clientY < rect.top + rect.height / 2;
      const targetId = card.dataset.id;

      const visIds = getVisible().map((x) => x.id).filter((id) => id !== dragId);
      let insertIdx = visIds.indexOf(targetId);
      if (insertIdx === -1) return;
      if (!before) insertIdx++;
      visIds.splice(insertIdx, 0, dragId);

      applyVisibleOrder(visIds);
      sound('tick');
      renderAll();
    });

    el.list.addEventListener('dragend', () => {
      dragId = null;
      el.list.querySelectorAll('.dragging,.drop-a,.drop-b').forEach((n) => {
        n.classList.remove('dragging', 'drop-a', 'drop-b');
      });
    });

    // Панель материала (§8.10)
    el.detailContent.addEventListener('click', (e) => {
      const relBtn = e.target.closest('[data-rel]');
      if (relBtn) {
        openDetail(relBtn.dataset.rel);
        return;
      }
      const actBtn = e.target.closest('[data-da]');
      if (!actBtn || !state.ui.openDetailId) return;
      const id = state.ui.openDetailId;
      const it = state.items.find((x) => x.id === id);
      if (!it) return;
      const act = actBtn.dataset.da;

      if (act === 'fav') {
        it.fav = !it.fav;
        persist();
        apiReq('PUT', '/api/items/' + encodeURIComponent(id), { fav: it.fav });
        sound('tick');
        renderAll();
      } else if (act === 'read') {
        it.read = !it.read;
        persist();
        apiReq('PUT', '/api/items/' + encodeURIComponent(id), { read: it.read });
        sound('tick');
        renderAll();
      } else if (act === 'edit') {
        openForm(id);
      } else if (act === 'del') {
        deleteItems([id]);
      } else if (act === 'up' || act === 'down') {
        const visIds = getVisible().map((x) => x.id);
        const idx = visIds.indexOf(id);
        const swapIdx = act === 'up' ? idx - 1 : idx + 1;
        if (idx !== -1 && swapIdx >= 0 && swapIdx < visIds.length) {
          [visIds[idx], visIds[swapIdx]] = [visIds[swapIdx], visIds[idx]];
          applyVisibleOrder(visIds);
          sound('tick');
          renderAll();
        }
      }
    });

    // Форма (§7.10, §8.11)
    el.fTitle.addEventListener('input', () => {
      updateFormCounts();
      el.fTitle.closest('.field').classList.remove('invalid');
      el.eTitle.classList.remove('show');
    });
    el.fCat.addEventListener('change', () => {
      el.fCat.closest('.field').classList.remove('invalid');
      el.eCat.classList.remove('show');
    });
    el.fSum.addEventListener('input', () => {
      updateFormCounts();
      el.fSum.closest('.field').classList.remove('invalid');
      el.eSum.classList.remove('show');
    });
    el.fUrl.addEventListener('input', () => {
      el.fUrl.closest('.field').classList.remove('invalid');
      el.eUrl.classList.remove('show');
    });

    el.newsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearFormErrors();

      const t = el.fTitle.value.trim();
      const cat = el.fCat.value;
      const imp = el.newsForm.querySelector('input[name="fImp"]:checked')?.value || 'normal';
      const s = el.fSum.value.trim();
      const b = el.fBody.value.trim();
      const src = el.fSource.value.trim() || 'Моя заметка';
      const url = el.fUrl.value.trim();
      const tags = [];
      const seenTags = new Set();
      for (const raw of el.fTags.value.split(/[,#]/)) {
        const clean = raw.trim().toLowerCase();
        if (clean && !seenTags.has(clean)) {
          seenTags.add(clean);
          tags.push(clean);
          if (tags.length >= 6) break;
        }
      }

      let firstBad = null;
      const setErr = (inputEl, errEl, msg) => {
        inputEl.closest('.field').classList.add('invalid');
        errEl.textContent = msg;
        errEl.classList.add('show');
        if (!firstBad) firstBad = inputEl;
      };

      if (t.length < 8) setErr(el.fTitle, el.eTitle, 'Минимум 8 символов — сформулируйте заголовок.');
      if (!cat) setErr(el.fCat, el.eCat, 'Выберите категорию.');
      if (s.length < 10) setErr(el.fSum, el.eSum, 'Добавьте лид: минимум 10 символов.');
      if (url && !/^https?:\/\/\S+\.\S+/i.test(url)) setErr(el.fUrl, el.eUrl, 'Ссылка должна начинаться с http(s)://');

      if (firstBad) {
        el.newsForm.classList.remove('shake');
        void el.newsForm.offsetWidth;
        el.newsForm.classList.add('shake');
        sound('thud');
        firstBad.focus();
        return;
      }

      const editId = state.ui.editId;
      if (editId) {
        const it = state.items.find((x) => x.id === editId);
        if (it) {
          it.t = t;
          it.cat = cat;
          it.imp = imp;
          it.s = s;
          it.b = b;
          it.src = src;
          it.url = url;
          it.tags = tags;
        }
        state.ui.flashId = editId;
        closePanel('formDrawer');
        persist();
        if (it) apiReq('PUT', '/api/items/' + encodeURIComponent(editId), it);
        renderAll(false);
        sound('chord');
        toast('Изменения сохранены', 'success');
      } else {
        const newId = uid();
        const item = {
          id: newId,
          cat,
          imp,
          t,
          s,
          b: b || s,
          src,
          url,
          tags,
          createdAt: Date.now(),
          manual: true,
          auto: false,
          demo: false,
          read: false,
          fav: false
        };
        state.items.unshift(item);
        state.order.unshift(newId);
        enforceLimit();
        state.ui.flashId = newId;
        closePanel('formDrawer');
        persist();
        apiReq('POST', '/api/items', item);
        renderAll(true);
        sound('chord');
        toast('Опубликовано в ленте', 'success');

        const vis = getVisible();
        if (!vis.some((x) => x.id === newId)) {
          toast('Запись скрыта текущими фильтрами', 'info', {
            actionLabel: 'Показать',
            onAction: () => {
              state.ui.flashId = newId;
              resetAllFilters();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        }
      }
    });

    // Массовая панель (§8.12)
    el.selAll.addEventListener('change', () => {
      const vis = getVisible();
      if (el.selAll.checked) {
        for (const it of vis) state.ui.selected.add(it.id);
      } else {
        for (const it of vis) state.ui.selected.delete(it.id);
      }
      renderAll();
    });

    el.bbRead.addEventListener('click', () => {
      const ids = Array.from(state.ui.selected);
      for (const it of state.items) {
        if (state.ui.selected.has(it.id)) it.read = true;
      }
      persist();
      apiReq('POST', '/api/items/bulk', { action: 'read', ids });
      sound('tick');
      renderAll();
    });

    el.bbFav.addEventListener('click', () => {
      const ids = Array.from(state.ui.selected);
      for (const it of state.items) {
        if (state.ui.selected.has(it.id)) it.fav = true;
      }
      persist();
      apiReq('POST', '/api/items/bulk', { action: 'fav', ids });
      sound('tick');
      renderAll();
    });

    el.bbExport.addEventListener('click', () => {
      const chosen = state.items.filter((x) => state.ui.selected.has(x.id));
      if (chosen.length) exportJson(chosen);
    });

    el.bbDelete.addEventListener('click', () => {
      const ids = Array.from(state.ui.selected);
      if (ids.length) deleteItems(ids);
    });

    el.bbExit.addEventListener('click', () => {
      state.ui.bulk = false;
      state.ui.selected.clear();
      renderAll();
    });

    // Пилюля «N новых» (§8.14)
    el.newPill.addEventListener('click', () => {
      state.ui.newCount = 0;
      el.newPill.hidden = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    let scrollTick = false;
    window.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        if (window.scrollY < 200 && state.ui.newCount > 0) {
          state.ui.newCount = 0;
          el.newPill.hidden = true;
        }
      });
    }, { passive: true });

    // Клавиатура (§9)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (el.formDrawer.classList.contains('open')) closePanel('formDrawer');
        else if (el.detail.classList.contains('open')) closePanel('detail');
        else if (el.sidebar.classList.contains('open')) closePanel('sidebar');
        else if (!el.viewSaveRow.hidden) el.viewSaveRow.hidden = true;
        else if (state.ui.bulk) {
          state.ui.bulk = false;
          state.ui.selected.clear();
          renderAll();
        }
        return;
      }

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (anyLayerOpen()) return;

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setTimeout(() => {
          el.search.focus();
          el.search.select();
        }, 0);
      } else if (e.code === 'KeyN' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        openForm(null);
      }
    });
  }

  // Таймеры (§11)
  function updateClock() {
    const now = new Date();
    el.clock.textContent = now.toLocaleTimeString('ru-RU', { hour12: false });
    el.clockDate.textContent = dateFmt.format(now);
  }

  function refreshRelTimes() {
    const now = Date.now();
    document.querySelectorAll('[data-reltime]').forEach((node) => {
      const ts = Number(node.dataset.reltime);
      if (ts) node.textContent = rel(ts);
    });
    document.querySelectorAll('.card[data-created]').forEach((card) => {
      const ts = Number(card.dataset.created);
      if (ts && now - ts >= 36e5) {
        card.classList.add('stale');
      }
    });
    renderStats();
  }

  // Запуск
  async function init() {
    populateFormCats();
    load();
    bindEvents();
    updateClock();
    renderAll(true);

    setInterval(updateClock, 1000);
    setInterval(refreshRelTimes, 30000);
    resetAutoTimer();

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const data = await res.json();
          apiReady = true;
          if (Array.isArray(data.items) && data.items.length > 0) {
            state.items = data.items;
            state.order = Array.isArray(data.order) ? data.order : data.items.map((x) => x.id);
            state.views = Array.isArray(data.views) && data.views.length ? data.views : DEFAULT_VIEWS();
            if (data.prefs) state.prefs = { ...state.prefs, ...data.prefs };
            sanitizeOrder();
            persist();
            renderAll(false);
          } else {
            await apiReq('POST', '/api/reset-demo', { items: state.items, order: state.order });
          }
        }
      } catch (_) {
        apiReady = false;
      }
    }

    setTimeout(() => {
      if (state.prefs.auto && !document.hidden) {
        refreshNow(false);
      }
    }, 1400);
  }

  init();
})();
