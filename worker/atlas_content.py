"""Content of the atlas: molecules, routes and papers. Texts are pairs (English, Russian).

Equations are net reactions and are checked for atom balance by export_atlas.py.
"""

# slug: (SMILES, English name, Russian name, can be a starting molecule in the builder)
MOLECULES = {
    "water": ("O", "water", "вода", False),
    "hydrogen": ("[H][H]", "hydrogen", "водород", False),
    "methane": ("C", "methane", "метан", False),
    "ammonia": ("N", "ammonia", "аммиак", True),
    "carbon-monoxide": ("[C-]#[O+]", "carbon monoxide", "угарный газ", False),
    "hydrogen-sulfide": ("S", "hydrogen sulfide", "сероводород", False),
    "sulfur": ("[S]", "sulfur", "сера", False),
    "phosphoric-acid": ("OP(=O)(O)O", "phosphoric acid", "фосфорная кислота", False),
    "formaldehyde": ("C=O", "formaldehyde", "формальдегид", True),
    "hydrogen-cyanide": ("C#N", "hydrogen cyanide", "циановодород", True),
    "acetaldehyde": ("CC=O", "acetaldehyde", "ацетальдегид", True),
    "glycolaldehyde": ("OCC=O", "glycolaldehyde", "гликольальдегид", True),
    "glyceraldehyde": ("OCC(O)C=O", "glyceraldehyde", "глицеральдегид", True),
    "dihydroxyacetone": ("OCC(=O)CO", "dihydroxyacetone", "дигидроксиацетон", True),
    "erythrulose": ("OCC(=O)C(O)CO", "erythrulose", "эритрулоза", False),
    "aldotetrose": ("OCC(O)C(O)C=O", "aldotetrose", "альдотетроза", False),
    "aldopentose": ("OCC(O)C(O)C(O)C=O", "aldopentose, open chain", "альдопентоза, открытая цепь", False),
    "ribose": ("C([C@@H]1[C@H]([C@H]([C@@H](O1)O)O)O)O", "ribose", "рибоза", False),
    "methanol": ("CO", "methanol", "метанол", False),
    "formic-acid": ("O=CO", "formic acid", "муравьиная кислота", False),
    "glycolonitrile": ("OCC#N", "glycolonitrile", "гликолонитрил", False),
    "methanimine": ("C=N", "methanimine", "метанимин", False),
    "aminoacetonitrile": ("NCC#N", "aminoacetonitrile", "аминоацетонитрил", False),
    "glycinamide": ("NCC(N)=O", "glycinamide", "глицинамид", False),
    "glycine": ("NCC(=O)O", "glycine", "глицин", False),
    "ethanimine": ("CC=N", "ethanimine", "этанимин", False),
    "aminopropanenitrile": ("CC(N)C#N", "2-aminopropanenitrile", "2-аминопропаннитрил", False),
    "alaninamide": ("CC(N)C(N)=O", "alaninamide", "аланинамид", False),
    "alanine": ("CC(N)C(=O)O", "alanine", "аланин", False),
    "iminoacetonitrile": ("N=CC#N", "iminoacetonitrile", "иминоацетонитрил", False),
    "aminomalononitrile": ("N#CC(N)C#N", "aminomalononitrile", "аминомалононитрил", False),
    "diaminomaleonitrile": ("N#C/C(N)=C(/N)C#N", "diaminomaleonitrile", "диаминомалеонитрил", False),
    "aicn": ("Nc1[nH]cnc1C#N", "aminoimidazole carbonitrile", "аминоимидазолкарбонитрил", False),
    "adenine": ("Nc1ncnc2[nH]cnc12", "adenine", "аденин", False),
    "cyanoacetylene": ("C#CC#N", "cyanoacetylene", "цианоацетилен", True),
    "cyanoacetaldehyde": ("O=CCC#N", "cyanoacetaldehyde", "цианоацетальдегид", False),
    "urea": ("NC(N)=O", "urea", "мочевина", True),
    "cytosine": ("Nc1cc[nH]c(=O)n1", "cytosine", "цитозин", False),
    "uracil": ("O=c1cc[nH]c(=O)[nH]1", "uracil", "урацил", False),
    "cyanamide": ("NC#N", "cyanamide", "цианамид", True),
    "aminooxazole": ("Nc1ncco1", "2-aminooxazole", "2-аминооксазол", False),
    "aminooxazoline": ("NC1=N[C@@H]2O[C@H](CO)[C@@H](O)[C@@H]2O1", "arabinose aminooxazoline",
                       "арабинозный аминооксазолин", False),
    "anhydrocytidine": ("N=c1ccn2c(n1)O[C@H]1[C@H](O)[C@@H](CO)O[C@H]12", "anhydrocytidine", "ангидроцитидин", False),
    "cyclic-cytidine-phosphate": ("Nc1ccn([C@@H]2O[C@H](CO)[C@H]3OP(=O)(O)O[C@H]32)c(=O)n1",
                                  "cytidine 2′,3′-cyclic phosphate", "цитидин-2′,3′-циклофосфат", False),
    "decanoic-acid": ("CCCCCCCCCC(=O)O", "decanoic acid", "декановая кислота", False),
}

