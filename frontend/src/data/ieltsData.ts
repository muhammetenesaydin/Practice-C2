export interface IeltsDay {
  day: number
  title: string
  date: string
  grammarTitle: string
  grammarFormula: string
  grammarExample: string
  reading: string
  listening: string
  speakingCue: string
  writingTask: string
}

export interface IeltsVocabItem {
  id: string
  day: number
  word: string
  pos: string
  ipa: string
  trStress: string
  tr: string
  example: string
}

export interface WritingDraft {
  id: number
  title: string
  type: string
  words: number
  body: string
  date: string
}

export interface IeltsState {
  days: IeltsDay[]
  vocab: IeltsVocabItem[]
  completedDays: number[]
  learnedVocab: string[]
  drafts: WritingDraft[]
  checklistDone: Record<number, boolean>
  grammarNotes?: Record<number, string>
  quizBest: number | null
}

export type IeltsTab = 'dashboard' | 'archive' | 'vocab' | 'grammar' | 'practice' | 'writing'

export const INITIAL_DAYS: IeltsDay[] = [
  {
    day: 40,
    title: 'Bilimsel Uzlaşı, Hakemli Yayın & Tekrarlanabilirlik',
    date: '27 Ara 2026',
    grammarTitle: 'Inverted Concession & Mixed Conditionals',
    grammarFormula: 'Adj/Adv + as/though + S + V  |  If + Past Perfect, ... would V1',
    grammarExample:
      'Rigorous as peer review aims to be, publication bias stays prevalent. If early journals had demanded open datasets, far fewer shaky claims would circulate today.',
    reading:
      'Testing the Tests: Peer Review and the Replication Crisis in Modern Science (Multiple Choice + Summary Completion)',
    listening: 'Sec 4 — Reforming Open-Science Standards (100 experiments, 39% replicated, 2022)',
    speakingCue:
      'Describe a surprising claim, news headline, or popular belief that you later checked against reliable evidence.',
    writingTask:
      'Task 1 — 3 akademik disiplinde (Psikoloji, Ekonomi, Biyomedikal) 2015→2025 tekrarlanabilirlik ve açık veri paylaşımı tablosu.',
  },
  {
    day: 39,
    title: 'Dikkat Ekonomisi, Derin Okuma & Bilişsel Yorgunluk',
    date: '26 Ara 2026',
    grammarTitle: 'Mandative Subjunctive',
    grammarFormula: 'It is vital/imperative that + S + V1 (yalın fiil / be + V3)',
    grammarExample:
      'It is imperative that schools protect uninterrupted reading periods and that demanding texts be studied on paper.',
    reading:
      'Shallow Scrolling, Deep Reading: How Digital Habits Reshape Comprehension (Matching Headings + T/F/NG)',
    listening: 'Sec 3 — Print vs. Screen Comprehension Study (90 students, 19% higher retention)',
    speakingCue:
      'Describe a long book, article, or lecture that held your full, uninterrupted attention from start to finish.',
    writingTask:
      'Task 2 — Schools and universities should reintroduce long, print-based reading assignments without screens. Agree/Disagree?',
  },
  {
    day: 38,
    title: 'Koruyucu Sağlık, Genetik Tarama & Tıbbi Etik',
    date: '25 Ara 2026',
    grammarTitle: 'So / Such ... that Devrik Vurgu',
    grammarFormula: 'So + Adj/Adv + Aux + S + that...  |  Such is/was + N + that...',
    grammarExample:
      'So dramatically has sequencing fallen in cost that routine DNA panels entered everyday medicine.',
    reading:
      'Forecasting Health: The Promise and Perils of Preventive Genomic Screening (Multiple Choice + Summary Completion)',
    listening: 'Sec 2 — Regional Screening Pilot (45,000 adults, 3 weeks, 12% asymptomatic)',
    speakingCue:
      'Describe a healthy habit, routine checkup, or preventive measure you adopted to stay well.',
    writingTask:
      'Task 1 — Kardiyovasküler Risk, Diyabet ve Tansiyon için Erken Tarama vs. Geç Tedavi maliyet ve 5 yıllık kontrol tablosu.',
  },
  {
    day: 37,
    title: 'Su Kıtlığı, Deniz Suyu Arıtma & Su Diplomasisi',
    date: '24 Ara 2026',
    grammarTitle: 'Result Participle Clauses & Irrespective of',
    grammarFormula: '..., thereby V-ing  |  ..., thus V-ing  |  Irrespective of + N',
    grammarExample:
      'Cities retrofit ageing mains with acoustic sensors, thereby slashing municipal leakage irrespective of rainfall gains.',
    reading:
      'Turning Saltwater into Supply: The Promise and Ecological Cost of Desalination (Matching Headings + T/F/NG)',
    listening:
      'Sec 4 — Desalination Brine Management (1.5 L brine/L water, diffuser nozzles, 18M L saved)',
    speakingCue:
      'Describe a shortage of an essential resource (water, electricity, heating) or a conservation campaign you noticed.',
    writingTask:
      'Task 2 — Arid coastal regions rely on desalination despite energy/marine risks. Drawbacks & sustainable solutions?',
  },
  {
    day: 36,
    title: 'Algoritmik İşe Alım & İş Yerinde Adalet',
    date: '23 Ara 2026',
    grammarTitle: 'Conditional Inversion & Much as',
    grammarFormula:
      'Only by V-ing + Aux + S  |  Not until + Clause + Aux + S  |  Much as + Clause',
    grammarExample:
      'Only by auditing training datasets regularly can employers guarantee fair, unbiased hiring.',
    reading:
      'Screening by Algorithm: Fairness and Opacity in Automated Recruitment (Multiple Choice + Summary Completion)',
    listening:
      'Sec 2 — Auditing Recruitment AI (250 employers, 64% automate, 18% fewer drop-offs)',
    speakingCue:
      'Describe a job interview, exam, or application process you found particularly fair or unfair.',
    writingTask:
      'Task 1 — Human Screening vs. AI Screening (süre, memnuniyet, çeşitlilik, denetlenebilirlik tablosu).',
  },
  {
    day: 35,
    title: 'Dijital Arkeoloji & Kültürel Mirasın Korunması',
    date: '22 Ara 2026',
    grammarTitle: 'Passive Reporting Structures',
    grammarFormula: 'It is widely estimated that...  |  S + is believed to have + V3',
    grammarExample:
      'Ancient builders are believed to have engineered these canals over 2,000 years ago.',
    reading:
      'Peering Beneath the Canopy: LiDAR and the Ethics of Digital Archaeology (Matching Headings + T/F/NG)',
    listening: 'Sec 3 — Digital Repository Project (60 km² mapped, blur GPS, Friday webinar)',
    speakingCue:
      'Describe a historic site, ancient ruin, or museum exhibition that fascinated you.',
    writingTask:
      'Task 2 — Funding high-resolution digital archives and virtual tours vs. traditional physical excavations. Outweigh?',
  },
  {
    day: 34,
    title: 'Biyomimikri & Doğadan Esinlenen Mühendislik',
    date: '21 Ara 2026',
    grammarTitle: 'Double Comparatives & Insofar as',
    grammarFormula: 'The + comp..., the + comp...  |  Insofar as / To the extent that',
    grammarExample:
      'The more aerodynamic the front profile becomes, the quieter the train emerges from narrow tunnels.',
    reading:
      'Engineering from Evolution: How Biomimicry Reshapes Modern Design (Multiple Choice + Summary Completion)',
    listening:
      'Sec 4 — Bio-Inspired Cooling Systems (Eastgate 90% AC cut, 3D-printed sharkskin 12% drag cut)',
    speakingCue:
      'Describe a modern product, building, or technology that you find cleverly designed.',
    writingTask:
      'Task 1 — Biyomimetik 4 aşamalı tasarım süreci + 3 uygulama verimlilik verisi.',
  },
  {
    day: 33,
    title: 'Mimari Miras, Yeniden İşlevlendirme & Kent Kimliği',
    date: '20 Ara 2026',
    grammarTitle: 'Academic Hedging & Comment Adverbs',
    grammarFormula: 'Arguably / Admittedly / May well / Would appear to',
    grammarExample:
      'Admittedly, retrofitting an ageing factory often carries steeper upfront costs; arguably, the greenest building already stands.',
    reading:
      "Adaptive Reuse: Why Cities Are Rescuing Yesterday's Concrete (Matching Headings + T/F/NG)",
    listening: 'Sec 3 — Riverside Mill Conversion (1890, 80% salvaged brickwork, library)',
    speakingCue:
      'Describe an old or historic building in your city that has been given a new purpose.',
    writingTask:
      'Task 2 — Preserve & adapt historic industrial buildings vs. demolish for cheaper housing. Discuss both views.',
  },
  {
    day: 32,
    title: 'Davranışsal İktisat & Seçim Mimarisi (Nudge)',
    date: '19 Ara 2026',
    grammarTitle: 'Nominalisation & Reduced Relatives',
    grammarFormula: 'Verb/Clause → Abstract Noun Phrase  |  N + V-ing / V3',
    grammarExample:
      'Reluctance to alter default settings—driven largely by behavioural inertia—keeps enrolment elevated.',
    reading:
      'Choice Architecture: Nudging Between Autonomy and Effectiveness (Multiple Choice + Summary Completion)',
    listening:
      'Sec 2 — Municipal Nudge Pilot (22% → 74% off-peak, 15 cafeterias, transparency report)',
    speakingCue:
      'Describe a small change in your environment or phone settings that helped you build a better habit.',
    writingTask:
      'Task 1 — Opt-In vs. Opt-Out katılım oranları (Organ Bağışı, Emeklilik Fonu, Yeşil Enerji).',
  },
  {
    day: 31,
    title: 'Uzay Çöpleri & Yörünge Sürdürülebilirliği',
    date: '18 Ara 2026',
    grammarTitle: 'Inverted Conditionals & Albeit',
    grammarFormula: 'Should/Were/Had + S + ...  |  Albeit / Notwithstanding',
    grammarExample:
      'Were two massive constellations to collide, the debris could tip low-Earth orbit over the edge.',
    reading:
      'The Crowded Sky: Orbital Congestion and Space Governance (Matching Headings + T/F/NG)',
    listening:
      'Sec 4 — Orbital Sustainability Briefing (12,000+ satellites, 5-year rule, deposit)',
    speakingCue:
      'Describe a shared public space or resource that has become noticeably crowded in recent years.',
    writingTask:
      'Task 2 — Private satellite firms should pay a refundable deposit before launch. Agree/Disagree?',
  },
  {
    day: 30,
    title: 'Yapay Zekâ Çevirisi & Tehlikedeki Diller',
    date: '17 Ara 2026',
    grammarTitle: 'Cleft Sentences (Yarık Cümleler)',
    grammarFormula: 'It is/was ... that/who  |  What ... is  |  All ... is',
    grammarExample:
      'What distinguishes fluent human speech from literal output is sensitivity to cultural nuance.',
    reading:
      'Beyond Literal Fluency: Neural Translation and Linguistic Diversity (T/F/NG + Summary Completion)',
    listening: 'Sec 3 — Low-Resource Language Preservation (48 dialogues, Thursday deadline)',
    speakingCue:
      'Describe a word, idiom, or proverb in your native language that is very hard to translate into English.',
    writingTask:
      'Task 1 — 3 dil grubunun 2016→2026 veri seti, çeviri doğruluğu ve arşiv sayısı tablosu.',
  },
  {
    day: 29,
    title: 'Nörobilim & Müzik Terapisi',
    date: '16 Ara 2026',
    grammarTitle: 'Nominative Absolute Clauses',
    grammarFormula: 'With + N + V-ing/V3  |  N + V3 (bağımsız ortaç)',
    grammarExample:
      'Their speech centres damaged by stroke, many aphasia patients still sing familiar lyrics fluently.',
    reading:
      'Rhythm as Medicine: How Music Bypasses Damaged Neural Pathways (Matching Sentence Endings + Summary)',
    listening:
      'Sec 4 — Auditory-Motor Entrainment Trial (36 outpatients, 110 beats, 19% stride gain)',
    speakingCue:
      'Describe a song, piece of music, or sound that brings back a vivid memory.',
    writingTask:
      'Task 2 — Public hospital budgets should focus strictly on medication and surgery rather than music/arts therapies.',
  },
  {
    day: 28,
    title: 'Tekstil Ekonomisi & Mikrofiber Kirliliği',
    date: '15 Ara 2026',
    grammarTitle: 'Possessive + V-ing & The former / The latter',
    grammarFormula: "N's + V-ing  |  The former ... the latter  |  Respectively",
    grammarExample:
      "Manufacturers' failing to label blended fibres clearly stifles automated sorting.",
    reading:
      'The Hidden Shed: Microfibres, Fast Fashion, and Producer Responsibility (Paragraph Matching + Short Answer)',
    listening:
      'Sec 1 — Textile Recovery Centre Drop-off (Benson, 45 kg, Mill Street, dry sacks)',
    speakingCue:
      'Describe an item of clothing or everyday product you kept using for a very long time.',
    writingTask:
      'Task 1 — Bölge A (EPR yasalı) vs. Bölge B tekstil atığı bertaraf/geri dönüşüm tablosu.',
  },
  {
    day: 27,
    title: 'Yaban Hayatı Restorasyonu (Rewilding)',
    date: '14 Ara 2026',
    grammarTitle: 'Unreal Past (It is high time / Would sooner)',
    grammarFormula:
      'It is high time + S + Past Simple  |  Would sooner + S + Past Simple',
    grammarExample:
      'It is high time governments designed fair compensation schemes for pastoral communities.',
    reading:
      'Trophic Cascades: How Apex Predators Reshape Landscapes (Y/N/NG + Multiple Choice)',
    listening:
      'Sec 4 — Highland River Restoration (7 years, 2019, 45% flood cut, flow pipes)',
    speakingCue:
      'Describe a wild animal or bird that plays an important role in nature.',
    writingTask:
      'Task 2 — Challenges of reintroducing native predators near farms and balanced policy solutions.',
  },
  {
    day: 26,
    title: 'Kentsel Mikroiklim & Pasif Soğutma',
    date: '13 Ara 2026',
    grammarTitle: 'Negative / Restrictive Inversions',
    grammarFormula: 'Not only + Aux + S ..., but ... also  |  Seldom/Rarely + Aux + S',
    grammarExample:
      'Not only do permeable pavements absorb storm runoff, but they also mitigate surface heat.',
    reading:
      'Cooling the Concrete Canyon: Albedo Engineering (Matching Headings + Summary Completion)',
    listening:
      'Sec 3 — Urban Climatology Tutorial (58°C tarmac, 11°C drop, climbing vines)',
    speakingCue:
      'Describe a building, street, or public space well-designed for local weather.',
    writingTask:
      'Task 1 — Geleneksel koyu asfalt sokak vs. serin koridor ısı mekanizması karşılaştırması.',
  },
  {
    day: 25,
    title: 'Derin Deniz Madenciliği & Okyanus Hukuku',
    date: '12 Ara 2026',
    grammarTitle: 'Precautionary Clauses (Lest / Pending / With a view to)',
    grammarFormula: 'Lest + S + (should) V1  |  Pending + N  |  With a view to + V-ing',
    grammarExample:
      'Biologists urge a pause lest sediment plumes smother uncatalogued deep corals.',
    reading:
      'Harvesting the Abyss: Polymetallic Nodules (T/F/NG + Matching Features)',
    listening:
      'Sec 2 — Deep-Sea Buffer Framework (6-year survey, 40 km drift, Harbour Hall)',
    speakingCue:
      'Describe a major environmental issue affecting oceans, rivers, or lakes.',
    writingTask:
      'Task 2 — Extracting rare minerals from the ocean floor vs. marine ecosystems. Discuss both views.',
  },
]

