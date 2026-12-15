# Что изучить: химия, биология, стек

Порядок: сначала блок 1 (химия формозы), параллельно блок 3 (RDKit). Блоки 4-5 понадобятся к неделе 2.
Ссылки с пометкой (проверено) открыты поиском 2026-12-10; остальные известные стабильные ресурсы, но адрес стоит проверить при открытии.

## 1. Химия: минимум для проекта

Что именно понять (это всё, что делает генератор в `src/prebiotic/rules.py`):
- карбонильная группа, альдегиды и кетоны, альфа-углерод и его кислотность;
- кето-енольная таутомерия, енолят;
- альдольная конденсация и ретро-альдольное расщепление;
- изомеризация альдоза <-> кетоза (Лобри де Брюйн - ван Экенштейн, через ендиол);
- реакция Канниццаро;
- углеводы: триозы, тетрозы, пентозы (рибоза), открытая и циклическая форма, стереоизомеры;
- кинетика: закон действующих масс, уравнение Аррениуса, константа скорости и энергия активации, переходное состояние; проточный реактор (CSTR).

Курсы и учебники:
- Khan Academy, Organic chemistry: разделы про альдегиды/кетоны и альдольную реакцию. https://www.khanacademy.org/science/organic-chemistry
- MIT OpenCourseWare 5.12 Organic Chemistry I (видеолекции). https://ocw.mit.edu (поиск "5.12")
- Chemistry LibreTexts: бесплатные учебники, удобно искать по теме "aldol", "formose". https://chem.libretexts.org
- Учебник для справки: Clayden, Greeves, Warren "Organic Chemistry" (главы про енолы и альдольную реакцию).

## 2. Происхождение жизни: обзор и ключевые статьи

Видео:
- Jack Szostak, iBiology "The Origin of Cellular Life on Earth" (3 части, протоклетки, репликация РНК) (проверено): https://www.ibiology.org/?p=969
- Тот же семинар на LabXchange (проверено): https://www.labxchange.org/library/items/lb:LabXchange:c594262c:video:1
- Szostak, KITP 2007 "The Origin of Life and the Emergence of Darwinian Evolution" (проверено): https://online.kitp.ucsb.edu/online/evonet07/szostak/
- Lee Cronin, лекция и интервью (неорганическая жизнь, химические компьютеры) (проверено по странице группы): https://www.youtube.com/watch?v=msq06I_G2TA ; также Lex Fridman Podcast #269.

Статьи (в порядке чтения):
1. Robinson ... Huck, "Environmental conditions drive self-organization of reaction pathways in a prebiotic reaction network", Nat. Chem. 2022 (проверено). Формоза в проточном реакторе, 17 параметров среды. Это самый близкий к нашему MVP эксперимент, данные открыты:
   статья https://www.nature.com/articles/s41557-022-00956-7 , данные https://github.com/huckgroup/formose-2021