DOI = "https://doi.org/"
# key: (title, authors, journal, year, url)
SOURCES = {
    "miller1953": ("A Production of Amino Acids Under Possible Primitive Earth Conditions", "Miller", "Science", 1953,
                   DOI + "10.1126/science.117.3046.528"),
    "cleaves2008": ("A Reassessment of Prebiotic Organic Synthesis in Neutral Planetary Atmospheres",
                    "Cleaves, Chalmers, Lazcano, Miller, Bada", "Origins of Life and Evolution of Biospheres", 2008,
                    DOI + "10.1007/s11084-007-9120-3"),
    "pinto1980": ("Photochemical Production of Formaldehyde in Earth's Primitive Atmosphere", "Pinto, Gladstone, Yung",
                  "Science", 1980, DOI + "10.1126/science.210.4466.183"),
    "johnson2008": ("The Miller Volcanic Spark Discharge Experiment",
                    "Johnson, Cleaves, Dworkin, Glavin, Lazcano, Bada", "Science", 2008,
                    DOI + "10.1126/science.1161527"),
    "kua2024": ("Exploring the Core Formose Cycle: Catalysis and Competition", "Kua, Tripoli", "Life", 2024,
                DOI + "10.3390/life14080933"),
    "robinson2022": ("Environmental conditions drive self-organization of reaction pathways in a prebiotic reaction network",
                     "Robinson, Daines, van Duppen, de Jong, Huck", "Nature Chemistry", 2022,
                     DOI + "10.1038/s41557-022-00956-7"),
    "ricardo2004": ("Borate Minerals Stabilize Ribose", "Ricardo, Carrigan, Olcott, Benner", "Science", 2004,
                    DOI + "10.1126/science.1092464"),
    "ritson2012": ("Prebiotic synthesis of simple sugars by photoredox systems chemistry", "Ritson, Sutherland",
                   "Nature Chemistry", 2012, DOI + "10.1038/nchem.1467"),
    "patel2015": ("Common origins of RNA, protein and lipid precursors in a cyanosulfidic protometabolism",
                  "Patel, Percivalle, Ritson, Duffy, Sutherland", "Nature Chemistry", 2015, DOI + "10.1038/nchem.2202"),
    "oro1961": ("Synthesis of purines under possible primitive earth conditions. I. Adenine from hydrogen cyanide",
                "Oró, Kimball", "Archives of Biochemistry and Biophysics", 1961, DOI + "10.1016/0003-9861(61)90033-9"),
    "ferris1966": ("An Unusual Photochemical Rearrangement in the Synthesis of Adenine from Hydrogen Cyanide",
                   "Ferris, Orgel", "Journal of the American Chemical Society", 1966, DOI + "10.1021/ja00957a050"),
    "robertson1995": ("An efficient prebiotic synthesis of cytosine and uracil", "Robertson, Miller", "Nature", 1995,
                      DOI + "10.1038/377257a0"),
    "powner2009": ("Synthesis of activated pyrimidine ribonucleotides in prebiotically plausible conditions",
                   "Powner, Gerland, Sutherland", "Nature", 2009, DOI + "10.1038/nature08013"),
    "mccollom1999": ("Lipid Synthesis Under Hydrothermal Conditions by Fischer-Tropsch-Type Reactions",
                     "McCollom, Ritter, Simoneit", "Origins of Life and Evolution of the Biosphere", 1999,
                     DOI + "10.1023/a:1006592502746"),
    "hargreaves1978": ("Liposomes from ionic, single-chain amphiphiles", "Hargreaves, Deamer", "Biochemistry", 1978,
                       DOI + "10.1021/bi00611a014"),
}


