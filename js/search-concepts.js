// Search by meaning, without a model: a hand-made map of the ideas this guide talks about.
// Each concept lists the English words that show it in the site's texts (en) and the words a visitor may type
// in English or Russian (q). A query is read as concepts, the concepts find the texts, and the words themselves
// still count for an exact match. Prefixes on purpose: "музык" finds музыка, музыке, музыкальный.
// label: how a result explains why it was found. rel: neighbouring ideas, counted at a lower weight.
export const CONCEPTS = [
  { id: 'music', label: 'music', en: ['music', 'score', 'composer', 'adam', 'orchestra', 'tune', 'theme', 'melod', 'motif', 'leitmotif', 'horn', 'violin', 'bars', 'waltz', 'galop', 'overture', 'burgmüller', 'musician', 'sound'],
    q: ['music', 'score', 'composer', 'orchestra', 'tune', 'melody', 'song', 'sound', 'музык', 'партитур', 'композит', 'адан', 'оркестр', 'мелоди', 'мотив', 'вальс', 'звук', 'увертюр', 'скрипк', 'валторн', 'песн'], rel: ['pit'] },
  { id: 'pit', label: 'the orchestra pit', en: ['pit', 'conductor', 'orchestra'], q: ['pit', 'conductor', 'яма', 'оркестров', 'дирижер'], rel: ['music'] },
  { id: 'dance', label: 'the dancing', en: ['pointe', 'arabesque', 'step', 'technique', 'pas de', 'jeté', 'variation', 'solo', 'leap', 'ballon', 'adagio', 'corps de ballet', 'entrechat'],
    q: ['dance', 'dancing', 'step', 'pointe', 'arabesque', 'technique', 'танец', 'танц', 'пуант', 'арабеск', 'техник', 'прыж', 'вариаци', 'кордебалет', 'селедк', 'па-де-'], rel: ['choreo'] },
  { id: 'choreo', label: 'choreography', en: ['choreograph', 'coralli', 'perrot', 'petipa', 'staging', 'revival', 'notation', 'justamant', 'sergeyev'],
    q: ['choreograph', 'staging', 'хореограф', 'постанов', 'коралли', 'перро', 'петипа', 'нотаци', 'запис'], rel: ['dance', 'versions'] },
  { id: 'mad', label: 'the mad scene', en: ['mad', 'madness', 'insane', 'asylum', 'psychiatric', 'reason'], q: ['mad', 'madness', 'insane', 'безум', 'сумасш', 'сошла', 'психиатр', 'с ума'], rel: ['death'] },
  { id: 'death', label: 'death and the Wilis', en: ['wili', 'ghost', 'grave', 'dead', 'death', 'die', 'spirit', 'tomb', 'myrtha', 'night', 'vampire'],
    q: ['wili', 'ghost', 'grave', 'death', 'spirit', 'вилис', 'виллис', 'призрак', 'могил', 'смерт', 'умер', 'мертв', 'дух', 'ночь', 'ночн', 'мирт'], rel: ['act2', 'myth'] },
  { id: 'myth', label: 'folklore', en: ['heine', 'legend', 'folklore', 'slav', 'myth', 'superstition', 'lyser', 'tale'], q: ['legend', 'folklore', 'myth', 'легенд', 'фольклор', 'миф', 'гейне', 'сказ', 'поверь', 'славян'], rel: ['death', 'story'] },
  { id: 'love', label: 'love and betrayal', en: ['love', 'betray', 'deceiv', 'ring', 'sword', 'engaged', 'fiancée', 'lover', 'forgive', 'daisy', 'petals', 'heart'],
    q: ['love', 'betray', 'lie', 'любов', 'любит', 'измен', 'обман', 'предат', 'кольц', 'меч', 'невест', 'прощ', 'ромашк', 'сердц'], rel: ['albrecht'] },
  { id: 'class', label: 'class and money', en: ['peasant', 'noble', 'duke', 'prince', 'social class', 'upper-class', 'aristocra', 'patron', 'mistress', 'money', 'contract', 'salary', 'rich', 'poor', 'working-class', 'courland'],
    q: ['class', 'money', 'rich', 'poor', 'peasant', 'noble', 'крестьян', 'дворян', 'знат', 'герцог', 'князь', 'класс', 'аристократ', 'покровит', 'деньг', 'бедн', 'богат', 'содерж'], rel: ['women'] },
  { id: 'women', label: 'women on stage', en: ['woman', 'women', 'feminis', 'female', 'gender', 'girl', 'mistress', 'answer back'], q: ['woman', 'women', 'feminism', 'gender', 'женщин', 'феминиз', 'гендер', 'девушк', 'девочк'], rel: ['class'] },
  { id: 'design', label: 'sets and costumes', en: ['costume', 'dress', 'tutu', 'design', 'givenchy', 'set', 'scenery', 'painter', 'ciceri', 'benois', 'backcloth', 'wings', 'decor', 'lami'],
    q: ['costume', 'dress', 'tutu', 'design', 'set', 'scenery', 'костюм', 'плать', 'пачк', 'декорац', 'художник', 'сценограф', 'дизайн', 'кулис'], rel: ['light', 'machinery'] },
  { id: 'light', label: 'stage light', en: ['gas', 'light', 'lamp', 'moonlight', 'flame', 'gaslight', 'limelight', 'candle', 'electric'], q: ['light', 'lighting', 'lit', 'lamp', 'gas', 'moon', 'свет', 'газ', 'ламп', 'лун', 'плам', 'освещ', 'свеч'], rel: ['machinery', 'design'] },
  { id: 'machinery', label: 'stage machinery', en: ['machinery', 'trap', 'flying', 'wires', 'cage', 'flies', 'stage machin', 'backstage', 'trapdoor', 'gauze'], q: ['machinery', 'trap', 'flying', 'backstage', 'машинер', 'механ', 'люк', 'полет', 'летал', 'закулис', 'трос', 'тюл'], rel: ['light'] },
  { id: 'building', label: 'the theatre building', en: ['theatre', 'hall', 'auditorium', 'boxes', 'opera house', 'peletier', 'architect', 'debret', 'tier', 'foyer', 'facade', 'parterre', 'garnier'],
    q: ['theatre', 'theater', 'hall', 'building', 'architecture', 'театр', 'зал', 'ложи', 'ложа', 'здан', 'архитект', 'фойе', 'фасад', 'партер', 'пелетье'], rel: ['premiere', 'fire'] },
  { id: 'fire', label: 'the fire of 1873', en: ['fire', 'burned', 'burnt', 'ashes', 'ruins', 'flames', '1873'], q: ['fire', 'burn', 'пожар', 'сгор', 'пепел', 'руин'], rel: ['building'] },
  { id: 'premiere', label: 'the 1841 premiere', en: ['premiere', '1841', 'first night', 'opening night', 'paris opéra', 'académie royale'], q: ['premiere', 'first night', 'премьер', 'перв', 'париж', '1841'], rel: ['building', 'history'] },
  { id: 'history', label: 'history', en: ['century', 'history', 'romantic', 'court', 'diaghilev', 'vaganova', 'soviet', 'tour', 'era', 'louis'], q: ['history', 'past', 'romantic', 'истор', 'век', 'романтизм', 'романтич', 'прошл', 'дягилев', 'ваганов'], rel: ['premiere'] },
  { id: 'audience', label: 'the audience', en: ['audience', 'spectator', 'clap', 'applause', 'bow', 'curtain call', 'seat', 'ticket', 'watch'], q: ['audience', 'clap', 'applause', 'watch', 'зрител', 'публик', 'аплодис', 'хлопа', 'смотрет', 'поклон', 'билет'], rel: ['basics'] },
  { id: 'basics', label: 'ballet basics', en: ['ballet', 'how to watch', 'act', 'divertissement', 'mime', 'evening', 'what is'], q: ['ballet', 'basics', 'beginner', 'how', 'балет', 'основ', 'новичк', 'начина', 'как устроен', 'что такое'], rel: ['audience', 'mime'] },
  { id: 'mime', label: 'mime', en: ['mime', 'gesture', 'pantomime', 'ballet-pantomime'], q: ['mime', 'gesture', 'мимик', 'пантомим', 'жест'], rel: ['basics'] },
  { id: 'harvest', label: 'the village feast', en: ['harvest', 'vintage', 'grape', 'village', 'feast', 'vintager', 'bacchus', 'galop', 'festival'], q: ['harvest', 'village', 'feast', 'урожа', 'виноград', 'деревн', 'праздн', 'сбор'], rel: ['act1'] },
  { id: 'act1', label: 'Act I', en: ['act i', 'village', 'cottage', 'dawn on the hill'], q: ['act 1', 'act i', 'first act', 'перв акт', 'деревн'], rel: ['harvest'] },
  { id: 'act2', label: 'Act II', en: ['act ii', 'forest', 'glade', 'clearing', 'white act', 'lake', 'midnight'], q: ['act 2', 'act ii', 'second act', 'forest', 'втор акт', 'лес', 'полян', 'белый акт', 'белом акт'], rel: ['death'] },
  { id: 'faith', label: 'faith and the cross', en: ['cross', 'church', 'rosemary', 'christian', 'prayer', 'pagan', 'god'], q: ['cross', 'church', 'religion', 'faith', 'крест', 'церк', 'религ', 'вера', 'молит', 'розмарин', 'язычес'], rel: ['death'] },
  { id: 'versions', label: 'versions', en: ['version', 'production', 'mats ek', 'akram khan', 'masilo', 'ratmansky', 'eifman', 'inger', 'dawson', 'modern', 'contemporary', 'today', 'company'],
    q: ['version', 'production', 'modern', 'contemporary', 'верси', 'постанов', 'современ', 'сегодн', 'матс', 'акрам', 'ратманск', 'эйфман'], rel: ['choreo'] },
  { id: 'russia', label: 'Giselle in Russia', en: ['russia', 'mariinsky', 'bolshoi', 'petersburg', 'soviet', 'moscow', 'imperial'], q: ['russia', 'russian', 'росси', 'русск', 'мариин', 'большо', 'петербург', 'москв', 'совет'], rel: ['history'] },
  { id: 'story', label: 'the story', en: ['libretto', 'gautier', 'saint-georges', 'plot', 'story', 'scene'], q: ['story', 'plot', 'libretto', 'сюжет', 'либретт', 'готье', 'истори', 'о чем', 'про что'], rel: ['myth'] },
  { id: 'giselle', label: 'Giselle herself', en: ['giselle', 'grisi', 'ballerina', 'spessivtseva', 'pavlova', 'markova', 'heroine'], q: ['giselle', 'ballerina', 'жизел', 'балерин', 'гризи', 'павлов', 'спесивц', 'героин'], rel: ['dancer'] },
  { id: 'dancer', label: 'dancers', en: ['dancer', 'danseuse', 'ballerina', 'étoile', 'principal', 'dance class', 'rehearsal'], q: ['dancer', 'ballerina', 'танцовщ', 'танцор', 'артист', 'балерин', 'репетиц', 'класс'], rel: ['giselle'] },
  { id: 'albrecht', label: 'Albrecht', en: ['albrecht', 'albert', 'loys', 'silesia', 'duke'], q: ['albrecht', 'albert', 'альбрехт', 'альберт', 'лойс', 'граф', 'герцог'], rel: ['love'] },
  { id: 'hilarion', label: 'Hilarion', en: ['hilarion', 'hans', 'gamekeeper', 'forester'], q: ['hilarion', 'иларион', 'ганс', 'лесничи'], rel: ['love'] },
  { id: 'myrtha', label: 'Myrtha', en: ['myrtha', 'queen of the wilis', 'moyna', 'zulme'], q: ['myrtha', 'мирт', 'королев'], rel: ['death'] },
  { id: 'berthe', label: 'Berthe and Bathilde', en: ['berthe', 'bathilde', 'mother', 'father'], q: ['berthe', 'bathilde', 'mother', 'берт', 'батильд', 'мать', 'мама', 'отец', 'отц'], rel: ['class'] },
  { id: 'lifar', label: 'Serge Lifar', en: ['lifar'], q: ['lifar', 'лифар'], rel: ['history'] },
  { id: 'critics', label: 'critics and scholars', en: ['review', 'critic', 'scholar', 'macaulay', 'smith', 'guest', 'beaumont', 'press', 'la presse'], q: ['review', 'critic', 'scholar', 'рецензи', 'критик', 'исследоват', 'учен', 'пресс'], rel: ['history'] },
  { id: 'pictures', label: 'prints and pictures', en: ['print', 'engraving', 'lithograph', 'picture', 'painting', 'degas', 'photograph'], q: ['picture', 'print', 'image', 'painting', 'картин', 'гравюр', 'литограф', 'изображ', 'фото', 'дега'], rel: ['design'] },
];

// Words that carry no meaning for a search, in both languages.
export const STOP = new Set('a an the of in on at to and or for about with from is are was what how why who where про о об в во на и или для с со из как что почему кто где это такое ли же бы не'.split(' '));
// Je suis le spectre d'une rose que tu portais hier au bal.
