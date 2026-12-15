/** Text of the Research page. Numbers come from STATE.md and results/summary.json. */
export const research = {
  en: {
    title: 'Can temperature swings help a sugar network survive?',
    lead: 'Yes, but only as much as a little extra heating would. Here is how we got to that answer, and how far it can be trusted.',
    sections: [
      {
        id: 'question', title: 'The question',
        paragraphs: [
          'Before enzymes, some chemical network had to sustain itself. The formose reaction is a classic candidate: it starts from formaldehyde, and its products speed up its own growth. Hot springs, tides and day and night make the temperature swing.',
          'Hypothesis: swings around a fixed mean temperature help the self-amplifying core of the network to beat dilution, in a way that constant conditions cannot copy.',
        ],
      },
      {
        id: 'model', title: 'The model',
        list: [
          'Four reaction rules applied to formaldehyde and glycolaldehyde, up to six carbon atoms, give 26 molecules and 75 reactions.',
          'A search with linear programming finds 9 minimal self-amplifying cycles, the Breslow cycle among them.',
          'Forward and reverse rates are tied together by free energies fitted to quantum-chemical data, so the model cannot create energy out of nothing.',
          'The reactor is a stirred tank with inflow and outflow. A trace of sugar either grows or washes out; the growth rate is an eigenvalue, or a Floquet exponent when the temperature is periodic.',
        ],
      },
      {
        id: 'mechanism', title: 'Why swings have an effect at all',
        paragraphs: [
          'Reaction rates rise exponentially with temperature. The hot half of a cycle therefore adds more than the cold half removes, and the average rate is higher than the rate at the average temperature. This is Jensen’s inequality. The gain is larger for reactions with higher barriers.',
          'That helps both sides: the cycles that build sugars and the Cannizzaro reaction that wastes formaldehyde. The result depends on the balance.',
        ],
      },
      {
        id: 'findings', title: 'What we found',
        list: [
          'At 60 ± 15 °C the survival threshold drops from 257 to 193 minutes when swings are fast: a ratio of 0.75. With a period of 2000 minutes the ratio is 0.83.',
          'Across 200 random sets of uncertain parameters swings help in 98% of cases. The median ratio is 0.76, and 90% of cases lie between 0.52 and 0.96.',
          'Swings stop helping only when the aldol barrier is below about 32 kJ/mol and the isomerization barrier is below about 43 kJ/mol. Measured values are 64 and 35.',
        ],
      },
      {
        id: 'negative', title: 'Why the hypothesis is not supported',
        paragraphs: [
          'Constant heating by about 5 degrees lowers the threshold as much as fast swings of ±15 °C. Swings act like a slightly warmer reactor, not like a new mechanism that favours self-replication. The simulator reports this equivalent heating for every run, so you can look for a counterexample.',
          'Plain heat is also far stronger: at a constant 100 °C the threshold is 44 minutes. Swings matter only if the mean temperature is fixed by the environment.',
        ],
      },
      {
        id: 'limits', title: 'What this model cannot tell you',
        list: [
          'The absolute aldol rate, the whole Cannizzaro kinetics and the reaction entropies are assumptions. Minutes are therefore rough; ratios are more reliable.',
          'Catalysis by hydroxide and calcium is not modelled. The measured barriers come from experiments with different catalysts.',
          'Sugars do not decompose or form tar, as they do in real mixtures.',
          'Nothing here has been compared with a flow experiment yet.',
        ],
      },
      {
        id: 'next', title: 'What comes next',
        list: [
          'A simple model of pH and catalysis, then a comparison with published flow-reactor data.',
          'Measured Cannizzaro kinetics instead of assumed values.',
          'Wet and dry cycles, which change concentrations and not only rates.',
        ],
      },
    ],
    sourcesTitle: 'Sources',
  },
  ru: {
    title: 'Помогают ли перепады температуры выжить сети сахаров?',
    lead: 'Да, но ровно настолько, насколько помог бы небольшой дополнительный нагрев. Ниже путь к этому ответу и границы доверия к нему.',
    sections: [
      {
        id: 'question', title: 'Вопрос',
        paragraphs: [
          'До появления ферментов какая-то химическая сеть должна была поддерживать сама себя. Формозная реакция является классическим кандидатом: она начинается с формальдегида, а её продукты ускоряют её собственный рост. Горячие источники, приливы, день и ночь заставляют температуру колебаться.',
          'Гипотеза: колебания вокруг постоянной средней температуры помогают самоусиливающемуся ядру сети обогнать разбавление так, как не могут постоянные условия.',
        ],
      },
      {
        id: 'model', title: 'Модель',
        list: [
          'Четыре правила реакций, применённые к формальдегиду и гликольальдегиду (до шести атомов углерода), дают 26 молекул и 75 реакций.',
          'Поиск с линейным программированием находит 9 минимальных самоусиливающихся циклов, среди них цикл Бреслоу.',
          'Прямые и обратные скорости связаны через свободные энергии, подогнанные к квантово-химическим данным, поэтому модель не создаёт энергию из ничего.',
          'Реактор: перемешиваемый бак с притоком и оттоком. Следы сахара либо растут, либо вымываются. Скорость роста равна собственному числу, а при периодической температуре показателю Флоке.',
        ],
      },
      {
        id: 'mechanism', title: 'Почему перепады вообще действуют',
        paragraphs: [
          'Скорость реакции растёт с температурой экспоненциально. Поэтому горячая половина цикла добавляет больше, чем отнимает холодная, и средняя скорость выше скорости при средней температуре. Это неравенство Йенсена. Выигрыш больше у реакций с высоким барьером.',
          'Выигрывают обе стороны: и циклы, которые строят сахара, и реакция Канниццаро, которая впустую тратит формальдегид. Итог зависит от баланса.',
        ],
      },
      {
        id: 'findings', title: 'Что получилось',
        list: [
          'При 60 ± 15 °C и быстрых перепадах порог выживания падает с 257 до 193 минут, отношение 0,75. При периоде 2000 минут отношение равно 0,83.',
          'На 200 случайных наборах неточно известных параметров перепады помогают в 98% случаев. Медиана отношения 0,76, а 90% случаев лежат между 0,52 и 0,96.',
          'Перепады перестают помогать, только если барьер альдольного присоединения ниже примерно 32 кДж/моль, а барьер изомеризации ниже примерно 43 кДж/моль. Измеренные значения: 64 и 35.',
        ],
      },
      {
        id: 'negative', title: 'Почему гипотеза не подтвердилась',
        paragraphs: [
          'Постоянный нагрев примерно на 5 градусов снижает порог так же, как быстрые перепады ±15 °C. Перепады действуют как чуть более тёплый реактор, а не как новый механизм в пользу самовоспроизведения. Симулятор показывает эквивалентный нагрев для каждого запуска, так что можно поискать контрпример.',
          'Обычное тепло к тому же намного сильнее: при постоянных 100 °C порог равен 44 минутам. Перепады важны, только если среднюю температуру задаёт среда.',
        ],
      },
      {
        id: 'limits', title: 'О чём эта модель судить не может',
        list: [
          'Абсолютная скорость альдольной реакции, вся кинетика Канниццаро и энтропии реакций являются допущениями. Поэтому минуты приблизительны, а отношения надёжнее.',
          'Катализ гидроксидом и кальцием не учтён. Измеренные барьеры взяты из опытов с разными катализаторами.',
          'Сахара в модели не разлагаются и не осмоляются, как в настоящих смесях.',
          'С проточным экспериментом результаты пока не сравнивались.',
        ],
      },
      {
        id: 'next', title: 'Что дальше',
        list: [
          'Простая модель pH и катализа, затем сравнение с опубликованными данными проточных реакторов.',
          'Измеренная кинетика Канниццаро вместо допущений.',
          'Циклы увлажнения и высыхания: они меняют концентрации, а не только скорости.',
        ],
      },
    ],
    sourcesTitle: 'Источники',
  },
  sources: [
    {
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11355428/',
      name: 'Kua & Tripoli 2024, Exploring the Core Formose Cycle',
      use: ['Free energies of the core reactions.', 'Свободные энергии основных реакций.'],
    },
    {
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11835704/',
      name: 'Hashidzume 2025, The second wave of formose research',
      use: ['Review; source of the aldol barrier measured by Delidovich et al. 2009.', 'Обзор; оттуда взят барьер альдольной реакции из работы Delidovich и др. 2009.'],
    },
    {
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4394274/',
      name: 'Cheng, Doubleday & Breslow 2015, PNAS 112, 4218',
      use: ['Rate and barrier of isomerization.', 'Скорость и барьер изомеризации.'],
    },
    {
      url: 'https://github.com/huckgroup/formose-2021',
      name: 'Huck group, formose-2021',
      use: ['Flow-reactor data for the planned comparison.', 'Данные проточного реактора для будущего сравнения.'],
    },
  ],
}
