(function () {
  const people = {
    yunseul: { name: "윤슬", color: "#e85d45" },
    dongyeon: { name: "동연", color: "#32357f" },
    seoyeon: { name: "서연", color: "#c47b4a" },
    yujin: { name: "유진", color: "#2f6f5e" },
    doyun: { name: "도윤", color: "#6d5bd0" },
    jia: { name: "지아", color: "#b4536a" },
    siwoo: { name: "시우", color: "#3d6b8c" }
  };

  const books = [
    {
      id: "pride",
      title: "오만과 편견",
      titleEn: "Pride and Prejudice",
      author: "제인 오스틴",
      authorEn: "Jane Austen",
      year: 1813,
      genre: "소설",
      tags: ["소설"],
      rating: 4.8,
      readers: 1284,
      c1: "#f3b49a",
      c2: "#d97862",
      fg: "#5a2e2a",
      cover: "img/pride.jpg",
      domain: "제인 오스틴(1775–1817). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "시골 마을에 돈 많은 총각이 이사 오자, 가문들의 계산이 먼저 움직입니다. 엘리자베스 베넷의 눈으로 자존심과 오해가 어떻게 사랑을 늦추는지 읽는 소설입니다.",
      prompts: [
        "첫 문장은 진실일까요, 동네 사람들의 편견일까요?",
        "Mrs. Bennet를 웃기는 사람으로만 봐도 될까요?",
        "Darcy는 왜 춤을 거절하면서 그 방을 평가하나요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "네더필드가 세놓이다",
          note: "롱본 마을에 새 임자가 들어올 것이라는 소식이 베넷 부부의 저녁을 흔드는 장면입니다.",
          passages: [
            { id: "pride-1-1", hint: "universally acknowledged는 화자가 믿는 진리라기보다, 세상 사람들이 진리처럼 떠받드는 말이라는 거리가 있어요.", text: "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife." },
            { id: "pride-1-2", hint: "rightful property는 남자를 딸들이 차지할 정당한 소유물로 보는 시선입니다. 칭찬이 아니라 풍자예요.", text: "However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters." },
            { id: "pride-1-3", text: "“My dear Mr. Bennet,” said his lady to him one day, “have you heard that Netherfield Park is let at last?”" },
            { id: "pride-1-4", text: "Mr. Bennet replied that he had not." },
            { id: "pride-1-5", text: "“But it is,” returned she; “for Mrs. Long has just been here, and she told me all about it.”" },
            { id: "pride-1-6", text: "Mr. Bennet made no answer." },
            { id: "pride-1-7", text: "“Do not you want to know who has taken it?” cried his wife, impatiently." },
            { id: "pride-1-8", text: "“_You_ want to tell me, and I have no objection to hearing it.”" },
            { id: "pride-1-9", text: "This was invitation enough." },
            { id: "pride-1-10", hint: "to be sure는 ‘확인하고 싶다’가 아니라 ‘정말이지, 틀림없이’에 가깝습니다.", text: "“Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year. What a fine thing for our girls!”" },
            { id: "pride-1-11", text: "“My dear Mr. Bennet,” replied his wife, “how can you be so tiresome? You must know that I am thinking of his marrying one of them.”" },
            { id: "pride-1-12", text: "“Design? Nonsense, how can you talk so! But it is very likely that he _may_ fall in love with one of them, and therefore you must visit him as soon as he comes.”" }
          ]
        },
        {
          no: 2,
          label: "Chapter III",
          title: "메리턴 무도회",
          note: "마을이 빙리와 다지를 처음 보는 밤입니다. 호감은 반나절도 가지 않습니다.",
          passages: [
            { id: "pride-2-1", text: "Mr. Bingley was good-looking and gentlemanlike: he had a pleasant countenance, and easy, unaffected manners." },
            { id: "pride-2-2", text: "His sisters were fine women, with an air of decided fashion." },
            { id: "pride-2-3", hint: "ten thousand a year는 연수입 만 파운드. 당시로서는 엄청난 재산이라 방이 먼저 술렁입니다.", text: "His brother-in-law, Mr. Hurst, merely looked the gentleman; but his friend Mr. Darcy soon drew the attention of the room by his fine, tall person, handsome features, noble mien, and the report, which was in general circulation within five minutes after his entrance, of his having ten thousand a year." },
            { id: "pride-2-4", hint: "above his company는 함께 있는 사람들보다 자신을 위에 둔다는 뜻입니다.", text: "The gentlemen pronounced him to be a fine figure of a man, the ladies declared he was much handsomer than Mr. Bingley, and he was looked at with great admiration for about half the evening, till his manners gave a disgust which turned the tide of his popularity; for he was discovered to be proud, to be above his company, and above being pleased; and not all his large estate in Derbyshire could save him from having a most forbidding, disagreeable countenance, and being unworthy to be compared with his friend." },
            { id: "pride-2-5", text: "What a contrast between him and his friend!" },
            { id: "pride-2-6", text: "Mr. Darcy danced only once with Mrs. Hurst and once with Miss Bingley, declined being introduced to any other lady, and spent the rest of the evening in walking about the room, speaking occasionally to one of his own party." },
            { id: "pride-2-7", text: "He was the proudest, most disagreeable man in the world, and everybody hoped that he would never come there again." },
            { id: "pride-2-8", text: "“Come, Darcy,” said he, “I must have you dance. I hate to see you standing about by yourself in this stupid manner. You had much better dance.”" },
            { id: "pride-2-9", text: "“I certainly shall not. You know how I detest it, unless I am particularly acquainted with my partner. At such an assembly as this, it would be insupportable. Your sisters are engaged, and there is not another woman in the room whom it would not be a punishment to me to stand up with.”" },
            { id: "pride-2-10", text: "“I would not be so fastidious as you are,” cried Bingley, “for a kingdom! Upon my honour, I never met with so many pleasant girls in my life as I have this evening; and there are several of them, you see, uncommonly pretty.”" }
          ]
        }
      ]
    },
    {
      id: "frank",
      title: "프랑켄슈타인",
      titleEn: "Frankenstein",
      author: "메리 셸리",
      authorEn: "Mary Shelley",
      year: 1818,
      genre: "고딕",
      tags: ["고딕"],
      rating: 4.7,
      readers: 986,
      c1: "#31456f",
      c2: "#7eb8b0",
      fg: "#f4f7ff",
      domain: "메리 셸리(1797–1851). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "북극으로 가는 편지의 설렘으로 시작해, 생명에 불을 붙이려는 집착으로 번집니다. 발견의 언어가 어떻게 공포가 되는지 같이 읽어 보세요.",
      prompts: [
        "월튼의 delight는 순수할까요, 이미 과열되어 있을까요?",
        "노란 눈이 뜨는 순간, 빅터는 무엇을 기대했고 무엇을 봤나요?",
        "beautiful과 horrid가 한 문장에 있는 이유를 이야기해 봐요."
      ],
      chapters: [
        {
          no: 1,
          label: "Letter I",
          title: "월튼의 편지",
          note: "탐험가 로버트 월튼이 누이 마거릿에게 쓰는 편지입니다. 소설의 바깥 틀이에요.",
          passages: [
            { id: "frank-1-1", hint: "evil forebodings는 누이가 미리 품고 있던 불길한 예감입니다.", text: "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings." },
            { id: "frank-1-2", text: "I arrived here yesterday, and my first task is to assure my dear sister of my welfare and increasing confidence in the success of my undertaking." },
            { id: "frank-1-3", text: "I am already far north of London, and as I walk in the streets of Petersburgh, I feel a cold northern breeze play upon my cheeks, which braces my nerves and fills me with delight." },
            { id: "frank-1-4", text: "Do you understand this feeling?" },
            { id: "frank-1-5", text: "This breeze, which has travelled from the regions towards which I am advancing, gives me a foretaste of those icy climes." },
            { id: "frank-1-6", text: "Inspirited by this wind of promise, my daydreams become more fervent and vivid." },
            { id: "frank-1-7", text: "I try in vain to be persuaded that the pole is the seat of frost and desolation; it ever presents itself to my imagination as the region of beauty and delight." }
          ]
        },
        {
          no: 2,
          label: "Chapter V",
          title: "노란 눈",
          note: "빅터 프랑켄슈타인이 만든 존재에게 생명을 불어넣는 11월의 밤입니다.",
          passages: [
            { id: "frank-2-1", text: "It was on a dreary night of November that I beheld the accomplishment of my toils." },
            { id: "frank-2-2", hint: "infuse a spark of being은 생명 없는 것에 존재의 불꽃을 불어넣는다는 말입니다.", text: "With an anxiety that almost amounted to agony, I collected the instruments of life around me, that I might infuse a spark of being into the lifeless thing that lay at my feet." },
            { id: "frank-2-3", text: "It was already one in the morning; the rain pattered dismally against the panes, and my candle was nearly burnt out, when, by the glimmer of the half-extinguished light, I saw the dull yellow eye of the creature open; it breathed hard, and a convulsive motion agitated its limbs." },
            { id: "frank-2-4", text: "How can I describe my emotions at this catastrophe, or how delineate the wretch whom with such infinite pains and care I had endeavoured to form?" },
            { id: "frank-2-5", text: "His limbs were in proportion, and I had selected his features as beautiful." },
            { id: "frank-2-6", text: "Beautiful! Great God!" },
            { id: "frank-2-7", text: "His yellow skin scarcely covered the work of muscles and arteries beneath; his hair was of a lustrous black, and flowing; his teeth of a pearly whiteness; but these luxuriances only formed a more horrid contrast with his watery eyes, that seemed almost of the same colour as the dun-white sockets in which they were set, his shrivelled complexion and straight black lips." }
          ]
        }
      ]
    },
    {
      id: "jane",
      title: "제인 에어",
      titleEn: "Jane Eyre",
      author: "샬럿 브론테",
      authorEn: "Charlotte Brontë",
      year: 1847,
      genre: "소설",
      tags: ["소설"],
      rating: 4.8,
      readers: 1102,
      cover: "img/jane.jpg",
      c1: "#8eaa9d",
      c2: "#d9c7b0",
      fg: "#1d332c",
      domain: "샬럿 브론테(1816–1855). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "걸을 수 없는 겨울날, 열 살 제인은 리드 가문의 벽난로 밖에 앉아 있습니다. 아이라는 이유로 침묵을 강요받는 목소리가 어떻게 스스로를 지키는지 보는 이야기입니다.",
      prompts: [
        "제인이 산책이 취소되어 기쁜 이유는 무엇일까요?",
        "리드 부인의 말에서 누가 ‘아이’로 정의되나요?",
        "붉은 방은 벌일까요, 유령의 방일까요, 둘 다일까요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "걸을 수 없는 날",
          note: "외가 게이트헤드에서 자란 제인 에어의 첫 장면입니다.",
          passages: [
            { id: "jane-1-1", text: "There was no possibility of taking a walk that day." },
            { id: "jane-1-2", hint: "out of the question은 ‘질문이 아니다’가 아니라 ‘도저히 불가능하다’입니다.", text: "We had been wandering, indeed, in the leafless shrubbery an hour in the morning; but since dinner (Mrs. Reed, when there was no company, dined early) the cold winter wind had brought with it clouds so sombre, and a rain so penetrating, that further outdoor exercise was now out of the question." },
            { id: "jane-1-3", text: "I was glad of it: I never liked long walks, especially on chilly afternoons: dreadful to me was the coming home in the raw twilight, with nipped fingers and toes, and a heart saddened by the chidings of Bessie, the nurse, and humbled by the consciousness of my physical inferiority to Eliza, John, and Georgiana Reed." },
            { id: "jane-1-4", text: "“What does Bessie say I have done?” I asked." },
            { id: "jane-1-5", hint: "taking up her elders는 어른의 말에 대들거나 따지고 든다는 뜻입니다.", text: "“Jane, I don’t like cavillers or questioners; besides, there is something truly forbidding in a child taking up her elders in that manner. Be seated somewhere; and until you can speak pleasantly, remain silent.”" }
          ]
        },
        {
          no: 2,
          label: "Chapter II",
          title: "붉은 방",
          note: "제인이 갇히는 방입니다. 죽은 리드 씨의 침실이기도 해요.",
          passages: [
            { id: "jane-2-1", hint: "turn to account는 쓸모없이 두던 것을 요긴하게 써먹는다는 말이에요.", text: "The red-room was a square chamber, very seldom slept in, I might say never, indeed, unless when a chance influx of visitors at Gateshead Hall rendered it necessary to turn to account all the accommodation it contained: yet it was one of the largest and stateliest chambers in the mansion." },
            { id: "jane-2-2", text: "A bed supported on massive pillars of mahogany, hung with curtains of deep red damask, stood out like a tabernacle in the centre; the two large windows, with their blinds always drawn down, were half shrouded in festoons and falls of similar drapery; the carpet was red; the table at the foot of the bed was covered with a crimson cloth; the walls were a soft fawn colour with a blush of pink in it; the wardrobe, the toilet-table, the chairs were of darkly polished old mahogany." },
            { id: "jane-2-3", text: "Out of these deep surrounding shades rose high, and glared white, the piled-up mattresses and pillows of the bed, spread with a snowy Marseilles counterpane." },
            { id: "jane-2-4", text: "Scarcely less prominent was an ample cushioned easy-chair near the head of the bed, also white, with a footstool before it; and looking, as I thought, like a pale throne." }
          ]
        }
      ]
    },
    {
      id: "dorian",
      title: "도리언 그레이의 초상",
      titleEn: "The Picture of Dorian Gray",
      author: "오스카 와일드",
      authorEn: "Oscar Wilde",
      year: 1890,
      genre: "고딕",
      tags: ["고딕"],
      rating: 4.6,
      readers: 864,
      c1: "#1f6b4a",
      c2: "#e4c56b",
      fg: "#f7f3e6",
      domain: "오스카 와일드(1854–1900). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "장미와 라일락 향으로 가득 찬 작업실에서, 아름다운 초상화가 완성됩니다. 그 아름다움을 자기 것으로 붙들고 싶은 소원이 이야기의 거래가 됩니다.",
      prompts: [
        "작업실 묘사에서 감각은 왜 이렇게 과하게 쌓일까요?",
        "젊음을 그림에게 넘기겠다는 말은 소원일까요, 거래일까요?",
        "Basil은 왜 그 소원을 불편해할까요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "향기 가득한 작업실",
          note: "화가 바질 홀워드의 작업실. 헨리 경이 소파에 기대 있습니다.",
          passages: [
            { id: "dorian-1-1", text: "The studio was filled with the rich odour of roses, and when the light summer wind stirred amidst the trees of the garden, there came through the open door the heavy scent of the lilac, or the more delicate perfume of the pink-flowering thorn." },
            { id: "dorian-1-2", text: "The sullen murmur of the bees shouldering their way through the long unmown grass, or circling with monotonous insistence round the dusty gilt horns of the straggling woodbine, seemed to make the stillness more oppressive." },
            { id: "dorian-1-3", hint: "bourdon note는 오르간의 가장 낮고 지속되는 음입니다. 런던의 소음이 멀리서 웅웅대는 소리로 들린다는 말이에요.", text: "The dim roar of London was like the bourdon note of a distant organ." },
            { id: "dorian-1-4", text: "In the centre of the room, clamped to an upright easel, stood the full-length portrait of a young man of extraordinary personal beauty, and in front of it, some little distance away, was sitting the artist himself, Basil Hallward, whose sudden disappearance some years ago caused, at the time, such public excitement and gave rise to so many strange conjectures." }
          ]
        },
        {
          no: 2,
          label: "Chapter II",
          title: "그림이 대신 늙는다면",
          note: "도리언이 자기 초상화를 보며 내뱉는 소원입니다.",
          passages: [
            { id: "dorian-2-1", text: "“How sad it is!” murmured Dorian Gray with his eyes still fixed upon his own portrait." },
            { id: "dorian-2-2", text: "“How sad it is! I shall grow old, and horrible, and dreadful.”" },
            { id: "dorian-2-3", text: "“But this picture will remain always young.”" },
            { id: "dorian-2-4", text: "“It will never be older than this particular day of June.”" },
            { id: "dorian-2-5", text: "“If it were only the other way!”" },
            { id: "dorian-2-6", text: "“If it were I who was to be always young, and the picture that was to grow old!”" },
            { id: "dorian-2-7", text: "“For that—for that—I would give everything!”" },
            { id: "dorian-2-8", text: "“Yes, there is nothing in the whole world I would not give!”" },
            { id: "dorian-2-9", hint: "영혼을 주겠다는 말은 나중에 그림이 실제로 짊어지는 대가가 됩니다. 아직 도리언은 그 무게를 모릅니다.", text: "“I would give my soul for that!”" }
          ]
        }
      ]
    },
    {
      id: "alice",
      title: "이상한 나라의 앨리스",
      titleEn: "Alice’s Adventures in Wonderland",
      author: "루이스 캐럴",
      authorEn: "Lewis Carroll",
      year: 1865,
      genre: "환상",
      tags: ["환상"],
      rating: 4.7,
      readers: 1430,
      c1: "#7eb6e6",
      c2: "#f4c1d4",
      fg: "#16324e",
      cover: "img/alice.jpg",
      domain: "루이스 캐럴(1832–1898). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "그림도 대화도 없는 책에 질린 앨리스 앞으로, 조끼 주머니에서 시계를 꺼내는 토끼가 지나갑니다. 규칙을 의심하는 아이가 구멍 속으로 들어가는 이야기입니다.",
      prompts: [
        "그림과 대화가 없는 책은 왜 쓸모없다고 느낄까요?",
        "토끼가 늦었다고 말하는 걸 앨리스는 왜 자연스럽게 받아들일까요?",
        "DRINK ME 앞에서 앨리스는 용감한가요, 조심스러운가요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "강둑과 토끼",
          note: "언니 옆에서 심심해진 앨리스의 오후입니다.",
          passages: [
            { id: "alice-1-1", hint: "원문에는 thought Alice 뒤에 쉼표가 없습니다. 이 판본의 문장부호를 그대로 두었습니다.", text: "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?”" },
            { id: "alice-1-2", text: "So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her." },
            { id: "alice-1-3", hint: "out of the way는 여기서 ‘길 밖’이 아니라 ‘이상한, 상식을 벗어난’입니다.", text: "There was nothing so _very_ remarkable in that; nor did Alice think it so _very_ much out of the way to hear the Rabbit say to itself, “Oh dear! Oh dear! I shall be late!” (when she thought it over afterwards, it occurred to her that she ought to have wondered at this, but at the time it all seemed quite natural); but when the Rabbit actually _took a watch out of its waistcoat-pocket_, and looked at it, and then hurried on, Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it, and burning with curiosity, she ran across the field after it, and fortunately was just in time to see it pop down a large rabbit-hole under the hedge." }
          ]
        },
        {
          no: 2,
          label: "Chapter I",
          title: "작은 병의 글씨",
          note: "같은 장의 이어지는 장면입니다. 문을 열 열쇠를 놓친 앨리스가 테이블로 돌아옵니다.",
          passages: [
            { id: "alice-2-1", text: "There seemed to be no use in waiting by the little door, so she went back to the table, half hoping she might find another key on it, or at any rate a book of rules for shutting people up like telescopes: this time she found a little bottle on it, (“which certainly was not here before,” said Alice,) and round the neck of the bottle was a paper label, with the words “DRINK ME,” beautifully printed on it in large letters." },
            { id: "alice-2-2", text: "It was all very well to say “Drink me,” but the wise little Alice was not going to do _that_ in a hurry." },
            { id: "alice-2-3", text: "However, this bottle was _not_ marked “poison,” so Alice ventured to taste it, and finding it very nice, (it had, in fact, a sort of mixed flavour of cherry-tart, custard, pine-apple, roast turkey, toffee, and hot buttered toast,) she very soon finished it off." },
            { id: "alice-2-4", text: "“What a curious feeling!” said Alice; “I must be shutting up like a telescope.”" },
            { id: "alice-2-5", text: "And so it was indeed: she was now only ten inches high, and her face brightened up at the thought that she was now the right size for going through the little door into that lovely garden." }
          ]
        }
      ]
    },
    {
      id: "holmes",
      title: "보헤미아 스캔들",
      titleEn: "A Scandal in Bohemia",
      author: "아서 코넌 도일",
      authorEn: "Arthur Conan Doyle",
      year: 1891,
      genre: "추리",
      tags: ["추리"],
      rating: 4.9,
      readers: 1511,
      c1: "#d39a55",
      c2: "#f3e2c4",
      fg: "#3a2614",
      domain: "아서 코넌 도일(1859–1930). 대한민국에서 저작권이 만료된 작품입니다.",
      blurb: "왓슨에게 아이린 애들러는 이름이 아니라 ‘그 여자’로만 남습니다. 감정을 결함처럼 다루는 홈즈가, 보는 것과 관찰하는 것의 차이도 같은 장에서 보여 줍니다.",
      prompts: [
        "the woman은 왜 ‘한 여자’로 번역하면 부족할까요?",
        "홈즈는 사랑을 왜 렌즈의 금에 비유할까요?",
        "열일곱 개의 계단은 똑똑함의 증거일까요, 집착의 증거일까요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "그 여자",
          note: "왓슨이 아이린 애들러를 회고하며 이야기를 엽니다.",
          passages: [
            { id: "holmes-1-1", hint: "always the woman. 관사 the가 ‘수많은 여자 가운데 유일한 그 사람’을 가리킵니다.", text: "To Sherlock Holmes she is always _the_ woman." },
            { id: "holmes-1-2", text: "I have seldom heard him mention her under any other name." },
            { id: "holmes-1-3", text: "In his eyes she eclipses and predominates the whole of her sex." },
            { id: "holmes-1-4", text: "It was not that he felt any emotion akin to love for Irene Adler." },
            { id: "holmes-1-5", text: "All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind." },
            { id: "holmes-1-6", text: "He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position." },
            { id: "holmes-1-7", text: "He never spoke of the softer passions, save with a gibe and a sneer." },
            { id: "holmes-1-8", text: "They were admirable things for the observer—excellent for drawing the veil from men’s motives and actions." },
            { id: "holmes-1-9", text: "Grit in a sensitive instrument, or a crack in one of his own high-power lenses, would not be more disturbing than a strong emotion in a nature such as his." },
            { id: "holmes-1-10", text: "And yet there was but one woman to him, and that woman was the late Irene Adler, of dubious and questionable memory." }
          ]
        },
        {
          no: 2,
          label: "Chapter I",
          title: "보는 것과 관찰하는 것",
          note: "같은 장의 뒤쪽. 의뢰인이 오기 전, 홈즈가 왓슨의 습관을 짚습니다.",
          passages: [
            { id: "holmes-2-1", text: "“You see, but you do not observe. The distinction is clear.”" },
            { id: "holmes-2-2", text: "“For example, you have frequently seen the steps which lead up from the hall to this room.”" },
            { id: "holmes-2-3", text: "“Frequently.”" },
            { id: "holmes-2-4", text: "“How often?”" },
            { id: "holmes-2-5", text: "“Well, some hundreds of times.”" },
            { id: "holmes-2-6", text: "“Then how many are there?”" },
            { id: "holmes-2-7", text: "“How many? I don’t know.”" },
            { id: "holmes-2-8", text: "“Quite so! You have not observed. And yet you have seen. That is just my point.”" },
            { id: "holmes-2-9", text: "“Now, I know that there are seventeen steps, because I have both seen and observed.”" },
            { id: "holmes-2-10", hint: "theorise before one has data. 자료 없이 이론부터 세우면, 사실을 이론에 끼워 맞추게 된다는 경고입니다.", text: "“It is a capital mistake to theorise before one has data. Insensibly one begins to twist facts to suit theories, instead of theories to suit facts.”" }
          ]
        }
      ]
    },
    {
      id: "cities",
      title: "두 도시 이야기",
      titleEn: "A Tale of Two Cities",
      author: "찰스 디킨스",
      authorEn: "Charles Dickens",
      year: 1859,
      genre: "역사",
      tags: ["역사"],
      rating: 4.6,
      readers: 742,
      cover: "img/cities.jpg",
      c1: "#8e3d4a",
      c2: "#d9d3ef",
      fg: "#fffaf7",
      domain: "찰스 디킨스(1812–1870). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "가장 좋은 시절이자 가장 나쁜 시절. 런던과 파리를 오가는 혁명의 이야기이고, 마지막에는 한 사람이 다른 사람의 자리를 대신하며 문장을 남깁니다.",
      prompts: [
        "best와 worst를 한 문장에 둔 이유는 무엇일까요?",
        "the other way는 왜 지옥이라고 직접 말하지 않을까요?",
        "마지막 문장의 better는 누구를 위한 나음일까요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Book I, Chapter I",
          title: "가장 좋은 시절",
          note: "1775년, 영국과 프랑스를 동시에 열어 보이는 첫 장입니다.",
          passages: [
            { id: "cities-1-1", hint: "한 문장입니다. 쉼표로 숨만 고르며, 반대말이 짝을 이룹니다.", text: "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair, we had everything before us, we had nothing before us, we were all going direct to Heaven, we were all going direct the other way--in short, the period was so far like the present period, that some of its noisiest authorities insisted on its being received, for good or for evil, in the superlative degree of comparison only." },
            { id: "cities-1-2", text: "There were a king with a large jaw and a queen with a plain face, on the throne of England; there were a king with a large jaw and a queen with a fair face, on the throne of France." },
            { id: "cities-1-3", hint: "loaves and fishes는 오병이어의 빵과 물고기. 여기서는 기득권이 붙들고 있는 특권을 비꼰 말입니다.", text: "In both countries it was clearer than crystal to the lords of the State preserves of loaves and fishes, that things in general were settled for ever." }
          ]
        },
        {
          no: 2,
          label: "마지막 장",
          title: "더 나은 안식",
          note: "시드니 카턴이 다른 사람을 대신해 단두대에 서며 남기는 말입니다. 앞의 혁명 이야기는 접어 두고, 이 문장만 먼저 번역해 봐도 좋습니다.",
          passages: [
            { id: "cities-2-1", hint: "I do와 I go to는 목적어가 문장 안에 없습니다. 그가 하려는 일과 그가 가는 곳이 독자에게 이미 알려져 있어요.", text: "“It is a far, far better thing that I do, than I have ever done; it is a far, far better rest that I go to than I have ever known.”" }
          ]
        }
      ]
    },
    {
      id: "heights",
      title: "폭풍의 언덕",
      titleEn: "Wuthering Heights",
      author: "에밀리 브론테",
      authorEn: "Emily Brontë",
      year: 1847,
      genre: "고딕",
      tags: ["고딕"],
      rating: 4.7,
      readers: 905,
      c1: "#6d5a78",
      c2: "#e4cbb8",
      fg: "#fffaf6",
      domain: "에밀리 브론테(1818–1848). 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "세입자가 황야의 집주인을 찾아가고, 그 집의 오래된 사랑이 나중에 유모의 입을 통해 터져 나옵니다. 다정함보다 동일시에 가까운 사랑의 문장들입니다.",
      prompts: [
        "Lockwood는 Heathcliff를 왜 capital fellow라고 부를까요?",
        "영혼이 같다는 말과 내가 곧 너라는 말은 어떻게 다를까요?",
        "바위처럼 필요한 사랑은 기쁜 사랑일까요?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "1801년의 방문",
          note: "세입자 록우드가 집주인 히스클리프를 처음 찾아갑니다.",
          passages: [
            { id: "heights-1-1", text: "1801—I have just returned from a visit to my landlord—the solitary neighbour that I shall be troubled with." },
            { id: "heights-1-2", text: "This is certainly a beautiful country!" },
            { id: "heights-1-3", text: "In all England, I do not believe that I could have fixed on a situation so completely removed from the stir of society." },
            { id: "heights-1-4", hint: "misanthropist’s Heaven은 사람을 싫어하는 사람에게는 낙원일 고립입니다.", text: "A perfect misanthropist’s Heaven—and Mr. Heathcliff and I are such a suitable pair to divide the desolation between us." },
            { id: "heights-1-5", hint: "여기서 capital은 ‘수도’나 ‘자본’이 아니라 ‘아주 괜찮은, 뛰어난’이라는 옛 구어입니다.", text: "A capital fellow!" },
            { id: "heights-1-6", text: "He little imagined how my heart warmed towards him when I beheld his black eyes withdraw so suspiciously under their brows, as I rode up, and when his fingers sheltered themselves, with a jealous resolution, still further in his waistcoat, as I announced my name." },
            { id: "heights-1-7", text: "“Mr. Heathcliff?” I said." },
            { id: "heights-1-8", text: "A nod was the answer." },
            { id: "heights-1-9", text: "“Mr. Lockwood, your new tenant, sir. I do myself the honour of calling as soon as possible after my arrival, to express the hope that I have not inconvenienced you by my perseverance in soliciting the occupation of Thrushcross Grange: I heard yesterday you had had some thoughts—”" },
            { id: "heights-1-10", text: "“Thrushcross Grange is my own, sir,” he interrupted, wincing. “I should not allow any one to inconvenience me, if I could hinder it—walk in!”" }
          ]
        },
        {
          no: 2,
          label: "캐서린의 말",
          title: "나는 히스클리프다",
          note: "캐서린이 유모 넬리에게 에드거 린턴과 히스클리프를 비교하며 털어놓는 밤입니다.",
          passages: [
            { id: "heights-2-1", text: "“Whatever our souls are made of, his and mine are the same; and Linton’s is as different as a moonbeam from lightning, or frost from fire.”" },
            { id: "heights-2-2", text: "If all else perished, and _he_ remained, _I_ should still continue to be; and if all else remained, and he were annihilated, the universe would turn to a mighty stranger: I should not seem a part of it." },
            { id: "heights-2-3", text: "My love for Linton is like the foliage in the woods: time will change it, I’m well aware, as winter changes the trees." },
            { id: "heights-2-4", text: "My love for Heathcliff resembles the eternal rocks beneath: a source of little visible delight, but necessary." },
            { id: "heights-2-5", hint: "I am Heathcliff. 사랑이라기보다 존재를 겹쳐 말하는 문장입니다. am에 강세가 있습니다.", text: "Nelly, I _am_ Heathcliff!" },
            { id: "heights-2-6", text: "He’s always, always in my mind: not as a pleasure, any more than I am always a pleasure to myself, but as my own being." }
          ]
        }
      ]
    },
    {
      id: "gatsby",
      title: "위대한 개츠비",
      titleEn: "The Great Gatsby",
      author: "F. 스콧 피츠제럴드",
      authorEn: "F. Scott Fitzgerald",
      year: 1925,
      genre: "소설",
      tags: ["소설"],
      rating: 4.8,
      readers: 1511,
      c1: "#16356a",
      c2: "#c4a46a",
      fg: "#f6f1ea",
      cover: "img/gatsby.jpg?v=2",
      domain: "F. 스콧 피츠제럴드(1896–1940). 1925년 출간본은 미국에서 저작권이 만료된 퍼블릭 도메인입니다.",
      blurb: "닉이 판단을 보류하겠다고 말하는 자리에서 시작해, 초록 불빛을 향해 손을 뻗던 개츠비의 꿈이 물살에 밀려 과거로 돌아오는 장면까지 읽습니다.",
      prompts: [
        "개츠비의 꿈은 욕망일까 야망일까?",
        "초록 불빛은 미래일까, 이미 지난 과거일까?",
        "닉은 정말 판단하지 않는 사람일까?"
      ],
      chapters: [
        {
          no: 1,
          label: "Chapter I",
          title: "아버지의 조언",
          note: "화자 닉 캐러웨이가 사람을 함부로 판단하지 않겠다고 말하는 첫머리입니다.",
          passages: [
            { id: "gatsby-1-1", hint: "vulnerable years는 철없고 쉽게 흔들리던 젊은 시절입니다.", text: "In my younger and more vulnerable years my father gave me some advice that I’ve been turning over in my mind ever since." },
            { id: "gatsby-1-2", text: "“Whenever you feel like criticizing anyone,” he told me, “just remember that all the people in this world haven’t had the advantages that you’ve had.”" },
            { id: "gatsby-1-3", hint: "reserved way는 예약이 아니라, 말은 적어도 서로 뜻이 통한다는 말입니다.", text: "He didn’t say any more, but we’ve always been unusually communicative in a reserved way, and I understood that he meant a great deal more than that." },
            { id: "gatsby-1-4", hint: "reserve all judgements는 판단을 보류한다는 뜻입니다. veteran bores는 남을 지루하게 만드는 데 이골이 난 사람들입니다.", text: "In consequence, I’m inclined to reserve all judgements, a habit that has opened up many curious natures to me and also made me the victim of not a few veteran bores." }
          ]
        },
        {
          no: 2,
          label: "Chapter IX",
          title: "물살을 거슬러",
          note: "소설의 마지막입니다. 개츠비가 믿던 초록 불빛이 어디를 향했는지 닉이 되돌아보는 장면입니다.",
          passages: [
            { id: "gatsby-2-1", text: "And as I sat there brooding on the old, unknown world, I thought of Gatsby’s wonder when he first picked out the green light at the end of Daisy’s dock." },
            { id: "gatsby-2-2", text: "He had come a long way to this blue lawn, and his dream must have seemed so close that he could hardly fail to grasp it." },
            { id: "gatsby-2-3", hint: "obscurity는 도시 너머로 깔린, 잘 보이지 않는 어둠입니다.", text: "He did not know that it was already behind him, somewhere back in that vast obscurity beyond the city, where the dark fields of the republic rolled on under the night." },
            { id: "gatsby-2-4", hint: "orgiastic future는 황홀할 만큼 부풀어 오른 미래입니다. 이 공개본의 표기는 orgiastic입니다.", text: "Gatsby believed in the green light, the orgiastic future that year by year recedes before us." },
            { id: "gatsby-2-5", text: "It eluded us then, but that’s no matter—tomorrow we will run faster, stretch out our arms further … And one fine morning—" },
            { id: "gatsby-2-6", hint: "borne back은 ‘태어나다’가 아닙니다. 물살에 밀려 과거로 되돌아간다는 말입니다.", text: "So we beat on, boats against the current, borne back ceaselessly into the past." }
          ]
        }
      ]
    }
  ];

  const hour = (day, h, m) => Date.UTC(2026, 9, day, h - 9, m);

  const threads = {
    "book:pride": [
      { id: "m1", author: "yunseul", ts: hour(21, 21, 12), text: "첫 문장부터 ‘재산 있는 독신 남자는 아내가 필요하다’고 못 박잖아요. 화자의 진심일까요, 동네를 비꼬는 말일까요?" },
      { id: "m2", author: "dongyeon", ts: hour(21, 21, 26), text: "저는 비꼼 쪽이요. 바로 다음 문장에서 남자를 딸들의 rightful property라고 부르는데, 이미 웃기잖아요." },
      { id: "m3", author: "seoyeon", ts: hour(21, 22, 4), text: "Mrs. Bennet의 조급함은 코믹한데, 딸을 결혼시켜야 집안이 사는 구조라 마냥 웃기지만은 않더라고요." },
      { id: "m4", author: "siwoo", ts: hour(22, 9, 18), text: "무도회에서 Darcy가 반나절 만에 평판이 뒤집히는 속도가 인상적이에요. 연수입 소문이 먼저 방을 돌았으니까요." }
    ],
    "book:frank": [
      { id: "m5", author: "yujin", ts: hour(20, 23, 10), text: "월튼의 편지가 이렇게 설렐 줄 몰랐어요. 북극에서 온 바람이 promise래요." },
      { id: "m6", author: "doyun", ts: hour(21, 0, 2), text: "그 설렘이 나중에 빅터의 집착이랑 겹쳐 보여서 불안해요. delight라는 단어가 둘 다 나와요." },
      { id: "m7", author: "jia", ts: hour(21, 11, 40), text: "노란 눈이 뜨는데 빅터는 그걸 catastrophe라고 불러요. 성공한 순간을 재난으로 명명하는 게 소름이에요." }
    ],
    "book:jane": [
      { id: "m8", author: "seoyeon", ts: hour(19, 20, 15), text: "산책이 취소돼서 제인이 기쁜 이유가 슬퍼요. 집에 돌아오는 길이 이미 혼나기 위한 길이었던 거죠." },
      { id: "m9", author: "yunseul", ts: hour(19, 20, 44), text: "리드 부인이 ‘pleasant하게 말할 수 있을 때까지 침묵하라’고 해요. 아이한테서 질문을 빼앗는 문장 같아요." },
      { id: "m10", author: "dongyeon", ts: hour(20, 8, 5), text: "붉은 방 묘사는 색이 거의 전부 red와 white예요. 피 같은 커튼이랑 눈 같은 침대보. 벌과 유령이 한 방에 있습니다." }
    ],
    "book:dorian": [
      { id: "m11", author: "doyun", ts: hour(18, 19, 20), text: "장미, 라일락, 가시나무. 문을 열자마자 향이 세 겹이에요. 와일드는 왜 이렇게 감각을 쌓을까요?" },
      { id: "m12", author: "jia", ts: hour(18, 19, 48), text: "그 달콤함 바로 뒤에 벌레가 베이지 않은 풀을 헤집는 소리가 고요를 더 숨 막히게 만들어요." },
      { id: "m13", author: "siwoo", ts: hour(22, 13, 2), text: "‘영혼을 주겠다’는 문장, 아직 도리언은 가벼운 감탄처럼 말하는데 독자는 이미 거래를 읽게 되죠." }
    ],
    "book:alice": [
      { id: "m14", author: "yujin", ts: hour(17, 16, 12), text: "그림도 대화도 없는 책은 무슨 소용이냐는 말, 독서 모임에서 하기 살짝 위험한데 솔직해요." },
      { id: "m15", author: "yunseul", ts: hour(17, 16, 40), text: "토끼가 늦었다고 말해도 앨리스는 별로 안 놀라요. 이상한 건 조끼에서 시계를 꺼내는 순간부터죠." },
      { id: "m16", author: "dongyeon", ts: hour(18, 10, 22), text: "DRINK ME 앞에서 일단 독을 확인하는 앨리스가 좋아요. 용감해서 마신 게 아니라, 규칙을 읽고 마신 거예요." }
    ],
    "book:holmes": [
      { id: "m17", author: "siwoo", ts: hour(16, 22, 8), text: "the woman의 the를 살리는 번역이 어려워요. ‘그 여자’도 ‘한 여자’도 뭔가 부족합니다." },
      { id: "m18", author: "doyun", ts: hour(16, 22, 36), text: "사랑을 고배율 렌즈의 금에 비유하는 부분에서 홈즈의 자부가 보여요. 감정은 오류 요인이에요." },
      { id: "m19", author: "seoyeon", ts: hour(21, 15, 47), text: "계단이 열일곱 개라는 걸 아는 게 관찰일까요? 아니면 자기 집 안에서의 통제욕일까요?" }
    ],
    "book:cities": [
      { id: "m20", author: "dongyeon", ts: hour(15, 21, 5), text: "첫 문장이 반대말의 행렬이라 번역하면 리듬이 먼저 무너져요. 뜻을 살릴까요, 반복을 살릴까요?" },
      { id: "m21", author: "jia", ts: hour(15, 21, 33), text: "the other way가 지옥을 에둘러 말하는 것 같아서, 저는 일부러 ‘다른 쪽’이라고만 남겨 봤어요." },
      { id: "m22", author: "yunseul", ts: hour(22, 18, 12), text: "마지막 문장의 better thing은 카턴 자신에게는 죽음인데, 남에게는 삶이죠. ‘더 나은’의 방향이 갈라집니다." }
    ],
    "book:gatsby": [
      { id: "m26", author: "yunseul", ts: hour(23, 19, 12), text: "개츠비의 꿈은 욕망일까요, 야망일까요? 초록 불빛을 보면 이미 늦은 것 같으면서도, 그는 내일 더 빨리 달리겠다고 하잖아요." },
      { id: "m27", author: "dongyeon", ts: hour(23, 19, 40), text: "저는 야망보다 욕망 쪽이에요. 데이지의 부두 끝 불빛은 성공의 증표라기보다, 이미 지나간 것을 붙들겠다는 마음 같아요." },
      { id: "m28", author: "seoyeon", ts: hour(23, 20, 8), text: "닉이 판단을 보류한다고 말해 놓고, 개츠비를 누구보다 오래 설명하는 사람이라는 게 재미있어요." }
    ],
    "book:heights": [
      { id: "m23", author: "yujin", ts: hour(14, 19, 18), text: "록우드가 경계하는 눈빛을 보고 오히려 호감이 올라가요. 오독으로 시작하는 소설 맞죠?" },
      { id: "m24", author: "seoyeon", ts: hour(14, 20, 2), text: "capital fellow가 ‘수도의 신사’가 아니라는 걸 단어장에서 확인하고 다시 읽으니 아이러니가 보여요." },
      { id: "m25", author: "doyun", ts: hour(22, 11, 26), text: "I am Heathcliff는 사랑 고백이라기보다 경계가 지워졌다는 선언 같아요. am에 밑줄을 치고 싶어요." }
    ],
    "club:elizabeth": [
      { id: "c1", author: "yunseul", ts: hour(22, 20, 2), text: "이번 주는 1장만 봐요. 첫 문장 번역을 각자 올리고, 내일 어떤 번역이 풍자에 가까운지 골라 봐요." },
      { id: "c2", author: "dongyeon", ts: hour(22, 20, 21), text: "좋아요. 여기는 비공개니까, 어색한 직역도 그대로 올려도 되죠?" },
      { id: "c3", author: "seoyeon", ts: hour(22, 20, 36), text: "어색한 직역이 오히려 좋아요. 어디를 못 살렸는지가 보여서요." }
    ],
    "club:franken": [
      { id: "c4", author: "yujin", ts: hour(21, 21, 10), text: "비 오는 밤에 5장만 읽어요. 노란 눈 문장은 소리 내어 읽어 보고 오는 걸로." },
      { id: "c5", author: "jia", ts: hour(21, 21, 40), text: "catastrophe를 ‘파국’이라고 할지 ‘재앙’이라고 할지부터 갈리더라고요." }
    ],
    "club:wonder": [
      { id: "c6", author: "siwoo", ts: hour(19, 18, 8), text: "이번 주 과제는 DRINK ME 문단을 아이 말투로, 그리고 재판 기록처럼, 두 벌 번역해 오기예요." },
      { id: "c7", author: "doyun", ts: hour(19, 18, 30), text: "재판 기록 버전은 재미있을 것 같아요. 앨리스가 규칙을 읽는 사람이니까." }
    ]
  };

  const clubs = [
    {
      id: "elizabeth",
      name: "엘리자베스의 서재",
      bookId: "pride",
      chapter: 1,
      intro: "오만과 편견을 한 장씩, 번역을 나란히 놓고 보는 저녁 모임.",
      code: "ELIZA-1813",
      host: "yunseul",
      members: ["yunseul", "dongyeon", "seoyeon", "yujin"],
      prompts: ["이번 문장에서 풍자를 살린 번역은 어느 쪽인가요?", "Mrs. Bennet에게 공감되는 지점이 있나요?"]
    },
    {
      id: "franken",
      name: "비 오는 밤의 프랑켄슈타인",
      bookId: "frank",
      chapter: 2,
      intro: "5장의 창조 장면을 같이 읽고, 단어의 온도를 토론합니다.",
      code: "FRANKEN-1818",
      host: "yujin",
      members: ["yujin", "jia", "doyun", "siwoo"],
      prompts: ["delight와 horror가 어떻게 이어지나요?", "이번 주 문장에서 제일 번역하기 싫은 단어는 뭔가요?"]
    },
    {
      id: "wonder",
      name: "이상한 나라 번역회",
      bookId: "alice",
      chapter: 2,
      intro: "같은 문장을 말투만 바꿔 두 번 번역해 보는 작은 클럽.",
      code: "ALICE-1865",
      host: "siwoo",
      members: ["siwoo", "doyun", "yunseul"],
      prompts: ["아이 말투와 기록체 중 어느 쪽이 원문에 가깝나요?"]
    }
  ];

  const translations = [
    { id: "t1", sentenceId: "pride-1-1", author: "yunseul", style: "의역", likes: 14, text: "세상 사람이 누구나 진리처럼 떠받드는 사실이 있다. 상당한 재산을 가진 독신 남자에게는 반드시 아내가 필요하다는 것이다." },
    { id: "t2", sentenceId: "pride-1-1", author: "dongyeon", style: "직역", likes: 9, text: "좋은 재산을 소유한 독신 남성은 아내를 필요로 한다는 것은, 보편적으로 인정된 진실이다." },
    { id: "t3", sentenceId: "pride-1-1", author: "seoyeon", style: "살롱체", likes: 7, text: "돈 많은 총각은 장가를 가야 한다는 걸, 사람들은 너무 당연하게 믿는다." },
    { id: "t4", sentenceId: "pride-1-2", author: "dongyeon", style: "직역", likes: 6, text: "그런 남자의 감정이나 생각은 그가 이웃에 처음 들어설 때 거의 알려지지 않는다. 그래도 이 진실은 주변 가문들의 마음에 너무 단단히 박혀, 그는 딸들 가운데 누군가의 정당한 재산으로 여겨진다." },
    { id: "t5", sentenceId: "pride-1-2", author: "yunseul", style: "의역", likes: 11, text: "그 남자의 속마음은 아직 아무도 모르는데, 동네 가문들은 이미 그를 누구네 딸의 몫으로 점찍어 둔다." },
    { id: "t6", sentenceId: "pride-2-4", author: "siwoo", style: "의역", likes: 8, text: "신사들은 그를 멋진 남자라 했고, 숙녀들은 빙리보다 훨씬 잘생겼다고 수군댔다. 그 찬사는 저녁의 절반쯤 갔다. 태도가 역겨움을 일으키며 인기의 물살을 돌려놓기 전까지." },
    { id: "t7", sentenceId: "frank-1-1", author: "yujin", style: "의역", likes: 10, text: "언니가 그토록 불길하게 예감하던 일에도, 아직 재난은 따라붙지 않았어요. 그 소식에 기뻐해 주었으면 해요." },
    { id: "t8", sentenceId: "frank-1-1", author: "doyun", style: "직역", likes: 5, text: "당신은 내가 그토록 사악한 예감으로 바라보던 사업의 시작에 아무런 재난이 동반되지 않았다는 말을 듣고 기뻐할 것이다." },
    { id: "t9", sentenceId: "frank-2-3", author: "jia", style: "의역", likes: 12, text: "이미 새벽 한 시였다. 비는 창을 음침하게 두드렸고 초는 거의 타 들어갔다. 반쯤 꺼진 빛 사이로, 나는 그 존재의 흐린 노란 눈이 뜨는 것을 보았다." },
    { id: "t10", sentenceId: "frank-2-3", author: "yujin", style: "직역", likes: 6, text: "이미 아침 한 시였다. 비가 유리창을 음울하게 두드리고 내 초는 거의 타 버렸을 때, 반쯤 꺼진 빛의 희미한 빛 속에서 나는 피조물의 둔한 노란 눈이 열리는 것을 보았다." },
    { id: "t11", sentenceId: "jane-1-1", author: "seoyeon", style: "직역", likes: 9, text: "그날은 산책을 할 가능성이 전혀 없었다." },
    { id: "t12", sentenceId: "jane-1-1", author: "yunseul", style: "의역", likes: 8, text: "그날은 밖에 나갈 수 있는 날이 아니었다." },
    { id: "t13", sentenceId: "jane-1-5", author: "dongyeon", style: "의역", likes: 7, text: "제인, 나는 트집 잡거나 캐묻는 아이가 싫단다. 아이가 어른에게 그런 식으로 말대꾸하는 데는 정말 험한 데가 있어. 어디 앉아 있어. 고운 말로 할 수 있을 때까지는 조용히 하렴." },
    { id: "t14", sentenceId: "dorian-2-9", author: "doyun", style: "직역", likes: 11, text: "그것을 위해서라면 내 영혼을 주겠어!" },
    { id: "t15", sentenceId: "dorian-2-9", author: "jia", style: "의역", likes: 9, text: "그 대신 영혼이라도 내놓겠어." },
    { id: "t16", sentenceId: "alice-1-1", author: "yujin", style: "의역", likes: 13, text: "앨리스는 강둑에서 언니 옆에 앉아 있는 것도, 아무것도 하지 않는 것도 슬슬 지겨워졌다. 언니가 읽는 책을 한두 번 엿보았지만 그림도 대화도 없었다. 그림도 대화도 없는 책이 무슨 소용이람, 하고 앨리스는 생각했다." },
    { id: "t17", sentenceId: "alice-2-2", author: "siwoo", style: "살롱체", likes: 8, text: "‘나를 마셔’라고 적혀 있다고 곧이곧대로 마실 앨리스가 아니었다. 적어도 서두르지는 않았다." },
    { id: "t18", sentenceId: "holmes-1-1", author: "siwoo", style: "의역", likes: 15, text: "셜록 홈즈에게 그녀는 언제나, 여자라면 오직 그 사람이었다." },
    { id: "t19", sentenceId: "holmes-1-1", author: "seoyeon", style: "직역", likes: 6, text: "셜록 홈즈에게 그녀는 항상 그 여자이다." },
    { id: "t20", sentenceId: "holmes-1-1", author: "doyun", style: "살롱체", likes: 10, text: "홈즈가 여자를 한 사람만 인정한다면, 그 자리는 언제나 그녀의 것이다." },
    { id: "t21", sentenceId: "holmes-2-1", author: "dongyeon", style: "직역", likes: 9, text: "당신은 보지만, 관찰하지는 않아요. 그 구별은 분명합니다." },
    { id: "t22", sentenceId: "holmes-2-10", author: "yunseul", style: "의역", likes: 8, text: "자료를 손에 넣기도 전에 이론부터 세우는 것은 치명적이에요. 어느새 사실을 비틀어 이론에 끼워 맞추게 되거든요." },
    { id: "t23", sentenceId: "cities-1-1", author: "jia", style: "의역", likes: 12, text: "가장 좋은 시절이자 가장 나쁜 시절, 지혜의 시대이자 어리석음의 시대, 믿음의 시대이자 불신의 시대, 빛의 계절이자 어둠의 계절, 희망의 봄이자 절망의 겨울이었다." },
    { id: "t24", sentenceId: "cities-1-1", author: "dongyeon", style: "직역", likes: 7, text: "그것은 가장 좋은 시대였고, 가장 나쁜 시대였으며, 지혜의 시대였고, 어리석음의 시대였다." },
    { id: "t25", sentenceId: "cities-2-1", author: "yunseul", style: "의역", likes: 16, text: "내가 이제 하는 일은, 내가 여태 한 어떤 일보다 훨씬 나은 일이다. 내가 이제 가는 휴식은, 내가 아는 어떤 휴식보다 훨씬 나은 휴식이다." },
    { id: "t26", sentenceId: "cities-2-1", author: "siwoo", style: "직역", likes: 8, text: "그것은 내가 이제껏 행한 것보다 훨씬, 훨씬 나은 일이며, 그것은 내가 이제껏 안 것보다 훨씬, 훨씬 나은 안식이다." },
    { id: "t31", sentenceId: "cities-1-2", author: "yunseul", style: "의역", likes: 18, text: "영국 왕좌에는 턱이 큰 왕과 수수한 얼굴의 왕비가, 프랑스 왕좌에는 턱이 큰 왕과 고운 얼굴의 왕비가 앉아 있었다." },
    { id: "t32", sentenceId: "cities-1-2", author: "dongyeon", style: "직역", likes: 11, text: "영국의 왕좌에는 큰 턱을 가진 왕과 평범한 얼굴의 왕비가 있었고, 프랑스의 왕좌에는 큰 턱을 가진 왕과 아름다운 얼굴의 왕비가 있었다." },
    { id: "t33", sentenceId: "cities-1-2", author: "jia", style: "살롱체", likes: 9, text: "plain을 ‘분명한’으로 읽으면 문장이 무너져요. 여기서는 못생긴, 수수한 얼굴입니다. fair는 그 반대편이고요." },
    { id: "t27", sentenceId: "heights-2-5", author: "doyun", style: "직역", likes: 14, text: "넬리, 내가 바로 히스클리프야!" },
    { id: "t28", sentenceId: "heights-2-5", author: "seoyeon", style: "의역", likes: 11, text: "넬리, 나는 곧 히스클리프예요." },
    { id: "t29", sentenceId: "heights-2-4", author: "yujin", style: "의역", likes: 9, text: "히스클리프를 향한 내 사랑은 땅속 바위를 닮았어. 눈에 띄는 기쁨은 거의 없지만, 없어서는 안 되는 것." },
    { id: "t30", sentenceId: "heights-1-5", author: "dongyeon", style: "직역", likes: 4, text: "정말 괜찮은 사내야!" }
  ];

  const idioms = [
    { test: "in want of", keys: ["want"], term: "in want of", ko: "«~을 필요로 하는», «~이 없는». 이 문장의 want는 ‘원하다’보다 ‘없어서 필요하다’에 가깝습니다." },
    { test: "is let", keys: ["let"], term: "is let", ko: "집이 세놓아졌다, 임대되었다는 뜻입니다. let이 ‘허락하다’일 때와 달라요." },
    { test: "to be sure", keys: ["sure"], term: "to be sure", ko: "«정말이지», «틀림없이». 확인하고 싶다는 뜻이 아닙니다." },
    { test: "fall in love", keys: ["fall", "love"], term: "fall in love", ko: "사랑에 빠지다. fall의 기본 뜻인 ‘떨어지다’와 묶인 숙어입니다." },
    { test: "good-looking", keys: ["good-looking"], term: "good-looking", ko: "잘생긴, 호감 가는 외모의." },
    { test: "brother-in-law", keys: ["brother-in-law"], term: "brother-in-law", ko: "자매의 남편, 혹은 배우자의 형제. 여기서는 빙리 자매의 남편 허스트입니다." },
    { test: "above his company", keys: ["above", "company"], term: "above his company", ko: "함께 있는 사람들보다 자신을 위에 둔다. company는 ‘회사’가 아니라 ‘자리한 사람들’입니다." },
    { test: "turned the tide", keys: ["tide", "turned"], term: "turned the tide", ko: "형세의 물살을 바꾸다. 인기가 반대 방향으로 돌아섰다는 말이에요." },
    { test: "ten thousand a year", keys: ["thousand", "year"], term: "ten thousand a year", ko: "연수입 만 파운드. 당시 상류층의 막대한 재산이라 소문만으로 방이 술렁입니다." },
    { test: "out of the question", keys: ["question"], term: "out of the question", ko: "«도저히 불가능한», «논의할 여지조차 없는»." },
    { test: "taking up", keys: ["taking"], term: "taking up her elders", ko: "어른의 말에 대들다, 따지고 들다. take up이 ‘시작하다’일 때와 다릅니다." },
    { test: "turn to account", keys: ["account", "turn"], term: "turn to account", ko: "쓸모없이 두던 것을 요긴하게 이용하다." },
    { test: "out of the way", keys: ["way"], term: "out of the way", ko: "여기서는 «이상한», «상식을 벗어난». ‘길 밖으로’가 아닙니다." },
    { test: "waistcoat-pocket", keys: ["waistcoat-pocket", "waistcoat", "pocket"], term: "waistcoat-pocket", ko: "조끼에 달린 작은 주머니. 토끼가 시계를 넣어 둔 곳입니다." },
    { test: "drink me", keys: ["drink"], term: "DRINK ME", ko: "«나를 마셔». 병의 라벨에 적힌 명령문입니다." },
    { test: "the woman", keys: ["woman"], term: "the woman", ko: "수많은 사람 가운데 유일한 ‘그 여자’. 홈즈가 아이린 애들러에게만 쓰는 호칭에 가깝습니다." },
    { test: "capital mistake", keys: ["capital", "mistake"], term: "a capital mistake", ko: "치명적이고 중대한 실수. capital fellow의 capital과는 결이 다릅니다." },
    { test: "capital fellow", keys: ["capital", "fellow"], term: "a capital fellow", ko: "아주 괜찮은 사람, 훌륭한 사내. 록우드의 성급한 호감이 담긴 말입니다." },
    { test: "for good or for evil", keys: ["good", "evil"], term: "for good or for evil", ko: "«좋든 나쁘든»." },
    { test: "the other way", keys: ["other", "way"], term: "the other way", ko: "천국으로 간다는 말 바로 뒤라, 파멸 쪽을 에둘러 가리킵니다. 지옥이라고 곧장 말하지 않아요." },
    { test: "loaves and fishes", keys: ["loaves", "fishes", "preserves"], term: "loaves and fishes", ko: "오병이어의 빵과 물고기. 여기서는 나라가 기득권에게 지켜 주는 특권을 비꼬는 비유입니다." },
    { test: "fixed on", keys: ["fixed"], term: "fixed on a situation", ko: "거처를 점찍다, 고르다. ‘마음에 고정되다’는 뜻의 fixed와 다릅니다." },
    { test: "i am heathcliff", keys: ["heathcliff", "am"], term: "I am Heathcliff", ko: "«나는 히스클리프다». 애정을 넘어 존재를 겹치는 문장이고, 원문에서는 am에 강세가 있습니다." },
    { test: "spark of being", keys: ["spark", "being"], term: "a spark of being", ko: "존재의 불꽃. 무생물에 생명을 한 점 옮긴다는 빅터의 표현입니다." }
  ];

  const names = {
    bennet: "베넷. 롱본 마을의 신사 집안. Mr. Bennet와 그의 아내, 다섯 딸이 있습니다.",
    netherfield: "네더필드. 베넷 가문 근처에 새로 세놓은 대저택.",
    long: "롱. Mrs. Long은 동네 소문을 베넷 부인에게 전한 이웃입니다. long이 ‘길다’일 때와 구분하세요.",
    bingley: "빙리. 네더필드의 새 임자. 사교적이고 호감 가는 청년입니다.",
    hurst: "허스트. 빙리 자매 중 한 사람의 남편.",
    darcy: "다시. 연수입이 만 파운드라는 소문과 함께 무도회에 나타난 빙리의 친구.",
    derbyshire: "더비셔. 다시의 영지가 있는 잉글랜드 중부의 주.",
    elizabeth: "엘리자베스 베넷. 이 소설의 주인공. 이번 발췌에서는 이름이 길게 등장합니다.",
    petersburgh: "페테르스부르크의 옛 영어 표기. 월튼이 북쪽으로 가는 길에 머무는 도시입니다.",
    london: "런던.",
    margaret: "마거릿. 월튼의 누이. 편지의 수신인입니다. 이번 발췌 문장에는 이름이 없을 수 있어요.",
    reed: "리드. 제인의 외가. 게이트헤드의 주인 집안입니다.",
    bessie: "베시. 게이트헤드의 유모. 제인을 나무라기도 하고 돌보기도 합니다.",
    eliza: "일라이자 리드. 리드 부인의 딸.",
    georgiana: "조지애나 리드. 리드 부인의 막내딸.",
    john: "여기서는 존 리드, 리드 부인의 아들인 경우가 많습니다. 문맥을 보세요.",
    gateshead: "게이트헤드 홀. 제인이 어린 시절을 보낸 저택.",
    marseilles: "마르세유 직물. 하얗게 누빈 침대보의 옷감 이름입니다. 도시 이름에서 왔습니다.",
    basil: "바질 홀워드. 도리언의 초상화를 그린 화가.",
    hallward: "홀워드. 화가 바질의 성.",
    dorian: "도리언 그레이. 초상화 속 청년.",
    gray: "그레이. 도리언의 성.",
    june: "6월. 초상화가 완성된 바로 그 날.",
    alice: "앨리스. 강둑에서 심심해하다 토끼를 따라가는 아이.",
    sherlock: "셜록. 셜록 홈즈의 이름.",
    holmes: "홈즈. 베이커가의 상담 탐정.",
    irene: "아이린 애들러. 홈즈가 ‘the woman’이라 부르는 사람.",
    adler: "애들러. 아이린의 성.",
    england: "잉글랜드. 문맥에 따라 영국 전체를 느슨하게 가리키기도 합니다.",
    france: "프랑스.",
    heaven: "천국. 디킨스의 첫 문장에서는 반대편인 the other way와 짝을 이룹니다.",
    heathcliff: "히스클리프. 워더링 하이츠의 주인. 캐서린이 자기 자신과 겹쳐 부르는 사람.",
    lockwood: "록우드. 스러시크로스 그랜지를 빌린 세입자. 소설의 바깥 화자입니다.",
    thrushcross: "스러시크로스. 히스클리프의 소유지인 그랜지가 있는 곳.",
    grange: "그랜지. 비교적 단정한 저택. 워더링 하이츠와 대비됩니다.",
    linton: "린턴. 여기서는 에드거 린턴, 캐서린이 결혼할 사람.",
    nelly: "넬리 딘. 두 집안의 유모이자, 캐서린의 고백을 듣는 사람.",
    edgar: "에드거 린턴.",
    tokyo: "도쿄. 와일드가 작업실의 그림자를 일본 회화에 비유할 때 나옵니다. 이번 발췌의 짧은 문장에는 없을 수 있어요."
  };

  const replies = {
    pride: [
      "그 읽기, 내레이션이 인물과 거리를 두는 방식 같아요. 문장 어디를 보고 그렇게 느끼셨어요?",
      "Mrs. Bennet 쪽을 보면 코미디인데, 재산 문장을 보면 구조가 보여요. 둘 다 살려서 이야기해 봐도 좋겠어요.",
      "Darcy의 침묵이 오만인지 수줍음인지는 이 장만으로는 아직 안 갈리는 것 같아요."
    ],
    frank: [
      "월튼과 빅터가 같은 온도의 단어를 쓴다는 게 이 소설의 함정 같아요.",
      "그 단어, 창조의 언어인지 공포의 언어인지 한번 더 밑줄 쳐 보고 싶어요.",
      "노란 눈 앞에서 빅터가 먼저 보는 건 생명이 아니라 실패인 것 같아요."
    ],
    jane: [
      "제인의 기쁨이 안전한 데서 오는 게 아니라서 더 오래 남아요.",
      "리드 부인의 문장은 공손한데 내용은 추방이에요. 그 간극을 번역에 넣고 싶어요.",
      "붉은 방의 흰색이 순수하기보다 차갑게 읽혀요."
    ],
    dorian: [
      "향기 문장은 아름다운데, 바로 다음의 벌레 소리가 그 아름다움을 가둬요.",
      "영혼을 걸겠다는 말이 아직 농담처럼 들리는 게 더 위험해 보여요.",
      "그 단어는 감각을 과장하는 와일드의 버릇 같기도 하고, 부패의 예고 같기도 해요."
    ],
    alice: [
      "앨리스는 이상한 일에 놀라기 전에 규칙을 확인하는 아이 같아요.",
      "그림과 대화가 없는 책이라는 불평, 우리 살롱에서는 오히려 출발점이죠.",
      "DRINK ME를 명령으로 둘지, 초대로 둘지에 따라 앨리스의 표정이 달라져요."
    ],
    holmes: [
      "the를 살리지 못하면 이 문장의 유일한 자리가 사라지는 것 같아요.",
      "관찰과 통제가 홈즈 안에서 붙어 있어서, 계단 이야기가 마냥 멋지지만은 않아요.",
      "감정은 오류라는 그의 말이, 바로 그 장에서 이미 흔들리기 시작하죠."
    ],
    cities: [
      "반복을 지키면 뜻이 늘고, 뜻을 정리하면 북소리가 사라져요. 어느 쪽을 남기셨어요?",
      "the other way를 지옥이라고 풀어 버리면 디킨스가 피한 단어를 우리가 대신 말하게 돼요.",
      "마지막 better는 카턴의 죽음과 다른 사람의 삶이 한 단어 안에 있어요."
    ],
    gatsby: [
      "초록 불빛을 미래로 읽을지 과거로 읽을지에 따라, 그 꿈의 이름이 달라지는 것 같아요.",
      "욕망과 야망이 한 사람에게 겹쳐 있는 문장 같아요. 어디를 보고 가르고 계신가요?",
      "닉의 ‘판단하지 않겠다’는 말이, 이미 판단이 시작된 문장처럼 들리기도 해요."
    ],
    heights: [
      "록우드의 호감은 거의 항상 오독에서 시작해요. 그게 이 화자의 역할 같기도 하고요.",
      "I am은 동일시라서, ‘사랑한다’로 풀어 버리면 문장이 순해지는 것 같아요.",
      "바위처럼 필요하지만 기쁘지 않은 사랑. 그 문장 앞에서 다들 한번 멈추게 되죠."
    ],
    open: [
      "그 문장, 어느 장면을 두고 하신 말씀인지 더 듣고 싶어요.",
      "그 읽기, 원문의 단어 하나와 어떻게 맞닿아 있나요?",
      "같은 장면을 다르게 읽는 사람이 있을 것 같아요. 어디가 그렇게 느껴지셨어요?"
    ],
    club: [
      "여기 이야기는 클럽 밖에 나가지 않으니, 다듬기 전의 번역도 좋아요.",
      "그 읽기, 이번 주 분량이랑 어떻게 연결되는지 더 듣고 싶어요.",
      "반대 의견도 이 안에서는 편하게 두세요. 문장을 같이 보는 게 목적인 모임이니까."
    ]
  };

  const featured = ["pride-1-1", "frank-2-3", "holmes-1-1", "cities-2-1", "heights-2-5", "alice-1-1", "dorian-2-9", "jane-1-1"];

  const topics = [
    { bookId: "gatsby", label: "11월 신규 토론", topic: "개츠비의 꿈은 욕망일까 야망일까?" },
    { bookId: "alice", label: "지금 가장 핫한 토론", topic: "성장은 규칙에 적응하는 것일까, 규칙에 의문을 적응하는 것일까?" },
    { bookId: "pride", label: "지금 우리에게 필요한 토론", topic: "현실적인 결혼은 지혜로운 선택일까, 타협일까?" }
  ];

  const columns = [
    {
      id: "uk-bookshop",
      topic: "영국 사회",
      title: "골목 서점이 지키는 영국 사회의 독서",
      image: "img/column-uk.png",
      focus: "center 46%",
      author: "yunseul",
      bookId: "pride",
      body: [
        "노팅힐의 파란 문 앞에 서면, 영국 사회가 책을 어디에 두는지가 보입니다. 큰 서점이 거리를 떠난 뒤에도 골목의 작은 가게는 간판을 끄지 않습니다. 그 문은 취향의 문이면서, 누가 이 거리에 남아도 되는지를 묻는 문이기도 합니다.",
        "고전을 읽는 일은 그 질문과 멀지 않습니다. 오만과 편견의 마을도 새 임자가 들어오면 집과 결혼을 먼저 계산했습니다. 서점 유리창에 붙은 책등은, 오늘날의 영국이 그 계산을 어떻게 이어 가는지 보여주는 작은 장부입니다."
      ],
      comments: [
        { id: "uk-c1", author: "seoyeon", text: "골목 서점을 오만과 편견의 마을과 겹쳐 읽으니, 새 임자가 들어오는 장면이 다르게 보여요.", ts: 1792600000000 },
        { id: "uk-c2", author: "doyun", text: "유리창의 책등을 장부라고 한 문장이 오래 남습니다.", ts: 1792680000000 }
      ]
    },
    {
      id: "us-gatsby",
      topic: "미국 사회",
      title: "초록 불빛이 가리키는 미국 사회의 꿈",
      image: "img/column-us.png",
      focus: "center 22%",
      author: "dongyeon",
      bookId: "gatsby",
      body: [
        "개츠비의 표지에서 눈이 먼저 보이는 이유는, 미국 사회가 오래도록 누군가의 시선을 꿈의 증인으로 세워 왔기 때문입니다. 저 멀리 켜진 불빛은 성공의 약속처럼 보이지만, 파티가 끝난 저택에는 빈 잔만 남습니다.",
        "그 불빛을 미래로 읽을지 과거로 읽을지는 독자의 몫입니다. 다만 한 사람의 야망이 한 시대의 풍경이 될 때, 그 꿈이 누구의 자리를 비우며 커졌는지는 문장 안에 이미 적혀 있습니다."
      ],
      comments: [
        { id: "us-c1", author: "jia", text: "불빛을 미래의 약속으로만 읽으면 빈 잔이 안 보이더라고요.", ts: 1792700000000 }
      ]
    }
  ];

  window.SALON = { people, books, threads, clubs, translations, idioms, names, replies, featured, topics, columns };
})();