2. van Duppen ... Huck, формоза в динамических условиях, JACS 2023 (проверено, PMC): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10080678/
3. Wołos ... Grzybowski, "Synthetic connectivity, emergence, and self-regeneration in the network of prebiotic chemistry", Science 2020 (проверено): https://www.pubmed.gov/32973002/ ; популярный пересказ: https://chemistryworld.com/news/algorithm-discovers-how-six-simple-molecules-could-evolve-into-lifes-building-blocks/4012505.article
4. Patel ... Sutherland, "Common origins of RNA, protein and lipid precursors in a cyanosulfidic protometabolism", Nat. Chem. 2015 (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC4568310
5. Wang ... Martínez, "Discovering chemistry with an ab initio nanoreactor", Nat. Chem. 2014 (виртуальный Миллер - Юри) (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC4239668
6. Термофорез в порах (направление B):
   - Mast, Schink, Gerland, Braun, "Escalation of polymerization in a thermal gradient", PNAS 2013 (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC3657786
   - Kreysing, Keil, Lanzmich, Braun, "Heat flux across an open pore...", Nat. Chem. 2015 (проверено): https://pubmed.ncbi.nlm.nih.gov/25698328/

## 3. Теория автокатализа (ядро нашего детектора)

- Blokhuis, Lacoste, Nghe, "Universal motifs and the diversity of autocatalytic systems", PNAS 2020 (проверено, полный текст): https://pmc.ncbi.nlm.nih.gov/articles/PMC7568248
- Hordijk, Steel, "Autocatalytic Networks at the Basis of Life's Origin and Organization", Life 2018, обзор RAF (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC6315399
- Hordijk, "A Concise and Formal Definition of RAF Sets and the RAF Algorithm", 2023 (проверено): https://arxiv.org/pdf/2303.01809
- Peng, Linderoth, Baum, "The hierarchical organization of autocatalytic reaction networks...", PLoS Comp Biol 2022 (проверено): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9491600/
- Gagrani, Blanco, Smith, Baum, минимальные автокаталитические подсети, 2023 (проверено): https://arxiv.org/abs/2303.14238
- Peng, Plum, Gagrani, Baum, экологический подход к пребиотическим сетям, 2020 (проверено): https://arxiv.org/abs/2001.02533

## 4. Стек: хемоинформатика и генерация сетей

- RDKit: документация и Getting Started in Python, особенно раздел про Chemical Reactions / reaction SMARTS. https://www.rdkit.org/docs/
- Daylight SMARTS theory manual (язык шаблонов, на котором написаны правила): https://www.daylight.com/dayhtml/doc/theory/theory.smarts.html
- TeachOpenCADD: Jupyter-туториалы на RDKit (проверено): https://github.com/volkamerlab/TeachOpenCADD
- MØD, графовые грамматики для химических сетей (альтернатива нашему генератору) (проверено): https://cheminf.imada.sdu.dk/mod/ ; статья https://arxiv.org/abs/1603.02481 ; стохастическая симуляция в MØD 2025: https://arxiv.org/pdf/2509.01504
- NetworkX: https://networkx.org/documentation/stable/
- Стохастическая кинетика: D. T. Gillespie, "Exact stochastic simulation of coupled chemical reactions", J. Phys. Chem. 1977, doi:10.1021/j100540a008

## 5. Стек: ML для химии

Основы глубокого обучения:
- Andrej Karpathy, "Neural Networks: Zero to Hero" (YouTube, бесплатно): https://karpathy.ai/zero-to-hero.html
- 3Blue1Brown, серия "Neural networks" (YouTube): интуиция за backprop.
- Andrew White, "Deep Learning for Molecules & Materials", бесплатная книга с кодом (проверено): https://dmol.pub ; исходники https://github.com/whitead/dmol-book

Графовые нейросети:
- Stanford CS224W "Machine Learning with Graphs": сайт и слайды (проверено) https://web.stanford.edu/class/cs224w ; архив 2021 https://snap.stanford.edu/class/cs224w-2021/ ; видео ищите на YouTube-канале Stanford Online по запросу "CS224W".
- PyTorch Geometric: Colab-ноутбуки и видео-туториалы (проверено): https://pytorch-geometric.readthedocs.io/en/2.5.0/notes/colabs.html

Предсказание барьеров реакций (уровень 1 нашего плана):
- Heid, Green, "Machine Learning of Reaction Properties via Learned Representations of the Condensed Graph of Reaction", JCIM 2021 (проверено): https://dspace.mit.edu/handle/1721.1/138895
- (убрано из плана 2026-12-10, см. DISCUSSION.md) Chemprop: https://github.com/chemprop/chemprop ; статья о Chemprop с бенчмарками барьеров (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC9092344 (уточнить, что это именно она, при чтении)
- Учёт конформаций при предсказании барьеров, Digital Discovery 2025 (проверено): https://pubs.rsc.org/en/content/articlehtml/2025/dd/d5dd00240k
- (убрано из плана 2026-12-10) Датасет RGD1: Zhao ... Savoie, "Comprehensive exploration of graphically defined reaction spaces", Sci. Data 2023, ~177k реакций с переходными состояниями, C/H/O/N до 10 тяжёлых атомов (проверено): https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10025260/ ; файлы https://engineering.purdue.edu/savoiegroup/data+code.html

Межатомные потенциалы (уровень 2, нанореактор):
- MACE-MP-0, "A foundation model for atomistic materials chemistry" (проверено): https://arxiv.org/abs/2401.00096
- UMA (Meta FAIR) и датасет OMol25 (проверено): https://arxiv.org/abs/2506.23971 ; код https://github.com/facebookresearch/fairchem
- xtb (GFN2-xTB), полуэмпирика для быстрых барьеров: https://xtb-docs.readthedocs.io
- ASE (Atomic Simulation Environment): https://wiki.fysik.dtu.dk/ase/

Байесовская оптимизация (уровень 3):
- BoTorch: https://botorch.org (туториалы по многокритериальной оптимизации)
- Для интуиции: Frazier, "A Tutorial on Bayesian Optimization", arXiv:1807.02811

## 6. Данные для констант модели (поиск 2026-12-10)

- Kua & Tripoli, Exploring the Core Formose Cycle, Life 2024 (проверено, вкл. Fig. 10): https://pmc.ncbi.nlm.nih.gov/articles/PMC11355428/ . DFT-свободные энергии и барьеры ядра цикла, используются в `thermo.py`.
- Cheng, Doubleday, Breslow, PNAS 2015, глицеральдегид -> DHA при Ca(OH)2, pH 10 (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC4394274/ . k = 0.07 / 0.30 / 2.52 ч^-1 при 0 / 40 / 80 C, Ea 35.4 кДж/моль (туннелирование). Используется как k_iso, ea_iso.
- Hashidzume, The second wave of formose research, BBA Adv. 2025 (проверено): https://pmc.ncbi.nlm.nih.gov/articles/PMC11835704/ . Цитирует Delidovich et al., Kinet. Catal. 2009, 50, 297: кажущиеся Ea расхода GA и глицеральдегида 64 и 69 кДж/моль при pH 10.4 (MgO), 109 и 90 при pH 7.3. Оригинал не прочитан. Используется как ea_aldol. Там же условия опытов: HCHO 0.1-1 M, 40-80 C.
- Koehler ... Hasse, гидратация формальдегида по ЯМР, 293-393 K, engrXiv 2025, журнальная версия doi:10.1021/acs.iecr.5c01825 (препринт проверен: https://engrxiv.org/preprint/view/5154). Kx = 2429 / 442 / 95 при 293 / 333 / 373 K (0.29 г/г), ΔH гидратации -37.5 кДж/моль. Свободного HCHO при 60 C около 1/500. В модели не отдельно: учтено через кажущиеся константы.
- Goldberg & Tewari, термодинамика углеводов в воде, J. Phys. Chem. Ref. Data 18 (1989), NIST (не проверено, найден только через поиск): https://srd.nist.gov/jpcrdreprint/1.555831.pdf . Кандидат для экспериментальных ΔG/ΔH изомеризаций сахаров.
- Не найдено с числами: константа скорости альдоля (абсолютная), кинетика Cannizzaro для HCHO (есть только закон скорости 3-4 порядка, Martin 1954, Aust. J. Chem., doi:10.1071/CH9540335, не прочитано), энтропия альдольной ассоциации в воде (Can. J. Chem. 1978, doi:10.1139/v78-162, доступ закрыт).
