import { ToolUnlockRescue } from '../types/english';

export const TOOL_UNLOCKS: ToolUnlockRescue[] = [
  {
    id: 'T01',
    title: 'Dialogue Question Formula (Wh + Aux + Subj + Inf)',
    examMarksLinkAr: 'الأداة دي بتقفل لك درجتين كاملين في سؤال الـ Dialogue اللي بيجي في كل نموذج من النماذج الـ 14.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T01',
      title: 'Dialogue Question Builder',
      subtitle: 'Read the Answer BELOW Before Writing the Question',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'Where did you went?  ✗',
        wrongLine2: 'When you will meet?  ✗',
      },
      signalFlow: {
        fromLine1: 'Answer: Yes / No ...',
        fromLine2: 'Answer: Time / Place / Reason',
        arrowLabel: 'Pick Question Type',
        toLine1: 'Start with Auxiliary (Is / Do / Have)',
        toLine2: 'Wh-word + Aux + Subject + Inf.',
      },
      formulaBox: {
        label: 'FULL-MARK FORMULA',
        line1: 'Wh-word + Aux + Subject + Infinitive ?',
        line2: 'Where + will + we + go ?',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'Flip pronouns: I -> you  |  my -> your',
        line2: 'After did / do / does / will -> Infinitive!',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T01.m4a',
    audioScriptAr:
      'بص يا آسر، أسهل درجتين في الامتحان كله هما أسئلة الـ Dialogue، بس بشرط واحد: عينك دايماً تنزل على السطر اللي تحت الفراغ الأول! بص على السبورة معايا. في المربع الأحمر فوق، الغلطة اللي بتضيع نص درجة من ناس كتير إنها تكتب Where did you went أو تنسى تجيب الـ Auxiliary قبل الـ Subject وتكتب When you will meet. لأ! بص على السهم الأزرق في النص: لو الإجابة اللي تحت بتبدأ بـ Yes أو No، يبقى سؤالك بيبدأ فوراً بـ Auxiliary زي Is أو Do أو Have أو Can. أما لو الإجابة فيها مكان أو وقت أو سبب زي Al-Azhar Park أو at 9:00 a.m. أو Because، يبقى تمشي على المعادلة اللي في المربع الأخضر بالضبط: Wh-word وبعدها Auxiliary وبعدها Subject وبعدها Infinitive. يعني لو تحت مكتوب We will meet at 9:00 a.m.، هتسحب will قدام we وتقول What time will we meet? وخلي بالك من التنبيه الأصفر تحت: اقلب الضمير I لـ you، ودايماً بعد do أو does أو did أو will الفعل بيرجع Infinitive نضيف من غير أي إضافات.',
    contrastExample: {
      wrong: 'When you did start reading?',
      right: 'When did you start reading?',
      whyAr: 'الـ Auxiliary (did) لازم ييجي قبل الـ Subject (you)، وبعد did الفعل دايماً Infinitive (start).',
    },
    microChecks: [
      {
        id: 'T01-mc1',
        prompt: 'Answer below: "No, it isn’t very far." — Which question gets full marks?',
        options: [
          'Where is it?',
          'Is it far?',
          'Does it far?',
          'It is far?',
        ],
        correctIndex: 1,
        feedbackAr: 'عاش يا آسر. طالما الإجابة بدأت بـ No, it isn’t، بنسحب الـ Auxiliary اللي هو Is في أول السؤال: Is it far?',
      },
      {
        id: 'T01-mc2',
        prompt: 'Answer below: "Because I can learn about different cultures." — Pick the exact formula:',
        options: [
          'Why you like reading?',
          'What do you like reading?',
          'Why do you like reading?',
          'Why did you liked reading?',
        ],
        correctIndex: 2,
        feedbackAr: 'مظبوط تماماً. Because بتجيب Why، وبعدها Auxiliary (do) + Subject (you) + Infinitive (like).',
      },
    ],
  },
  {
    id: 'T02',
    title: 'Irregular Verbs & Past Participles (P.P.) Bank',
    examMarksLinkAr: 'كل سؤال Present Perfect و Passive و Third Conditional واقف على الـ Past Participle الصح — ده بيضمن لك 5 درجات كاملة.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T02',
      title: 'High-Frequency Exam P.P. Bank',
      subtitle: 'Exact Irregular Verbs Tested Across Models 1–14',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'have saw  ✗  |  will be sended  ✗',
        wrongLine2: 'would have catched  ✗  |  has winned  ✗',
      },
      signalFlow: {
        fromLine1: 'have / has / had + ___',
        fromLine2: 'will be + ___ (Passive)',
        arrowLabel: 'Always Needs P.P.',
        toLine1: 'see -> seen  |  send -> sent  |  win -> won',
        toLine2: 'catch -> caught  |  bring -> brought',
      },
      formulaBox: {
        label: 'FULL-MARK P.P. LIST',
        line1: 'be->been  |  do->done  |  go->gone  |  eat->eaten',
        line2: 'sell->sold | read->read | tell->told | drive->driven',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'After should / must / Don’t -> Infinitive (do, tell)',
        line2: 'After have / has / had / will be -> P.P. (done, told)',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T02.m4a',
    audioScriptAr:
      'بص يا آسر، فيه 12 فعل Irregular هما اللي بيلفّوا في امتحانات تالتة إعدادي كلها، ولو غلطت في الـ Past Participle بتاع واحد منهم بتخسر الدرجة حتى لو فاهم القاعدة! بص على المربع الأحمر فوق: ممنوع تماماً تكتب have saw أو will be sended أو would have catched. بص على السهم الأزرق في النص: أي وقت تشوف have أو has أو had أو تشوف will be في الـ Passive، لازم فوراً تحط التصريف التالت اللي هو الـ Past Participle. احفظ معايا اللي في المربع الأخضر دول بالنطق الصح: see تبقى seen، و send تبقى sent، و win تبقى won، و catch تبقى caught، و bring تبقى brought. كمان عندك be تبقى been، و do تبقى done، و go تبقى gone، و eat تبقى eaten، و sell تبقى sold، و read بتتكتب زي ما هي بس تتنطق red. وركّز في التنبيه الأصفر تحت: افرق دايماً بين بعد should و must و Don’t (دول عايزين Infinitive زي do و tell) وبين بعد have و had و will be (دول عايزين P.P. زي done و told).',
    contrastExample: {
      wrong: 'If we had bringed the map, we would have catched the bus.',
      right: 'If we had brought the map, we would have caught the bus.',
      whyAr: 'الأفعال bring و catch غير منتظمة، والـ Past Participle بتاعهم brought و caught.',
    },
    microChecks: [
      {
        id: 'T02-mc1',
        prompt: 'Choose the exact Past Participle (P.P.) for: "The message will be ____ (send) next week."',
        options: ['send', 'sended', 'sent', 'sending'],
        correctIndex: 2,
        feedbackAr: 'صح يا آسر. Future Passive بياخد will be + P.P.، والتصريف التالت من send هو sent.',
      },
      {
        id: 'T02-mc2',
        prompt: 'Choose the exact form for: "I haven’t ____ (see) the movie yet."',
        options: ['saw', 'seen', 'see', 'seeing'],
        correctIndex: 1,
        feedbackAr: 'ممتاز. بعد haven’t لازم Past Participle، ومن see يبقى seen.',
      },
    ],
  },
  {
    id: 'T03',
    title: 'Third Conditional Polarity Flipper (If + had + P.P.)',
    examMarksLinkAr: 'الـ Third Conditional جت في 12 نموذج من أصل 14 — أضمن 2.5 درجة لو ظبطت قاعدة عكس الإثبات والنفي.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T03',
      title: 'Third Conditional Polarity Flip',
      subtitle: 'Past Cause + Result  ->  Imaginary Opposite in Past',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'If Salma had been late, ...  ✗ (No flip!)',
        wrongLine2: '... she would pass the exam  ✗ (Missing have)',
      },
      signalFlow: {
        fromLine1: 'Fact: was late (Positive) -> so angry (+)',
        fromLine2: 'Fact: didn’t phone (Neg) -> didn’t go (-)',
        arrowLabel: 'FLIP + / - Polarity',
        toLine1: 'If hadn’t been late -> wouldn’t have been',
        toLine2: 'If had phoned -> would have gone',
      },
      formulaBox: {
        label: 'FULL-MARK FORMULA',
        line1: 'If + Subj + had(n’t) + P.P.,',
        line2: 'Subj + would(n’t) + have + P.P.',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'Remove "so" / "because" after rewriting!',
        line2: 'Watch "because": Cause comes SECOND!',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T03.m4a',
    audioScriptAr:
      'بص يا آسر، قاعدة الـ Third Conditional دي كنز حقيقي لأنها تقريباً موجودة في كل امتحان. فكرتها بسيطة جداً: الجملة الأصلية بتحكي حاجة حصلت في الماضي وانتهت، واحنا عايزين نتخيل عكسها! بص على المربع الأحمر فوق: أكبر فخين بيوقعوا الطلبة هما إنهم ينسوا يعكسوا الإثبات والنفي، أو ينسوا كلمة have بعد would ويكتبوا would pass بدل would have passed. بص على السهم الأزرق في النص عشان تشوف الـ Polarity Flip بعينك: لو الجملة الأصلية مثبتة زي Salma was late so her mother was angry، تعكس الاتنين للنفي: If Salma hadn’t been late, her mother wouldn’t have been angry. ولو الأصلية منفية زي Huda didn’t phone me so I didn’t go out، تعكس الاتنين للإثبات: If Huda had phoned me, I would have gone out. المعادلة اللي في المربع الأخضر ثابتة لا تتغير: شق If فيه had أو hadn’t + P.P.، والشق التاني فيه would أو wouldn’t + have + P.P. والتنبيه الأصفر مهم أوي: شيل so أو because لما تعيد الجملة، وخلي بالك لو فيه because يبقى السبب جاي في الجملة التانية وهو اللي يدخل بعد If!',
    contrastExample: {
      wrong: 'If he didn’t train hard, he wouldn’t win the match.',
      right: 'If he had trained hard, he would have won the match.',
      whyAr: 'لما الجملة الأصلية تكون منفية في الماضي (didn’t train / didn’t win)، بنقلبها مثبتة بـ had + P.P. و would have + P.P.',
    },
    microChecks: [
      {
        id: 'T03-mc1',
        prompt: 'They lost the match because they didn’t score one more goal. Which clause goes right after "If"?',
        options: [
          'If they had lost the match,',
          'If they had scored one more goal,',
          'If they hadn’t scored one more goal,',
          'If they scored one more goal,',
        ],
        correctIndex: 1,
        feedbackAr: 'دماغك شغالة صح! بعد because بيجي السبب (didn’t score)، فعكسناه لإثبات: If they had scored one more goal.',
      },
      {
        id: 'T03-mc2',
        prompt: 'Complete: "If he had driven carefully, he ____ (avoid) the accident."',
        options: [
          'would avoid',
          'will have avoided',
          'would have avoided',
          'had avoided',
        ],
        correctIndex: 2,
        feedbackAr: 'تمام التمام. نص الجملة التاني في الـ Third Conditional دايماً would have + P.P.',
      },
    ],
  },
  {
    id: 'T04',
    title: 'Future Simple Passive Builder (will be + P.P.)',
    examMarksLinkAr: 'الـ Future Passive ظهر في 11 نموذج من 14 — ثلاث خطوات آلية تضمن لك 1.5 درجة في أقل من 20 ثانية.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T04',
      title: 'Future Simple Passive (will be + P.P.)',
      subtitle: 'Shift the Object to Front -> Add "be" -> Use P.P.',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'The exam will checked by the teacher  ✗',
        wrongLine2: 'Driverless cars will use in the future  ✗',
      },
      signalFlow: {
        fromLine1: 'Active: Randa will finish [the answers] soon.',
        fromLine2: 'Cue in brackets: (The answers) / (be) / (by)',
        arrowLabel: 'Object -> Front + will be + P.P.',
        toLine1: '[The answers] will be finished soon',
        toLine2: '(by Randa).',
      },
      formulaBox: {
        label: 'FULL-MARK FORMULA',
        line1: 'Object + will be + Past Participle (P.P.)',
        line2: '+ time/place + (by + Subject)',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'Never drop "be" after "will" in Passive!',
        line2: 'Pronouns change after "by": he -> by him',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T04.m4a',
    audioScriptAr:
      'بص يا آسر، الـ Future Passive ده أهدى وأضمن سؤال في الورقة كلها. بص على المربع الأحمر فوق: الناس بتخسر الدرجة بسبب غلطة واحدة بس، إنهم ينسوا كلمة be ويكتبوا The exam will checked، أو ينسوا يحولوا الفعل لـ P.P. ويكتبوا will be check. بص على السهم الأزرق في النص: لما يديك جملة Active زي Randa will finish the answers soon ويكتب لك بين قوسين The answers أو be أو by، بتعمل 3 خطوات أوتوماتيك: أولاً، اسحب الـ Object في الأول (The answers). ثانياً، حط will be. ثالثاً، هات الـ Past Participle من الفعل (finished). تطلع الجملة اللي في المربع الأخضر: The answers will be finished soon by Randa. وركّز في التنبيه الأصفر تحت: لو الـ Subject كان ضمير زي He أو She وجيت تحطه بعد by، بيتقلب Object Pronoun يعني by him أو by her، ولو كان We أو They ممكن تستغنى عن by them خالص.',
    contrastExample: {
      wrong: 'The flat will paint soon by he.',
      right: 'The flat will be painted soon by him.',
      whyAr: 'الـ Passive لازم will be + P.P.، والضمير بعد by يبقى him مش he.',
    },
    microChecks: [
      {
        id: 'T04-mc1',
        prompt: 'Rewrite: "Shady will wash the car." (by)',
        options: [
          'The car will wash by Shady.',
          'The car will be washed by Shady.',
          'Shady will be washed the car.',
          'The car is washed by Shady.',
        ],
        correctIndex: 1,
        feedbackAr: 'مظبوط يا آسر! Object + will be + P.P. + by Shady.',
      },
      {
        id: 'T04-mc2',
        prompt: 'Complete: "In the future, driverless cars ____ (use)."',
        options: ['will use', 'will be using', 'will be used', 'used'],
        correctIndex: 2,
        feedbackAr: 'عاش. العربيات مش هتستخدم نفسها، العربيات "هتُستخدم" (Passive)، يبقى will be used.',
      },
    ],
  },
  {
    id: 'T05',
    title: 'Reported Speech Backshift & said vs told',
    examMarksLinkAr: 'فرق said و told وتحويل الأزمنة في الـ Reported Speech مضمونين في سؤال Rewrite وسؤال Correct Form.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T05',
      title: 'Reported Speech: said vs told & Backshift',
      subtitle: 'Step One Tense Back + Shift Pronouns & Time Words',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'Ayman said Mona that...  ✗ (Object needs told!)',
        wrongLine2: 'Ayman told to Mona...  ✗ (No "to" after told!)',
      },
      signalFlow: {
        fromLine1: 'said to + Person  |  "I played yesterday"',
        fromLine2: 'will / can / am -> ?  |  tomorrow -> ?',
        arrowLabel: 'Remove Quotes + Backshift',
        toLine1: 'told + Person  |  he had played the day before',
        toLine2: 'would / could / was  |  the following day',
      },
      formulaBox: {
        label: 'FULL-MARK CONVERSION TABLE',
        line1: 'said (no object)  |  told + person (no "to")',
        line2: 'will->would | can->could | Past->had+P.P.',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'yesterday -> the day before',
        line2: 'tomorrow -> the day after / the following day',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T05.m4a',
    audioScriptAr:
      'بص يا آسر، سؤال الـ Reported Speech ده فيه تريكة واحدة لو مسكتها هتقفل السؤالين بتوعه في ثانيتين. بص على المربع الأحمر فوق: أول ما تشوف اسم شخص أو ضمير بعد فعل القول زي Mona أو me أو her، إوعى تستخدم said! الفعل الوحيد اللي بياخد شخص وراه مباشرة من غير حرف جر هو told. يعني Ayman told Mona صح، إنما Ayman said Mona أو Ayman told to Mona الاتنين غلط! بص على السهم الأزرق في النص: لما نشيل علامات التنصيص، بنرجع بالزمن خطوة لورا — يعني Present Simple يبقى Past Simple، والـ am أو is تبقى was، و will تبقى would، و can تبقى could، والـ Past Simple زي played يرجع Past Perfect يبقى had played. وبص على التنبيه الأصفر تحت: اوعى تنسى كلمات الوقت! yesterday بتتحول لـ the day before، و tomorrow بتتحول لـ the day after أو the following day. كمان الضمائر تتعدل حسب المتكلم: Omar said "I played" تبقى Omar said that he had played.',
    contrastExample: {
      wrong: 'Omar said that I played football yesterday.',
      right: 'Omar said that he had played football the day before.',
      whyAr: 'حولنا I لـ he، و played لـ had played، و yesterday لـ the day before.',
    },
    microChecks: [
      {
        id: 'T05-mc1',
        prompt: 'Complete: "Ayman ____ (said) Mona that she could go shopping."',
        options: ['said to', 'told', 'told to', 'says'],
        correctIndex: 1,
        feedbackAr: 'بالظبط يا آسر. فيه مفعول (Mona) بعد الفراغ مباشرة، يبقى told من غير to.',
      },
      {
        id: 'T05-mc2',
        prompt: 'Rewrite: He said, "I’m meeting her tomorrow." (the day after)',
        options: [
          'He said that he is meeting her the day after.',
          'He said that he was meeting her the day after.',
          'He told that he was meeting her the day after.',
          'He said that I was meeting her the day after.',
        ],
        correctIndex: 1,
        feedbackAr: 'ممتاز! I’m اتقلبت he was، و tomorrow بقت the day after.',
      },
    ],
  },
  {
    id: 'T06',
    title: 'Prefixes, Suffixes & Modal Bare-Infinitive Decoder',
    examMarksLinkAr: 'الأداة دي بتجمع لك قواعد الـ Prefix / Suffix في Q1 وقواعد الـ Modals و الـ Imperatives في Q4 و Q5.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T06',
      title: 'Affixes + Modals & Imperatives Grid',
      subtitle: 'Prefix = Front (Opposite)  |  Suffix = End (Part of Speech)',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'You should obeyed / discussion  ✗',
        wrongLine2: 'Never comes late  ✗  |  Don’t gave up  ✗',
      },
      signalFlow: {
        fromLine1: 'Prefix (Front): im- / in- / dis- / mis- / un-',
        fromLine2: 'Suffix (End): -ly (adv) | -ful/-ed/-ing (adj)',
        arrowLabel: 'Check Position & Grammar',
        toLine1: 'impatient, imbalance, disabled, unkind',
        toLine2: 'carefully, beautiful, interested, understanding',
      },
      formulaBox: {
        label: 'FULL-MARK BARE INFINITIVE RULE',
        line1: 'should / must / mustn’t + Bare Infinitive',
        line2: 'Don’t / Never / Name, + Bare Infinitive',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'im- before p/b: im-patient, im-balance',
        line2: 'Check meaning: must (rule) vs mustn’t (banned)',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T06.m4a',
    audioScriptAr:
      'بص يا آسر، الجدول ده بيلم لك نص درجات الـ Vocabulary والـ Correct Form في دقيقة واحدة. بص على السهم الأزرق في النص: أولاً في الـ Prefixes اللي بتتحط في أول الكلمة عشان تجيب العكس: الحرف p أو b بيجذبوا im- زي impatient و imbalance. عندك disabled بتاخد dis-، و inappropriate بتاخد in-، و misunderstanding بتاخد mis- يعني فهم غلط، و unkind بتاخد un-. أما الـ Suffixes اللي بتيجي في آخر الكلمة: عشان تحول الصفة لـ Adverb زي careful أو kind أو critical بتزود -ly، وعشان تحول noun أو verb لصفة بتزود -ful زي beautiful أو -ed زي interested أو -ing زي understanding. ودلوقتي بص على المربع الأحمر والأخضر: أي Modal في الإنجليزي زي should أو must أو mustn’t، وأي أمر أو نهي زي Don’t أو Never أو Adham, listen — لازم وراه Bare Infinitive يعني الفعل في المصدر من غير s ولا ed ولا تصريف تالت ولا اسم! يعني You should obey و We should discuss و Don’t give up.',
    contrastExample: {
      wrong: 'We should discussion our ideas and Never comes late.',
      right: 'We should discuss our ideas and Never come late.',
      whyAr: 'بعد should و Never لازم فعل في المصدر (Bare Infinitive): discuss مش discussion، و come مش comes.',
    },
    microChecks: [
      {
        id: 'T06-mc1',
        prompt: 'Which prefix makes the antonym of "patient" and "balance"?',
        options: ['in-', 'im-', 'un-', 'dis-'],
        correctIndex: 1,
        feedbackAr: 'عاش يا آسر. قبل حرف p و b بنستخدم im- : impatient و imbalance.',
      },
      {
        id: 'T06-mc2',
        prompt: 'Fix the bracketed word: "He should ____ (done) his tasks."',
        options: ['did', 'does', 'do', 'doing'],
        correctIndex: 2,
        feedbackAr: 'مظبوط. بعد should دايماً Bare Infinitive يعني do.',
      },
    ],
  },
  {
    id: 'T07',
    title: '110-Word Paragraph 4-Part Skeleton',
    examMarksLinkAr: 'سؤال الـ Paragraph عليه 6 درجات كاملين — 20% من الامتحان! الهيكل الرباعي ده بيخليك توصل 110 كلمة بسلاسة.',
    durationLabel: '90s Tool Unlock',
    whiteboard: {
      id: 'WB-T07',
      title: '110-Word MOE Paragraph Architecture',
      subtitle: '4 Clean Blocks = Zero Writer’s Block & Full 6 Marks',
      trapBox: {
        label: 'CLASSIC EXAM TRAP',
        wrongLine1: 'Writing only 50 words  ✗ (Loses half marks)',
        wrongLine2: 'No linking words or copied bullet list  ✗',
      },
      signalFlow: {
        fromLine1: '1. Topic Sentence (15–20w)',
        fromLine2: '2. Benefits + 3. Problem/Advice (70w)',
        arrowLabel: 'Glue with Linkers',
        toLine1: 'First, / Moreover, / However, / Instead,',
        toLine2: '4. Closing Sentence: In short, ... (20w)',
      },
      formulaBox: {
        label: 'FULL-MARK TARGET',
        line1: 'Target: 110–125 words (9–11 short sentences)',
        line2: 'Tense match + Capital letters + Full stops',
      },
      watchOutBox: {
        label: 'WATCH-OUT CLUE',
        line1: 'Blog post? Start: "Welcome to my blog!"',
        line2: 'Past event? Keep verbs in Past Simple!',
      },
    },
    audioClipRelPath: 'subjects/english-prep3/audio/T07.m4a',
    audioScriptAr:
      'بص يا آسر، سؤال الـ Paragraph ده عليه 6 درجات كاملين، يعني خُمس الامتحان كله في إيدك! في المربع الأحمر فوق، الغلطة الكبيرة إن طالب يكتب 4 سطور ويقف عند 50 كلمة، أو يكتب جمل مقطّعة من غير Linking Words. بص على السهم الأزرق في النص: إنت مش محتاج تتوتر، اقسم الـ 110 كلمة لـ 4 حتت ثابتة: الحتة الأولى Topic Sentence من جملة واحدة تعرف الموضوع وتقول إنه مهم (حوالي 15 كلمة). الحتة التانية 3 جمل عن الفوائد أو التفاصيل اليومية (حوالي 35 كلمة). الحتة التالتة تبدأ بـ However وتذكر المشكلة أو النصيحة باستخدام should و Instead (حوالي 40 كلمة). والحتة الرابعة Closing Sentence تبدأ بـ In short أو Therefore تلخص الفكرة في جملة قوية (حوالي 20 كلمة). اجمعهم كده؟ طلعوا 110 كلمة مستريح! وبص على التنبيه الأصفر تحت: لو طلب Blog post ابدأ بـ Welcome to my blog! ولو طلب قصة أو عزومة في الماضي زي A dinner you had been invited to، التزم بالـ Past Simple في كل الأفعال.',
    contrastExample: {
      wrong: 'Screens are good. I use phone. Too much phone is bad. Stop phone.',
      right: 'Balancing screen time is essential in our modern life. While devices help us study, too much screen time harms our sleep. Therefore, we should set daily limits and play sports instead. In short, wise use protects our health.',
      whyAr: 'الجمل مترابطة بـ While و Therefore و In short وبتحقق طول وجودة نموذج الوزارة.',
    },
    microChecks: [
      {
        id: 'T07-mc1',
        prompt: 'Which set of linking words best connects Contrast -> Advice -> Conclusion?',
        options: [
          'And -> And -> And',
          'However -> Therefore / Instead -> In short',
          'Because -> Because -> Very',
          'Yesterday -> Tomorrow -> Now',
        ],
        correctIndex: 1,
        feedbackAr: 'ممتاز يا آسر. الثلاثي However و Therefore/Instead و In short بيخلّوا البراجراف بتاعك شكله احترافي زي نموذج الوزارة.',
      },
      {
        id: 'T07-mc2',
        prompt: 'What is the minimum official word count required in Prep 3 Question 7?',
        options: ['50 words', '80 words', '110 words', '250 words'],
        correctIndex: 2,
        feedbackAr: 'صح. المواصفة الرسمية بتطلب ONE HUNDRED AND TEN (110) words.',
      },
    ],
  },
];