export const INITIAL_VOCAB: IeltsVocabItem[] = [
  // Day 40
  { id: 'v40_1', day: 40, word: 'Replicable', pos: 'adj', ipa: '/ˈrep.lɪ.kə.bəl/', trStress: 'REP-li-kı-bıl', tr: 'tekrarlanabilir, doğrulanabilir', example: 'A headline discovery matters scientifically only if its core finding proves replicable.' },
  { id: 'v40_2', day: 40, word: 'Rigorous', pos: 'adj', ipa: '/ˈrɪɡ.ər.əs/', trStress: 'Rİ-gı-rıs', tr: 'titiz, tavizsiz', example: 'Rigorous peer review filters out weak assumptions before studies enter public policy.' },
  { id: 'v40_3', day: 40, word: 'Empirical', pos: 'adj', ipa: '/ɪmˈpɪr.ɪ.kəl/', trStress: 'im-Pİ-ri-kıl', tr: 'deneysel/gözlemsel kanıta dayanan', example: 'Policy debates sharpen when rhetoric gives way to transparent empirical evidence.' },
  { id: 'v40_4', day: 40, word: 'Discredit', pos: 'v', ipa: '/dɪˈskred.ɪt/', trStress: 'dis-KRE-dit', tr: 'güvenilirliğini sarsmak, çürütmek', example: 'Independent audits quickly discredited the exaggerated claim after raw files emerged.' },
  { id: 'v40_5', day: 40, word: 'Methodology', pos: 'n', ipa: '/ˌmeθ.əˈdɒl.ə.dʒi/', trStress: 'me-tı-DO-lı-ci', tr: 'yöntem bilimi, araştırma tasarımı', example: "Reviewers flagged tiny sample sizes as the main flaw in the paper's methodology." },
  { id: 'v40_6', day: 40, word: 'Prevalent', pos: 'adj', ipa: '/ˈprev.ə.lənt/', trStress: 'PRE-vı-lınt', tr: 'yaygın, hâkim', example: 'Pressure to publish flashy positive results remains prevalent across academic careers.' },
  { id: 'v40_7', day: 40, word: 'Stand up to scrutiny', pos: 'idiom', ipa: '/ˌstænd ʌp tə ˈskruː.tə.ni/', trStress: 'stend ap tı SKRU-tı-ni', tr: 'detaylı incelemeye dayanmak', example: 'Only transparent datasets stand up to scrutiny when outside researchers test the numbers.' },
  // Day 39
  { id: 'v39_1', day: 39, word: 'Fragmentation', pos: 'n', ipa: '/ˌfræɡ.mənˈteɪ.ʃən/', trStress: 'freg-mın-TEY-şın', tr: 'parçalanma, bütünlük kaybı', example: "Constant app notifications drive severe fragmentation across students' study sessions." },
  { id: 'v39_2', day: 39, word: 'Cognitive', pos: 'adj', ipa: '/ˈkɒɡ.nə.tɪv/', trStress: 'KOG-nı-tiv', tr: 'bilişsel', example: 'Switching tabs every minute imposes a steep cognitive penalty on working memory.' },
  { id: 'v39_3', day: 39, word: 'Pervasive', pos: 'adj', ipa: '/pəˈveɪ.sɪv/', trStress: 'pı-VEY-siv', tr: 'her alana sinmiş, yaygın', example: 'Short-form clips have become so pervasive that silence itself can feel unfamiliar.' },
  { id: 'v39_4', day: 39, word: 'Retention', pos: 'n', ipa: '/rɪˈten.ʃən/', trStress: 'ri-TEN-şın', tr: 'akılda tutma, koruma', example: 'Paper annotation generally boosts long-term retention compared with passive scrolling.' },
  { id: 'v39_5', day: 39, word: 'Sustained', pos: 'adj', ipa: '/səˈsteɪnd/', trStress: 'sı-STEYND', tr: 'kesintisiz sürdürülen, uzun soluklu', example: 'Mastering Band 9 reading passages requires sustained focus rather than hurried scanning.' },
  { id: 'v39_6', day: 39, word: 'Lose the thread', pos: 'idiom', ipa: '/ˌluːz ðə ˈθred/', trStress: 'luz dı TRED', tr: 'konunun akışını kaçırmak', example: 'Whenever readers jump between hyperlinks, they easily lose the thread of an argument.' },
  // Day 38
  { id: 'v38_1', day: 38, word: 'Predisposition', pos: 'n', ipa: '/ˌpriː.dɪs.pəˈzɪʃ.ən/', trStress: 'pri-dis-pı-Zİ-şın', tr: 'genetik/yapısal yatkınlık', example: 'Carrying a specific gene variant indicates a predisposition, not a guaranteed diagnosis.' },
  { id: 'v38_2', day: 38, word: 'Asymptomatic', pos: 'adj', ipa: '/ˌeɪ.sɪmp.təˈmæt.ɪk/', trStress: 'ey-simp-tı-ME-tik', tr: 'belirtisiz, semptom göstermeyen', example: 'Routine blood panels can flag high cholesterol in otherwise asymptomatic young adults.' },
  { id: 'v38_3', day: 38, word: 'Efficacy', pos: 'n', ipa: '/ˈef.ɪ.kə.si/', trStress: 'E-fi-kı-si', tr: 'etkililik, beklenen sonucu üretme gücü', example: 'Researchers continue to evaluate the clinical efficacy of whole-population DNA screening.' },
  { id: 'v38_4', day: 38, word: 'Confidentiality', pos: 'n', ipa: '/ˌkɒn.fɪ.den.ʃiˈæl.ə.ti/', trStress: 'kon-fi-den-şi-E-lı-ti', tr: 'gizlilik, veri mahremiyeti', example: 'Patients rightly demand strict confidentiality before submitting genetic samples.' },
  { id: 'v38_5', day: 38, word: 'A slippery slope', pos: 'idiom', ipa: '/ə ˌslɪp.ər.i ˈsləʊp/', trStress: 'ı SLİ-pı-ri SLOUP', tr: 'giderek tehlikeli sonuçlara kayan süreç', example: 'Allowing insurers access to DNA scores could become a slippery slope.' },
  // Day 37
  { id: 'v37_1', day: 37, word: 'Desalination', pos: 'n', ipa: '/ˌdiː.sæl.ɪˈneɪ.ʃən/', trStress: 'di-se-li-NEY-şın', tr: 'tuz arındırma işlemi', example: 'Solar-powered desalination offers coastal cities a lifeline during multi-year droughts.' },
  { id: 'v37_2', day: 37, word: 'Aquifer', pos: 'n', ipa: '/ˈæk.wɪ.fər/', trStress: 'EK-wi-fır', tr: 'yeraltı su tabakası', example: 'Decades of intensive pumping have lowered the regional aquifer to historic lows.' },
  { id: 'v37_3', day: 37, word: 'Deplete', pos: 'v', ipa: '/dɪˈpliːt/', trStress: 'di-PLİT', tr: 'tüketmek, rezervi azaltmak', example: 'Unmetered irrigation continues to deplete underground reserves faster than rain refills them.' },
  { id: 'v37_4', day: 37, word: 'Transboundary', pos: 'adj', ipa: '/ˌtrænzˈbaʊn.dər.i/', trStress: 'trenz-BAUN-dı-ri', tr: 'sınır aşan', example: 'Cooperative treaties remain vital for managing transboundary river basins peacefully.' },
  // Day 36
  { id: 'v36_1', day: 36, word: 'Scrutinise', pos: 'v', ipa: '/ˈskruː.tɪ.naɪz/', trStress: 'SKRU-ti-nayz', tr: 'titizlikle incelemek', example: 'Regulators now scrutinise automated hiring tools for hidden gender penalties.' },
  { id: 'v36_2', day: 36, word: 'Opaque', pos: 'adj', ipa: '/əʊˈpeɪk/', trStress: 'ou-PEYK', tr: 'şeffaf olmayan, muğlak', example: 'Rejected applicants rarely receive feedback when scoring rules remain opaque.' },
  { id: 'v36_3', day: 36, word: 'Proxy', pos: 'n', ipa: '/ˈprɒk.si/', trStress: 'PROK-si', tr: 'dolaylı gösterge/temsilci', example: 'Postcodes sometimes act as an unintended proxy for socioeconomic background.' },
  { id: 'v36_4', day: 36, word: 'Disproportionate', pos: 'adj', ipa: '/ˌdɪs.prəˈpɔː.ʃən.ət/', trStress: 'dis-prı-POR-şın-ıt', tr: 'orantısız, aşırı dengesiz', example: 'Automated keyword filters can have a disproportionate impact on career changers.' },
  // Day 35
  { id: 'v35_1', day: 35, word: 'Non-invasive', pos: 'adj', ipa: '/ˌnɒn.ɪnˈveɪ.sɪv/', trStress: 'non-in-VEY-siv', tr: 'müdahalesiz, zarar vermeyen', example: 'Airborne laser scanning provides a non-invasive way to map buried plazas.' },
  { id: 'v35_2', day: 35, word: 'Ephemeral', pos: 'adj', ipa: '/ɪˈfem.ər.əl/', trStress: 'i-FE-mı-rıl', tr: 'geçici, kısa ömürlü', example: 'Oral songs and painted mud walls are far more ephemeral than carved stone monuments.' },
  { id: 'v35_3', day: 35, word: 'Repository', pos: 'n', ipa: '/rɪˈpɒz.ɪ.tər.i/', trStress: 'ri-PO-zi-tı-ri', tr: 'arşiv, veri/eser deposu', example: 'Open-access 3D models turn online servers into a global repository of heritage.' },
  // Day 34
  { id: 'v34_1', day: 34, word: 'Emulate', pos: 'v', ipa: '/ˈem.jʊ.leɪt/', trStress: 'EM-yu-leyt', tr: 'öykünmek, örnek alarak uygulamak', example: 'Modern architects emulate termite mounds to regulate indoor temperatures.' },
  { id: 'v34_2', day: 34, word: 'Scalable', pos: 'adj', ipa: '/ˈskeɪ.lə.bəl/', trStress: 'SKEY-lı-bıl', tr: 'ölçeklenebilir', example: 'Even a brilliant laboratory coating fails unless it proves scalable and affordable.' },
  // Day 33
  { id: 'v33_1', day: 33, word: 'Repurpose', pos: 'v', ipa: '/ˌriːˈpɜː.pəs/', trStress: 'ri-PÖ-pıs', tr: 'yeni amaçla yeniden kullanmak', example: 'Forward-thinking cities repurpose disused power stations into public libraries.' },
  { id: 'v33_2', day: 33, word: 'Gentrification', pos: 'n', ipa: '/ˌdʒen.trɪ.fɪˈkeɪ.ʃən/', trStress: 'cen-tri-fi-KEY-şın', tr: 'soylulaştırma', example: 'Rapid warehouse conversions can trigger gentrification, pushing longtime residents outward.' },
  // Day 32
  { id: 'v32_1', day: 32, word: 'Inertia', pos: 'n', ipa: '/ɪˈnɜː.ʃə/', trStress: 'i-NÖ-şı', tr: 'eylemsizlik, mevcut durumu koruma eğilimi', example: 'Behavioural inertia keeps millions of savers on outdated, low-interest accounts.' },
  { id: 'v32_2', day: 32, word: 'Paternalistic', pos: 'adj', ipa: '/pəˌtɜː.nəˈlɪs.tɪk/', trStress: 'pı-tö-nı-LİS-tik', tr: 'aşırı koruyucu/müdahaleci', example: 'Heavy sugar bans are often criticised as overly paternalistic state interference.' },
  // Day 31
  { id: 'v31_1', day: 31, word: 'Proliferate', pos: 'v', ipa: '/prəˈlɪf.ər.eɪt/', trStress: 'prı-LİF-ı-reyt', tr: 'hızla çoğalmak, yayılmak', example: 'Without launch limits, miniature cubesats will continue to proliferate unchecked.' },
  { id: 'v31_2', day: 31, word: 'Deterrent', pos: 'n', ipa: '/dɪˈter.ənt/', trStress: 'di-TE-rınt', tr: 'caydırıcı unsur', example: 'Modest administrative fines rarely serve as an effective deterrent.' },
  // Day 30
  { id: 'v30_1', day: 30, word: 'Vernacular', pos: 'n/adj', ipa: '/vəˈnæk.jʊ.lər/', trStress: 'vı-NEK-yu-lır', tr: 'yerel halk dili', example: 'Translation engines excel at formal prose but stumble over regional vernacular.' },
  { id: 'v30_2', day: 30, word: 'Nuance', pos: 'n', ipa: '/ˈnjuː.ɑːns/', trStress: 'NYU-ans', tr: 'ince anlam farkı, nüans', example: 'Automated subtitles frequently miss the subtle nuance behind ironic humour.' },
  // Day 29
  { id: 'v29_1', day: 29, word: 'Auditory', pos: 'adj', ipa: '/ˈɔː.dɪ.tər.i/', trStress: 'O-di-tı-ri', tr: 'işitsel', example: 'The auditory cortex remains remarkably responsive even in advanced dementia.' },
  { id: 'v29_2', day: 29, word: 'Strike a chord', pos: 'idiom', ipa: '/straɪk ə ˈkɔːd/', trStress: 'strayk ı KORD', tr: 'derinden etkilemek, karşılık bulmak', example: 'Familiar folk songs often strike a chord with elderly patients.' },
  // Day 28-25 highlights
  { id: 'v28_1', day: 28, word: 'Stifle', pos: 'v', ipa: '/ˈstaɪ.fəl/', trStress: 'STAY-fıl', tr: 'bastırmak, gelişimini engellemek', example: 'Critics claim strict eco-design fees could stifle independent clothing startups.' },
  { id: 'v27_1', day: 27, word: 'Equilibrium', pos: 'n', ipa: '/ˌiː.kwɪˈlɪb.ri.əm/', trStress: 'i-kvi-LİB-ri-ım', tr: 'denge durumu', example: 'Natural ecosystems maintain equilibrium through predator-prey feedback loops.' },
  { id: 'v26_1', day: 26, word: 'Mitigate', pos: 'v', ipa: '/ˈmɪt.ɪ.ɡeɪt/', trStress: 'Mİ-ti-geyt', tr: 'hafifletmek, azaltmak', example: 'Shaded pedestrian corridors help mitigate nocturnal heat stress.' },
  { id: 'v25_1', day: 25, word: 'Precautionary', pos: 'adj', ipa: '/prɪˈkɔː.ʃən.ər.i/', trStress: 'pri-KO-şın-ı-ri', tr: 'önleyici, tedbir amaçlı', example: 'Regulators invoked the precautionary principle pending further ecological data.' },
]

export const WRITING_CHECKLIST: string[] = [
  'Her paragraf tek bir net ana fikir (topic sentence) içeriyor mu?',
  'En az 1 gelişmiş yapı var mı? (Cleft / Subjunctive / Inversion / Hedging)',
  'Günlük fiil kalıpları yerine en az 2 Nominalisation veya Participle Clause kullanıldı mı?',
  "Sürekli 'although / because / so' tekrarı yerine 'albeit / thereby / insofar as' seçildi mi?",
  'Hedef kelime sayısı (Task 1: 150+, Task 2: 250+) karşılandı mı?',
]