def step(equation, en, ru):
    """'a + 2 b > c': slugs with counts."""
    sides = []
    for side in equation.split(">"):
        items = {}
        for part in side.split(" + "):
            *count, slug = part.split()
            items[slug] = int(count[0]) if count else 1
        sides.append(items)
    return {"reactants": sides[0], "products": sides[1], "condition": (en, ru)}


def preset(food, seeds, rules, generations, max_carbons):
    return dict(food=food, seeds=seeds, rules=rules, generations=generations, max_carbons=max_carbons)


SUGAR = ["aldol", "retro_aldol", "isomerization", "cannizzaro"]
AMINO = ["imine", "strecker", "nitrile_hydration", "amide_hydrolysis"]

PATHWAYS = [
    dict(
        slug="feedstock", product="hydrogen-cyanide",
        title=("Simple gases to reactive molecules", "От простых газов к активным молекулам"),
        summary=("Lightning and ultraviolet light break stable gases apart. The fragments recombine into formaldehyde "
                 "and hydrogen cyanide, the two starting points of most routes here.",
                 "Молнии и ультрафиолет разрывают устойчивые газы. Осколки соединяются в формальдегид и циановодород: "
                 "с них начинается большинство путей в этом атласе."),
        open_question=("How much of each gas the early atmosphere held is still debated, and the yield depends on it.",
                       "Сколько какого газа было в ранней атмосфере, до сих пор спорят, а от этого зависит выход."),
        steps=[step("methane + ammonia > hydrogen-cyanide + 3 hydrogen", "electric discharge in a gas mixture",
                    "электрический разряд в смеси газов"),
               step("carbon-monoxide + hydrogen > formaldehyde", "ultraviolet light, net reaction",
                    "ультрафиолет, суммарная реакция")],
        sources=["miller1953", "cleaves2008", "pinto1980"], preset=None),
    dict(
        slug="formose", product="ribose",
        title=("Formaldehyde to sugars", "От формальдегида к сахарам"),
        summary=("In the formose reaction formaldehyde builds sugars, and the sugars split into pieces that start the "
                 "loop again. One glycolaldehyde becomes two. Ribose, the sugar of RNA, is one of many products.",
                 "В формозной реакции формальдегид строит сахара, а сахара распадаются на части, которые снова запускают "
                 "цикл. Из одного гликольальдегида получаются два. Рибоза, сахар РНК, лишь один из многих продуктов."),
        open_question=("The reaction makes a mixture of many sugars, and ribose does not last long in it. Borate minerals "
                       "are one proposed way to keep it.",
                       "Получается смесь множества сахаров, и рибоза в ней живёт недолго. Один из предложенных способов "
                       "её сохранить: минералы с боратами."),
        steps=[step("glycolaldehyde + formaldehyde > glyceraldehyde", "alkaline water, calcium hydroxide",
                    "щелочная вода, гидроксид кальция"),
               step("glyceraldehyde > dihydroxyacetone", "isomerization in base", "изомеризация в щёлочи"),
               step("dihydroxyacetone + formaldehyde > erythrulose", "aldol addition", "альдольное присоединение"),
               step("erythrulose > aldotetrose", "isomerization in base", "изомеризация в щёлочи"),
               step("aldotetrose > 2 glycolaldehyde", "retro-aldol split: the loop closes and doubles",
                    "ретроальдольный распад: цикл замкнулся и удвоился"),
               step("glycolaldehyde + glyceraldehyde > aldopentose", "aldol addition, a branch of the loop",
                    "альдольное присоединение, ответвление от цикла"),
               step("aldopentose > ribose", "ring closure; ribose is one of several pentoses",
                    "замыкание кольца; рибоза лишь одна из нескольких пентоз"),
               step("2 formaldehyde + water > methanol + formic-acid",
                    "Cannizzaro side reaction: it wastes formaldehyde",
                    "побочная реакция Канниццаро: впустую тратит формальдегид")],
        sources=["kua2024", "robinson2022", "ricardo2004"],
        preset=preset(["formaldehyde"], ["glycolaldehyde"], SUGAR, 5, 5)),
    dict(
        slug="cyanide-sugars", product="glycolaldehyde",
        title=("Hydrogen cyanide to the first sugar", "От циановодорода к первому сахару"),
        summary=("The formose loop needs a trace of glycolaldehyde to start. Cyanide chemistry can supply it: "
                 "formaldehyde and hydrogen cyanide join, and ultraviolet light with sulfide reduces the product.",
                 "Формозному циклу для запуска нужен след гликольальдегида. Его может дать химия цианидов: формальдегид "
                 "соединяется с циановодородом, а ультрафиолет и сульфид восстанавливают продукт."),
        open_question=("The route needs several steps in the right order, which a single pond may not provide.",
                       "Нужны несколько шагов в правильном порядке, а в одном водоёме такого может не быть."),
        steps=[step("formaldehyde + hydrogen-cyanide > glycolonitrile", "water", "вода"),
               step("glycolonitrile + hydrogen-sulfide + water > glycolaldehyde + ammonia + sulfur",
                    "ultraviolet light with sulfide, net reaction simplified",
                    "ультрафиолет и сульфид, суммарная реакция упрощена")],
        sources=["ritson2012", "patel2015"],
        preset=preset(["formaldehyde", "hydrogen-cyanide"], [], ["cyanohydrin", "nitrile_hydration", "amide_hydrolysis"], 3, 4)),
    dict(
        slug="amino-acids", product="alanine",
        title=("Aldehydes to amino acids", "От альдегидов к аминокислотам"),
        summary=("In the Strecker synthesis an aldehyde, ammonia and hydrogen cyanide join, and water finishes the job. "
                 "Formaldehyde gives glycine, acetaldehyde gives alanine.",
                 "В синтезе Штреккера соединяются альдегид, аммиак и циановодород, а вода завершает дело. Формальдегид "
                 "даёт глицин, ацетальдегид даёт аланин."),
        open_question=("Left- and right-handed alanine form equally, while life uses almost only the left-handed one.",
                       "Левый и правый аланин образуются поровну, а жизнь использует почти только левый."),
        steps=[step("acetaldehyde + ammonia > ethanimine + water", "water, ammonia", "вода, аммиак"),
               step("ethanimine + hydrogen-cyanide > aminopropanenitrile", "water", "вода"),
               step("aminopropanenitrile + water > alaninamide", "hydrolysis", "гидролиз"),
               step("alaninamide + water > alanine + ammonia", "slow hydrolysis", "медленный гидролиз"),
               step("formaldehyde + ammonia > methanimine + water", "the same steps with formaldehyde",
                    "те же шаги с формальдегидом"),
               step("methanimine + hydrogen-cyanide > aminoacetonitrile", "water", "вода"),
               step("aminoacetonitrile + water > glycinamide", "hydrolysis", "гидролиз"),
               step("glycinamide + water > glycine + ammonia", "slow hydrolysis", "медленный гидролиз")],
        sources=["miller1953", "johnson2008", "cleaves2008"],
        preset=preset(["formaldehyde", "acetaldehyde", "hydrogen-cyanide", "ammonia"], [], AMINO, 4, 4)),
    dict(
        slug="adenine", product="adenine",
        title=("Hydrogen cyanide to adenine", "От циановодорода к аденину"),
        summary=("Adenine is exactly five molecules of hydrogen cyanide. They join one by one, and light rearranges the "
                 "four-unit piece into a ring.",
                 "Аденин состоит ровно из пяти молекул циановодорода. Они соединяются одна за другой, а свет превращает "
                 "фрагмент из четырёх звеньев в кольцо."),
        open_question=("Cyanide has to be concentrated, or water destroys it before the pieces can meet.",
                       "Цианид должен быть концентрированным, иначе вода разрушит его раньше, чем части встретятся."),
        steps=[step("2 hydrogen-cyanide > iminoacetonitrile", "concentrated cyanide in base", "концентрированный цианид в щёлочи"),
               step("iminoacetonitrile + hydrogen-cyanide > aminomalononitrile", "concentrated cyanide",
                    "концентрированный цианид"),
               step("aminomalononitrile + hydrogen-cyanide > diaminomaleonitrile", "concentrated cyanide",
                    "концентрированный цианид"),
               step("diaminomaleonitrile > aicn", "ultraviolet light", "ультрафиолет"),
               step("aicn + hydrogen-cyanide > adenine", "ring closure, written as one step",
                    "замыкание кольца, записано одним шагом")],
        sources=["oro1961", "ferris1966"],
        preset=preset(["hydrogen-cyanide"], [],
                      ["hcn_dimerization", "strecker", "hcn_tetramer", "photoisomerization", "purine_closure"], 5, 6)),
    dict(
        slug="pyrimidines", product="cytosine",
        title=("Cyanoacetylene to cytosine and uracil", "От цианоацетилена к цитозину и урацилу"),
        summary=("Cyanoacetylene adds water, then closes a ring with urea. That is cytosine; losing ammonia turns it into uracil.",
                 "Цианоацетилен присоединяет воду, затем замыкает кольцо с мочевиной. Это цитозин; потеряв аммиак, он "
                 "становится урацилом."),
        open_question=("Urea must be very concentrated, for example in a drying pool.",
                       "Мочевина должна быть очень концентрированной, например в высыхающей луже."),
        steps=[step("cyanoacetylene + water > cyanoacetaldehyde", "hydrolysis", "гидролиз"),
               step("cyanoacetaldehyde + urea > cytosine + water", "concentrated urea", "концентрированная мочевина"),
               step("cytosine + water > uracil + ammonia", "slow hydrolysis", "медленный гидролиз")],
        sources=["robertson1995"],
        preset=preset(["cyanoacetylene", "urea"], [], ["alkyne_hydration", "pyrimidine_closure", "deamination"], 4, 6)),
    dict(
        slug="ribonucleotide", product="cyclic-cytidine-phosphate",
        title=("Small molecules to an RNA building block", "От малых молекул к звену РНК"),
        summary=("Joining finished ribose to a finished base is very hard. This route avoids the problem: sugar and base "
                 "grow together from shared pieces, and phosphate completes the nucleotide.",
                 "Присоединить готовую рибозу к готовому основанию очень трудно. Этот путь обходит проблему: сахар и "
                 "основание растут вместе из общих частей, а фосфат завершает нуклеотид."),
        open_question=("Glycolaldehyde, cyanamide, glyceraldehyde and cyanoacetylene have to arrive in this order and fairly pure.",
                       "Гликольальдегид, цианамид, глицеральдегид и цианоацетилен должны прийти в этом порядке и довольно чистыми."),
        steps=[step("glycolaldehyde + cyanamide > aminooxazole + water", "water, phosphate", "вода, фосфат"),
               step("aminooxazole + glyceraldehyde > aminooxazoline", "water", "вода"),
               step("aminooxazoline + cyanoacetylene > anhydrocytidine", "water, phosphate", "вода, фосфат"),
               step("anhydrocytidine + phosphoric-acid > cyclic-cytidine-phosphate + water", "heating with phosphate and urea",
                    "нагрев с фосфатом и мочевиной")],
        sources=["powner2009"],
        preset=preset(["glycolaldehyde", "cyanamide"], [], ["aminooxazole_closure", "nitrile_hydration", "aldol"], 3, 6)),
    dict(
        slug="membranes", product="decanoic-acid",
        title=("Carbon monoxide to membranes", "От угарного газа к мембранам"),
        summary=("On hot minerals carbon monoxide and hydrogen grow into long chains. Chains with an acid at one end "
                 "gather in water into closed bubbles, a simple model of a cell membrane.",
                 "На горячих минералах угарный газ и водород вырастают в длинные цепи. Цепи с кислотой на конце собираются "
                 "в воде в замкнутые пузырьки: это простая модель клеточной мембраны."),
        open_question=("Salt and changes of acidity break such bubbles, so the surroundings matter.",
                       "Соль и изменение кислотности разрушают такие пузырьки, поэтому важна среда."),
        steps=[step("10 carbon-monoxide + 18 hydrogen > decanoic-acid + 8 water",
                    "hot water under pressure, Fischer-Tropsch type; one chain length as an example",
                    "горячая вода под давлением, реакции типа Фишера-Тропша; для примера одна длина цепи")],
        sources=["mccollom1999", "hargreaves1978"], preset=None),
]
