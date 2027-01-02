/* Elity – polowanie na potwory rangi elita i elita II (moduł panelu; listy: margoworld.pl/npc/elite i /elite2)
 * Konfiguracja: wybór potworów + minimalna przewaga levelowa. Zbiera postacie konta, sprawdza lootlog,
 * wybiera postać, prowadzi ją na mapę potwora (trasowanie HeroHunta) i czeka na odrodzenie.
 * Czas odrodzenia: dokumentacja „Mechanika walk”: 40 + 10.85·min(200,lvl) − 0.02721·min(200,lvl)² s (rozrzut ±10%),
 * dzielony przez mnożnik serwera (Nyras: 3.0 = skrócenie o 66,67%). */
(function () {
  'use strict';
  // [npcId, nazwa, lvl, mapId, x, y, nazwaMapy]
  const MON = [
    [146914,"Mushita",23,580,23,11,"Grota Dzikiego Kota"],
    [18984,"Kotołak Tropiciel",27,632,51,75,"Las Tropicieli"],
    [222511,"Shae Phu",30,5738,25,24,"Przeklęta Strażnica - podziemia p.2 s.1"],
    [256372,"Zorg Jednooki Baron",33,2532,17,57,"Schowek na Łupy"],
    [264342,"Władca rzek",37,727,9,11,"Podmokła Dolina"],
    [207860,"Gobbos",40,3149,10,7,"Jaskinia Pogardy"],
    [160694,"Tyrtajos",42,4157,13,13,"Pieczara Kwiku - sala 2"],
    [235051,"Tollok Shimger",47,5293,48,5,"Skalne Turnie"],
    [62345,"Szczęt alias Gładki",47,2308,12,76,"Stary Kupiecki Trakt"],
    [190472,"Agar",51,177,18,38,"Mokra Grota p.2"],
    [16818,"Razuglag Oklash",51,125,5,6,"Stare Wyrobisko p.3"],
    [80749,"Foverk Turrim",57,2729,19,21,"Lazurytowa Grota p.4"],
    [256374,"Owadzia Matka",58,5395,33,15,"Kopalnia Kapiącego Miodu p.2 - sala Owadziej Matki"],
    [37049,"Furruk Kozug",66,3437,42,14,"Jaskinia Gnollich Szamanów - komnata Kozuga"],
    [76767,"Vari Kruger",66,2646,4,4,"Namiot Vari Krugera"],
    [268359,"Jotun",70,6537,11,22,"Kamienna Jaskinia - sala 3"],
    [271630,"Tollok Utumutu",73,6633,7,18,"Głębokie Skałki p.4"],
    [271629,"Tollok Atamatu",73,6632,13,20,"Głębokie Skałki p.3"],
    [271623,"Lisz",75,6627,16,18,"Krypty Dusz Śniegu p.3 - komnata Lisza"],
    [271624,"Grabarz świątynny",80,6623,28,14,"Erem Czarnego Słońca p.5"],
    [271628,"Wielka Stopa",82,3530,13,8,"Firnowa Grota p.2 s.1"],
    [271625,"Podły zbrojmistrz",82,6615,25,5,"Świątynia Andarum - zbrojownia"],
    [271626,"Choukker",84,6634,40,19,"Wylęgarnia Choukkerów p.1"],
    [278128,"Nadzorczyni krasnoludów",88,6772,28,54,"Kopalnia Margorii"],
    [278129,"Morthen",89,6774,21,11,"Margoria - Sala Królewska"],
    [278190,"Leśne Widmo",92,1325,20,16,"Zapomniany Święty Gaj p.3"],
    [122272,"Żelazoręki Ohydziarz",92,3466,43,14,"Grota Samotnych Dusz p.6"],
    [32613,"Goplana",93,1151,12,7,"Kamienna Strażnica - Sanktuarium"],
    [13324,"Gnom Figlid",96,6781,21,20,"Zagrzybiałe Ścieżki p.3"],
    [15835,"Centaur Zyfryd",99,3765,47,25,"Dolina Centaurów"],
    [198558,"Kambion",101,4998,10,6,"Namiot Kambiona"],
    [45696,"Jertek Moxos",105,6938,19,23,"Podziemia Zniszczonej Wieży p.5"],
    [273386,"Miłośnik rycerzy",108,6944,30,42,"Zabłocona Jama p.2 - Sala Błotnistych Odmętów"],
    [273385,"Miłośnik magii",108,6946,39,15,"Zabłocona Jama p.2 - Sala Magicznego Błota"],
    [273384,"Miłośnik łowców",108,6945,33,31,"Zabłocona Jama p.2 - Sala Duszącej Stęchlizny"],
    [296118,"Łowca czaszek",112,7066,25,14,"Skalne Cmentarzysko p.4"],
    [296267,"Ozirus Władca Hieroglifów",115,7069,22,13,"Piramida Pustynnego Władcy p.3"],
    [318402,"Morski potwór",118,7357,9,12,"Jama Morskiej Macki p.1 - sala 3"],
    [318548,"Krab pustelnik",124,7370,7,7,"Opuszczony statek - pokład"],
    [319132,"Borgoros Garamir III",124,7368,16,7,"Twierdza Rogogłowych - Sala Byka"],
    [318758,"Stworzyciel",125,7375,22,10,"Piaskowa Pułapka - Grota Piaskowej Śmierci"],
    [296266,"Ifryt",128,7057,13,52,"Wulkan Politraki p.1 - sala 3"],
    [120472,"Młody Jack Truciciel",131,3409,25,16,"Ukryta Grota Morskich Diabłów - magazyn"],
    [296269,"Helga Opiekunka Rumu",131,1527,15,23,"Ukryta Grota Morskich Diabłów - siedziba"],
    [296270,"Henry Kaprawe Oko",131,1526,14,14,"Ukryta Grota Morskich Diabłów - skarbiec"],
    [318760,"Eol",135,7352,12,8,"Piaszczysta Grota p.1 - sala 2"],
    [192595,"Grubber Ochlaj",136,6956,15,10,"Kopalnia Żółtego Kruszcu p.2 - sala 2"],
    [333058,"Mistrz Worundriel",139,7466,24,31,"Kuźnia Worundriela - Komnata Żaru"],
    [319133,"Wójt Fistuła",144,7340,13,7,"Chata wójta Fistuły p.1"],
    [319134,"Teściowa Rumcajsa",145,6989,13,7,"Chata Teściowej"],
    [333107,"Berserker Amuno",148,7454,23,13,"Cenotaf Berserkerów p.1 - sala 2"],
    [333060,"Fodug Zolash",150,7441,16,5,"Mała Twierdza - sala główna"],
    [333264,"Goons Asterus",154,7474,18,11,"Lokum Złych Goblinów - warsztat"],
    [154609,"Adariel",155,1322,20,25,"Laboratorium Adariel"],
    [320880,"Burkog Lorulk",160,5856,19,16,"Grota Orczej Hordy p.2 s.3"],
    [333108,"Sheba Orcza Szamanka",160,5851,16,10,"Grota Orczych Szamanów p.3 s.1"],
    [228348,"Shakkru",160,5851,12,4,"Grota Orczych Szamanów p.3 s.1"],
    [227363,"Duch Władcy Klanów",165,5872,15,30,"Nawiedzone Kazamaty p.4"],
    [227436,"Bragarth Myśliwy Dusz",170,5861,22,26,"Sala Rady Orków"],
    [227435,"Fursharag Pożeracz Umysłów",170,5861,9,10,"Sala Rady Orków"],
    [227434,"Ziuggrael Strażnik Królowej",170,5861,40,7,"Sala Rady Orków"],
    [227417,"Lusgrathera Królowa Pramatka",175,5862,22,23,"Sala Królewska"],
    [320746,"Królowa Śniegu",175,7345,21,9,"Kryształowa Grota - Sala Smutku"],
    [344659,"Wrzosera",177,6055,11,48,"Drzewo Dusz p.2"],
    [344657,"Chryzoprenia",177,6055,29,8,"Drzewo Dusz p.2"],
    [344679,"Cantedewia",177,6055,49,21,"Drzewo Dusz p.2"],
    [342484,"Ogr Stalowy Pazur",183,7693,16,10,"Ogrza Kawerna p.4"],
    [241643,"Torunia Ankelwald",186,6053,17,5,"Krypty Bezsennych p.3"],
    [345546,"Pięknotka Mięsożerna",189,4185,30,39,"Skarpa Trzech Słów"],
    [58697,"Breheret Żelazny Łeb",192,2063,29,11,"Przysiółek Valmirów"],
    [342481,"Cerasus",193,7689,10,17,"Starodrzew Przedwiecznych p.2"],
    [342482,"Mysiur Myświórowy Król",197,7701,19,7,"Szlamowe Kanały p.2 - sala 3"],
    [234251,"Sadolia Nadzorczyni Hurys",200,5940,18,11,"Przerażające Sypialnie"],
    [234424,"Sataniel Skrytobójca",204,7695,20,14,"Sala Skaryfikacji Grzeszników"],
    [234361,"Bergermona Krwawa Hrabina",204,5945,43,60,"Sale Rozdzierania"],
    [234429,"Annaniel Wysysacz Marzeń",204,5941,26,22,"Tajemnicza Siedziba"],
    [234431,"Gothardus Kolekcjoner Głów",204,5941,44,22,"Tajemnicza Siedziba"],
    [234421,"Zufulus Smakosz Serc",205,5943,47,30,"Sala Tysiąca Świec"],
    [52950,"Czempion Furboli",210,1912,16,9,"Zalana Grota"],
    [25041,"Arachniregina Colosseus",214,1159,12,14,"Arachnitopia p.6"],
    [25124,"Rycerz z za małym mieczem",214,1159,8,9,"Arachnitopia p.6"],
    [360457,"Al'diphrin Ilythirahel",218,7859,23,11,"Erem Aldiphrina"],
    [365024,"Marlloth Malignitas",220,7864,29,14,"Ołtarz Pajęczej Bogini"],
    [368335,"Arytodam olbrzymi",226,7827,27,58,"Gnijące Topielisko"],
    [368336,"Mocny Maddoks",231,7843,9,9,"Jaszczurze Korytarze p.2 - sala 5"],
    [379559,"Fangaj",235,8181,33,33,"Gardziel Podgnitych Mchów p.3"],
    [400159,"Luna",237,8556,6,27,"Nocna Pustelnia p.2"],
    [400160,"Noumenia",237,8556,56,30,"Nocna Pustelnia p.2"],
    [127762,"Dendroculus",240,3597,35,46,"Źródło Zakorzenionego Ludu"],
    [398437,"Silvanasus",241,3628,8,17,"Krzaczasta Grota - sala główna"],
    [188257,"Tolypeutes",245,5662,5,6,"Złota Góra p.3 - sala 2"],
    [53398,"Cuaitl Citlalin",250,5672,13,8,"Chantli Cuaitla Citlalina"],
    [188256,"Yaotl",258,5695,7,10,"Zachodni Mictlan p.9"],
    [54716,"Quetzalcoatl",258,5685,11,9,"Wschodni Mictlan p.9"],
    [379560,"Wabicielka",260,8187,19,13,"Siedlisko Przyjemnej Woni - źródło"],
    [383726,"Pogardliwa Sybilla",263,4057,10,10,"Potępione Zamczysko - pracownia"],
    [399621,"Wysłannik Tellarów",267,8541,55,66,"Krater Uwięzienia"],
    [398426,"Fovos",270,8554,9,10,"Szepczące Wyrwy p.3"],
    [185508,"Chopesz",272,3035,34,36,"Pustynne Katakumby - Komnata Gwałtownej Śmierci"],
    [60538,"Neferkar Set",274,3039,47,62,"Pustynne Katakumby - Grobowiec Seta"],
    [115000,"Chaegd Agnrakh",280,3341,25,21,"Świątynia Hebrehotha - sala czciciela"],
    [115103,"Vaenra Charkhaam",280,3340,29,27,"Świątynia Hebrehotha - sala ofiary"],
    [207430,"Terrozaur",280,3327,84,48,"Urwisko Vapora"],
    [398424,"Mazurnik Przybrzeżny",284,8532,42,79,"Źródło Narumi"],
    [240586,"Nymphemonia",287,6065,11,8,"Drzewo Życia p.3"],
    [63630,"Artenius",300,2353,36,46,"Sala Lodowej Magii"],
    [63629,"Furion",300,2356,31,21,"Sala Mroźnych Strzał"],
    [63628,"Zorin",300,2354,20,42,"Sala Mroźnych Szeptów"],
    [20469,"Czarna Wilczyca",15,970,11,24,"Wilcza Grota"],
    [11638,"Astratus",20,3742,8,7,"Przeklęty Zamek - komnata"],
    [144843,"Karhu",22,583,21,8,"Grota Malowanej Śmierci"],
    [144842,"Tigrios",22,4798,14,7,"Jama Kocich Ślepi"],
    [83567,"Mrówcza Królowa",22,2783,18,12,"Mrowisko p.2"],
    [19091,"Paladyński Apostata",25,2521,12,9,"Siedlisko Nietoperzy p.3 - sala 2"],
    [207915,"Mula Furla",28,1267,59,91,"Dzikie Pagórki"],
    [27681,"Zulu Furla",28,1285,23,42,"Osada Mulusów"],
    [27494,"Nuna Furla",28,1285,61,40,"Osada Mulusów"],
    [222523,"Cerber",30,5735,18,14,"Przeklęta Strażnica p.2"],
    [18990,"Herszt rozbójników",32,4,51,77,"Przełęcz Łotrzyków"],
    [207647,"Zakuty goblin",35,726,6,47,"Morwowe Przejście"],
    [174801,"Nocny Puff",38,1665,19,19,"Pieczara Niepogody p.2 - sala 1"],
    [264317,"Dowódca Ghuli",42,3402,37,20,"Polana Ścierwojadów"],
    [11501,"Wilcza Paszcza",44,2538,19,17,"Wilcza Nora p.2"],
    [262386,"Wilcza Jagoda",44,4547,43,47,"Wilcza Skarpa"],
    [10642,"Thowar",50,120,11,5,"Świszcząca Grota p.4"],
    [10774,"Krogor",50,126,22,9,"Stare Wyrobisko p.4"],
    [211459,"Nieżłopka wątpia",60,5396,52,8,"Kopalnia Kapiącego Miodu p.1 - sala 2"],
    [260939,"Bazyliszek Mroku",63,200,56,42,"Pieczara Szaleńców - sala 2"],
    [36976,"Tarrol Agze",65,333,32,33,"Wioska Gnolli"],
    [44064,"Mrówka Królowa",67,6546,33,25,"Mrówcza Kolonia p.4 - królewskie gniazdo"],
    [272989,"Tollok Vitez",72,6631,40,25,"Głębokie Skałki p.2"],
    [271620,"Selder",76,6612,32,26,"Świątynia Andarum - biblioteka"],
    [271622,"Zarządca magazynu",77,6613,15,47,"Świątynia Andarum - magazyn p.1"],
    [271621,"Łowca Skór",77,6613,83,45,"Świątynia Andarum - magazyn p.1"],
    [271647,"Mnich Czarnego Uroku",80,6618,18,7,"Erem Czarnego Słońca p.2"],
    [271648,"Duchowy Pożeracz",80,6619,18,24,"Erem Czarnego Słońca p.3"],
    [278178,"Stalowa Twarz",86,6773,33,81,"Margoria"],
    [278177,"Krasnoludzki eksplorator",86,6771,36,45,"Labirynt Margorii"],
    [19377,"Berog Astron",88,849,33,30,"Labirynt Wyklętych p.2 - sala 2"],
    [278181,"Istota cienia",88,6776,12,5,"Ślepe Wyrobisko"],
    [324466,"Strażnik kniei",92,701,5,32,"Sosnowe Odludzie"],
    [278543,"Brzeginia",93,3759,34,19,"Wzgórze Płaczek"],
    [280909,"Rdzawy wyziew",97,339,16,48,"Gadzia Kotlina"],
    [289564,"Strażnik świętego ognia",104,6937,32,35,"Podziemia Zniszczonej Wieży p.4"],
    [291608,"Uriasog",107,253,45,8,"Smocze Góry"],
    [296120,"Nieumarły krzyżowiec",112,7062,34,7,"Grobowiec Nieznających Spokoju"],
    [298864,"Antyczny wojownik",114,2866,29,19,"Oaza Siedmiu Wichrów"],
    [297515,"Zabalsamowany wyznawca Seta",114,2868,6,35,"Ruiny Pustynnych Burz"],
    [321235,"Wielka macka",118,1739,86,42,"Archipelag Bremus An"],
    [320044,"Demiurg lutum",125,7371,56,53,"Piaskowa Pułapka p.1 - sala 1"],
    [320040,"Demiurg cretula",125,7373,27,8,"Piaskowa Pułapka p.1 - sala 3"],
    [320009,"Demiurg argilla",125,7371,12,36,"Piaskowa Pułapka p.1 - sala 1"],
    [296557,"Marid",127,7059,18,10,"Wulkan Politraki p.2 - sala 2"],
    [320526,"Anemoi",135,2871,34,5,"Dolina Pustynnych Kręgów"],
    [336892,"Golem władca lawy",139,7464,28,47,"Kuźnia Worundriela p.2"],
    [320385,"Monstrualna łunka ognista",141,349,60,91,"Jezioro Ważek"],
    [320237,"Monstrualna łunka piżmowa",141,349,54,32,"Jezioro Ważek"],
    [319188,"Hanka patelnianka",142,352,24,7,"Góralskie Przejście"],
    [319144,"Mistrz oscypków",143,350,13,36,"Wyjący Wąwóz"],
    [335492,"Berserker Grilull",146,1107,21,24,"Zaginiona Dolina"],
    [335001,"Berserker Okel",147,1104,48,41,"Opuszczona Twierdza"],
    [336198,"Biała Dama",152,7484,38,9,"Sala Ukrytych Paktów"],
    [336702,"Upadły Lord",152,7481,31,19,"Korytarze Milczących Intryg p.2 - sala 1"],
    [322199,"Pogromca Wątpliwych",158,355,69,11,"Orcza Wyżyna"],
    [227394,"Duch Pradawnego Egzekutora",164,5870,17,6,"Nawiedzone Kazamaty p.3 s.1"],
    [230481,"Strażnik Przyboczny",168,5860,15,13,"Nawiedzone Komnaty - wschód"],
    [227461,"Profos Czarnej Gwardii",173,5865,24,6,"Komnata Czarnej Perły"],
    [347168,"Patronka szronu",175,7342,37,7,"Kryształowa Grota p.1"],
    [346331,"Córa Dębu",177,5982,45,61,"Ruiny Tass Zhil"],
    [346255,"Zielone Karczycho",182,7692,51,43,"Ogrza Kawerna p.3"],
    [347502,"Urwigłówka trójgłowa",188,1116,23,4,"Głuchy Las"],
    [347836,"Ściółkowe monstrum",192,7680,33,66,"Zbocze Starych Bogów"],
    [346920,"Myświór Byku",197,7698,54,56,"Kanały Nithal p.1 - sala 3"],
    [234176,"Hurysa Achajeta",200,5939,59,56,"Mroczne Komnaty"],
    [234897,"Czarny Wdowiec",205,5944,22,33,"Lochy Kultu"],
    [243043,"Potężny Furbol",209,3735,31,17,"Terytorium Furii"],
    [362553,"Phoneutria",213,3737,60,73,"Otchłań Pajęczych Sieci"],
    [361898,"Wyznawca pajęczej bogini",217,7857,29,11,"Porzucone Noiridum p.3 - sala 2"],
    [362257,"Wysłanniczka matrony",220,7865,54,27,"Zamierzchłe Arterie p.3"],
    [368552,"Krokozaur jasnobrzuchy",225,7829,36,13,"Zatrute Torfowiska"],
    [369986,"Pancerny maddok",229,7833,37,61,"Dolina Potoku Śmierci"],
    [386913,"Ofiara grzybyfikacji",234,8176,11,18,"Zarosłe Szczeliny p.1 - sala 1"],
    [383254,"Księżycowy strażnik",237,8183,42,22,"Zacienione Wnęki p.1 - sala 2"],
    [221029,"Bubalus",240,3596,61,50,"Regiel Zabłąkanych"],
    [221355,"Cuachic",250,1901,10,75,"Niecka Xiuh Atl"],
    [382606,"Czciciel Quetzalcoatla",255,1926,7,17,"Altepetl Mahoptekan"],
    [385795,"Potworzak",260,4270,86,9,"Skalisty Styk"],
    [385801,"Prawa wiedźma",262,4048,6,85,"Potępione Zamczysko"],
    [405688,"Szalony brzdękacz",266,8538,56,5,"Nieme Góry"],
    [405687,"Pokutujący bębniarz",266,8539,34,93,"Pękający Żleb"],
    [401489,"Twór chaosu",269,8547,23,11,"Szepczące Wyrwy p.1 - sala 4"],
    [207942,"Drakosęp",277,3328,30,20,"Skały Umarłych"],
    [265011,"Wyznawca Hebrehotha",280,3323,10,5,"Namiot Pustynnych Smoków"],
    [405707,"Calathea Ornata",286,5987,86,55,"Rozlewisko Kai"],
    [240249,"Strelitzia Reginae",286,5989,36,65,"Matecznik Szelestu"],
  ];
  const E1IDS = new Set([20469,11638,144843,144842,83567,19091,207915,27681,27494,222523,18990,207647,174801,264317,11501,262386,10642,10774,211459,260939,36976,44064,272989,271620,271622,271621,271647,271648,278178,278177,19377,278181,324466,278543,280909,289564,291608,296120,298864,297515,321235,320044,320040,320009,296557,320526,336892,320385,320237,319188,319144,335492,335001,336198,336702,322199,227394,230481,227461,347168,346331,346255,347502,347836,346920,234176,234897,243043,362553,361898,362257,368552,369986,386913,383254,221029,221355,382606,385795,385801,405688,405687,401489,207942,265011,405707,240249]);                                         // elity (ranga I) – reszta to elity II
  // dodatkowe lokalizacje tej samej elity (klony na innych mapach / w innych miejscach): id → [mapId, x, y, nazwa mapy] – źródło: margoworld.pl („Podobne NPC”)
  const LOCS = {"207915":[[1285,30,59,"Osada Mulusów"]],"27681":[[1267,59,19,"Dzikie Pagórki"]],"27494":[[1267,3,33,"Dzikie Pagórki"]],"18990":[[2317,8,4,"Namiot Bandytów"]],"207647":[[725,4,49,"Las Goblinów"],[725,29,22,"Las Goblinów"],[726,61,59,"Morwowe Przejście"]],"264317":[[705,52,54,"Zapomniany Grobowiec p.5"]],"11501":[[4547,50,77,"Wilcza Skarpa"]],"262386":[[156,25,25,"Krasowa Pieczara p.3"]],"211459":[[5398,11,10,"Kopalnia Kapiącego Miodu p.2 - sala 2"],[5399,31,26,"Kopalnia Kapiącego Miodu p.3"]],"260939":[[202,17,38,"Pieczara Szaleńców - sala 4"]],"36976":[[3300,73,4,"Czeluść Ognistej Pożogi"]],"272989":[[6628,57,66,"Zdradzieckie Przejście p.1"]],"271647":[[6620,28,11,"Erem Czarnego Słońca p.4 - sala 1"]],"271648":[[6621,6,26,"Erem Czarnego Słońca p.4 - sala 2"]],"278181":[[6776,58,49,"Ślepe Wyrobisko"]],"278543":[[3764,9,7,"Płacząca Grota - sala Lamentu"]],"280909":[[246,87,52,"Złowrogie Bagna"]],"289564":[[6935,6,38,"Podziemia Zniszczonej Wieży p.2"]],"291608":[[253,26,61,"Smocze Góry"],[298,55,54,"Smocza Jaskinia"]],"298864":[[2869,77,19,"Ciche Rumowiska"]],"297515":[[2870,45,44,"Dolina Suchych Łez"]],"296557":[[1743,53,9,"Wyspa Magradit"]],"320526":[[2873,51,17,"Ruchome Piaski"]],"336892":[[7469,8,16,"Ognista Studnia p.3"]],"335492":[[1105,59,3,"Czarcie Oparzeliska"]],"335001":[[1106,41,85,"Grobowiec Przodków"]],"336198":[[7482,42,8,"Korytarze Milczących Intryg p.2 - sala 2"]],"336702":[[7484,23,9,"Sala Ukrytych Paktów"]],"322199":[[356,55,27,"Osada Czerwonych Orków"]],"227394":[[5869,4,18,"Nawiedzone Kazamaty p.2 s.2"]],"230481":[[5859,3,16,"Nawiedzone Komnaty - zachód"]],"227461":[[5863,21,24,"Komnaty Czarnej Gwardii - zachód"]],"347168":[[7344,44,19,"Kryształowa Grota p.2 - sala 2"]],"346331":[[5984,26,51,"Głusza Świstu"]],"347502":[[344,75,12,"Kwieciste Przejście"]],"347836":[[7682,43,8,"Bór Zagubionych"]],"346920":[[7697,5,13,"Kanały Nithal p.1 - sala 2"]],"243043":[[3733,39,13,"Wzgórza Obłędu"]],"362553":[[1138,49,58,"Arachnitopia p.3"]],"361898":[[7858,27,45,"Porzucone Noiridum p.3 - sala 3"]],"362257":[[7863,10,12,"Zamierzchłe Arterie p.2 - sala 2"]],"369986":[[7839,36,18,"Jaszczurze Korytarze p.2 - sala 1"]],"386913":[[8168,33,18,"Garb Połamanych Konarów"]],"383254":[[8174,51,39,"Gaj Księżycowego Blasku"]],"221355":[[5667,50,13,"Oztotl Tzacua p.3 - sala 1"]],"382606":[[5707,10,13,"Topan p.12"]],"385801":[[4056,16,16,"Potępione Zamczysko - sala ofiarna"]],"405688":[[8541,17,85,"Krater Uwięzienia"]],"405687":[[8542,7,53,"Rumowisko Szarych Głazów"]],"401489":[[8548,42,37,"Szepczące Wyrwy p.1 - sala 2"]],"265011":[[3335,25,27,"Jaskinia Smoczej Paszczy p.2"]],"405707":[[5988,3,56,"Gvar Hamryd"]]};
  const SKIP_MS = 30000;                                                            // na tyle pomijamy potwora po nieudanej próbie (brak trasy, brak walki, nie stoi)
  const RECHECK_MS = 180000;                                                        // potwór bez timera, którego nie sprawdzano tak długo, dostaje wysoki priorytet (głodzenie przez potwory z Lootloga)
  const LEAD_UNKNOWN_S = 30;                                                         // gdy któryś potwór nie ma timera: potwór z odliczaniem staje się priorytetem tyle s przed oknem (inaczej – dopiero po otwarciu okna)
  let LEAD_S = 0;                                                                 // potwór z odliczaniem staje się priorytetem, gdy do otwarcia okna zostało tyle sekund
  const ROT_MS = 30000;                                                              // tyle stoimy na potworze bez timera, zanim sprawdzimy następnego
  const UP = 10; const DIFF0 = 36;                                                                  // zakres poziomów w dół od poziomu postaci (Nyras)
  const E = () => (typeof window !== 'undefined' ? window.Engine : undefined);
  const now = () => Date.now();

  // =============== LOGIKA (czysta, testowalna) ===============
  const Logic = {
    MON, LOCS,
    mon: id => MON.find(m => m[0] === +id) || null,
    respawnSec(lvl, mult) { const l = Math.min(200, lvl); return (40 + 10.85 * l - 0.02721 * l * l) / (mult || 1); },        // wartość oczekiwana (s)
    respawnWindow(lvl, mult) { const t = Logic.respawnSec(lvl, mult); return [t * 0.9, t * 1.1]; },
    // postać obsługuje elity od swojego poziomu w dół o `win` poziomów (Nyras: 36); poziom > 300 liczy się jak 300, a od 300 w górę dostępne są elity od lvl 250
    range(lvl, win) { const w = win == null ? 36 : win, eff = Math.min(lvl, 300); return [eff >= 300 ? 250 : eff - w, eff >= 300 ? 300 : eff + UP]; },
    eligible(chars, mon, win) { return chars.filter(c => { const r = Logic.range(c.lvl, win); return mon[2] >= r[0] && mon[2] <= r[1]; }).sort((a, b) => { const ba = a.lvl < mon[2] ? 1 : 0, bb = b.lvl < mon[2] ? 1 : 0; return ba - bb || a.lvl - b.lvl; }); },
    // wybór: ręcznie wskazana postać (jeśli się nadaje), inaczej najniższa z pasujących
    pick(chars, mon, win, prefId) { const l = Logic.eligible(chars, mon, win); if (!l.length) return null; if (prefId) return l.find(c => String(c.id) === String(prefId)) || null; return l[0]; },     // postać przypisana ręcznie – tylko ona (gdy niedostępna, np. martwa, potwór czeka)
    // status potwora: 'up' (powinien stać), 'soon' (w oknie odrodzenia), 'down' (martwy), 'unknown' (brak danych)
    status(lastKill, lvl, mult, t) {
      if (!lastKill) return { s: 'unknown', left: null };
      const w = Logic.respawnWindow(lvl, mult), el = ((t || now()) - lastKill) / 1000;
      if (el >= w[1]) return { s: 'up', left: 0 }; if (el >= w[0]) return { s: 'soon', left: Math.round(w[1] - el) }; return { s: 'down', left: Math.round(w[0] - el) };
    },
    // timery z okna Lootloga w grze: kafelki [data-shared-context-menu-key="nyras-timer_<npcId>:<nazwa>"] z czasem HH:MM:SS (ujemny = po terminie) i licznikiem graczy na mapie
    norm: x => String(x || '').replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''),
    tileMatches(tile, mon) {                                                      // kafelek Lootloga dotyczy tego potwora: zgodne ID z kluczem ORAZ nazwa (z klucza lub z tekstu kafelka)
      const k = /-timer_(\d+):(.*)$/.exec(tile.key || ''); if (!k || +k[1] !== +mon[0]) return false; const n = Logic.norm(mon[1]);
      return Logic.norm(k[2]) === n || Logic.norm(tile.text).includes(n); },
    parseTimerTiles(tiles) {                                                      // tiles: [{key, text, players, cls}]; kolor: biały = przed oknem, pomarańczowy = okno otwarte, czerwony/ujemny = po oknie
      const out = {}; (tiles || []).forEach(t => { const k = /-timer_(\d+):/.exec(t.key || ''), tm = /(-?)(\d\d):(\d\d):(\d\d)\s*$/.exec(t.text || ''); if (!k || !tm) return;
        const sec = (+tm[2] * 3600 + +tm[3] * 60 + +tm[4]) * (tm[1] ? -1 : 1), c = t.cls || '', state = (tm[1] || /text-red/.test(c)) ? 'over' : /text-orange/.test(c) ? 'window' : 'before';
        out[k[1]] = { sec, state, players: t.players | 0 }; }); return out; },
    // timery Lootloga: GET api.lootlog.pl/guilds/:guildId/timers?world=nyras -> [{world, npc:{name,lvl,type}, minSpawnTime, maxSpawnTime}]
    parseTimers(json, mon) { const a = Array.isArray(json) ? json : []; const r = a.find(x => x && x.npc && x.npc.name === mon[1]); if (!r) return null; const mn = Date.parse(r.minSpawnTime), mx = Date.parse(r.maxSpawnTime); return isNaN(mn) ? null : { min: mn, max: isNaN(mx) ? mn : mx }; },
    // lootlog: ogólny parser – akceptuje tablicę wpisów lub obiekt {entries|data|items:[…]}; wpis ma pole z nazwą/ID potwora i czas
    parseLoot(json, mon, t) {
      const arr = Array.isArray(json) ? json : (json && (json.entries || json.data || json.items || json.logs || json.fights)) || [];
      const out = []; (arr || []).forEach(r => { const s = JSON.stringify(r); if (s.indexOf(mon[1]) < 0 && s.indexOf('"' + mon[0] + '"') < 0 && s.indexOf(':' + mon[0]) < 0) return;
        let ts = r.time || r.ts || r.timestamp || r.date || r.created || r.t; if (typeof ts === 'string') ts = Date.parse(ts) || +ts; if (ts && ts < 1e11) ts *= 1000; out.push({ at: ts || null, who: r.nick || r.player || r.char || r.user || null, raw: r }); });
      return out;
    }
  };

  // =============== DANE KONTA / STAN ===============
  let api = null, root = null;
  const S = { chars: {}, sel: {}, mult: 3, mode: 'lowest', kills: {}, job: null, auto: false, relog: null };
  const save = () => { if (api) api.storage.set('state', S); };
  const MODID = 'elite2';
  const claim = () => { window.__elitaActive = MODID; };                                              // tylko jeden moduł elit steruje postacią naraz
  const log = () => {};                                                                // logi usunięte na prośbę – wywołania zostają jako puste (bez wpływu na działanie)
  try { localStorage.removeItem('elita2_log_v1'); } catch (err) {}

  function readMe() {
    if (!onWorld()) return null;                                          // zapisz bieżącą postać (konto poznajemy kolejno, przy każdym zalogowaniu)
    const e = E(); if (!e || !e.hero || !e.hero.d || !(e.hero.d.lvl > 0)) return null;
    const d = e.hero.d, id = String(d.id); const c = S.chars[id] = Object.assign(S.chars[id] || {}, { id, nick: d.nick, lvl: d.lvl, prof: d.prof, seen: now() }); return c;
  }
  const me = () => { const e = E(); return e && e.hero && e.hero.d ? String(e.hero.d.id) : null; };
  const chars = () => Object.values(S.chars);
  const availChars = () => chars().filter(c => !((S.dead || {})[c.id] > now()));                      // postacie, które nie czekają na respawn po śmierci
  const parseDur = tx => { const m = /(?:(\d+)\s*h)?\s*(?:(\d+)\s*min)?\s*(?:(\d+)\s*s)?/i.exec(String(tx || '').trim()); return m && (m[1] || m[2] || m[3]) ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null; };
  function readDeath() {                                                                              // martwa postać: czas respawnu z .dazed-time (np. „1min 47s”) – ta postać jest niedostępna do jego końca
    const id = me(); if (!id) return; S.dead = S.dead || {};
    if (E().dead === true) {
      const dz = document.querySelector('.dazed-time'), sec = dz && dz.offsetParent !== null ? parseDur(dz.textContent) : null;
      S.dead[id] = now() + (sec != null ? sec + 2 : 60) * 1000;
      if (S.job && String(S.job.char) === String(id)) { S.job = null; save(); }
    } else if (S.dead[id] > now()) delete S.dead[id];
  }

  // wszystkie postacie konta ze świata Nyras: Engine.characterList.list [{id,nick,world,lvl,prof,icon}]
  const WORLD = 'nyras', onWorld = () => typeof location !== 'undefined' && location.hostname.split('.')[0] === WORLD;      // moduł działa tylko na świecie Nyras
  const worldChars = () => { try { const l = E().characterList.list || []; return l.filter(c => c.world === WORLD); } catch (err) { return []; } };
  function readAccountChars() {
    const l = worldChars(); l.forEach(c => { const id = String(c.id); S.chars[id] = Object.assign(S.chars[id] || {}, { id, nick: c.nick, lvl: c.lvl, prof: c.prof, icon: c.icon }); });
    Object.keys(S.chars).forEach(id => { if (l.length && !l.some(c => String(c.id) === id)) delete S.chars[id]; });         // usuń postacie spoza Nyras / skasowane
    return l.length;
  }

  // =============== LOOTLOG (okno Timery w grze) ===============
  function readTimerTiles() {                                                         // odczyt okna „Timery” Lootloga z DOM gry (świat w kluczu, np. nyras-timer_63628:zorin)
    const tiles = [...document.querySelectorAll('[data-shared-context-menu-key*="-timer_"]')].map(n => { const pl = n.querySelector('[aria-label*="gracz"]');
      const sp = n.querySelector('span[id]'); return { key: n.getAttribute('data-shared-context-menu-key'), text: (n.textContent || '').replace(/\s+/g, ' ').trim(), players: pl ? parseInt(pl.textContent, 10) || 0 : 0, cls: sp ? String(sp.className) : '' }; });
    const d = Logic.parseTimerTiles(tiles.filter(tl => { const id = (/-timer_(\d+):/.exec(tl.key || '') || [])[1], mo = id && Logic.mon(id); return !!mo && Logic.tileMatches(tl, mo); })), t = now();   // tylko kafelki istniejące i o zgodnej nazwie – brak kafelka = polegamy na pamięci
    try {                                                                              // lokalny minutnik gry (gargonem-timer): ma pierwszeństwo; Lootlog uzupełnia resztę (tam nie ma elit I)
      const byName = {}; MON.forEach(mo => { const k = Logic.norm(mo[1]); byName[k] = byName[k] === undefined ? mo : null; });
      document.querySelectorAll('.gargonem-timer').forEach(n => {
        const nm = n.querySelector('.gargonem-timer-name'), tm = n.querySelector('.gargonem-timer-time'); if (!nm || !tm) return;
        const mo = byName[Logic.norm(nm.textContent)], x = /(-?)(\d+):(\d\d):(\d\d)/.exec(tm.textContent || ''); if (!mo || !x) return;      // lokalny minutnik ma pierwszeństwo przed Lootlogiem (Lootlog tylko uzupełnia)
        const sec = (+x[2] * 3600 + +x[3] * 60 + +x[4]) * (x[1] ? -1 : 1), w = Logic.respawnWindow(mo[2], S.mult), toMin = sec - (w[1] - w[0]);     // lokalny minutnik odlicza do MAKSYMALNEGO czasu respawnu: czas do minimum = czas na minutniku − długość okna
        d[mo[0]] = { sec: sec < 0 ? sec : toMin > 0 ? toMin : sec, state: sec < 0 ? 'over' : toMin > 0 ? 'before' : 'window', players: d[mo[0]] ? d[mo[0]].players : 0 };
      });
    } catch (err) {}
    S.dom = S.dom || {}; S.kills = S.kills || {};
    Object.keys(S.dom).forEach(id => { if (!Logic.mon(id)) delete S.dom[id]; });                       // śmieci z dawnych wersji (nie-E2)
    Object.keys(d).forEach(id => {
      const pv = S.dom[id], fresh = pv && t - pv.at < 8000;                                              // wnioskujemy o zabiciu tylko z porównania ze świeżym odczytem (nie po relogu / długiej przerwie)
      if (fresh && ((pv.state !== 'before' && d[id].state === 'before') || (pv.state === 'before' && d[id].state === 'before' && d[id].sec > pv.sec - Math.round((t - pv.at) / 1000) + 45))) { S.kills[id] = t; if (S.skip) delete S.skip[id]; if (S.ign) delete S.ign[id]; if (!(S.job && String(S.job.mon) === String(id) && S.job.stage === 'hunt')) log('Lootlog: ' + (Logic.mon(id) || [])[1] + ' zabity przez kogoś – timer znany (' + fmt(d[id].sec) + ')'); }   // timer skoczył w górę = ktoś zabił potwora
      S.dom[id] = { at: t, sec: d[id].sec, state: d[id].state, players: d[id].players };
    });
    return Object.keys(d).length;
  }
  // ktoś już bije: wpis nowszy niż 90 s – uznajemy, że walka trwa / potwór właśnie zabity
  const someoneFighting = async mon => { const dm = S.dom && S.dom[mon[0]]; return !!(dm && now() - dm.at < 15000 && dm.players > 0 && String(E().map.d.id) !== String(mon[3])); };   // ktoś z Lootlogiem stoi na mapie potwora

  // =============== LOKALIZACJE (elita może stać w kilku miejscach) ===============
  const locsOf = m => { const a = [[m[3], m[4], m[5], m[6]]]; (LOCS[m[0]] || []).forEach(l => { if (!a.some(b => b[0] === l[0] && b[1] === l[1] && b[2] === l[2])) a.push(l); }); return a; };
  const curMon = id => { const m = Logic.mon(id); if (!m) return m; const L = locsOf(m), l = L[((S.loc || {})[m[0]] || 0) % L.length]; return [m[0], m[1], m[2], l[0], l[1], l[2], l[3]]; };   // potwór z bieżąco sprawdzaną lokalizacją
  const locHere = m => { try { const d = E().map.d; return locsOf(m).findIndex(l => String(l[0]) === String(d.id) || l[3] === d.name); } catch (err) { return -1; } };
  function pickLoc(m) {                                                                                  // przy nowym zadaniu: zacznij od najbliższej lokalizacji (wg wyceny HeroHunta)
    S.loc = S.loc || {}; const L = locsOf(m); if (L.length < 2) { S.loc[m[0]] = 0; return; }
    let best = S.loc[m[0]] || 0, bc = Infinity;
    try { const h = window.HHX, cur = String(E().map.d.id), pos = [E().hero.d.x | 0, E().hero.d.y | 0];
      L.forEach((l, i) => { const here = String(E().map.d.id) === String(l[0]) || E().map.d.name === l[3]; let c = here ? Math.max(Math.abs(l[1] - pos[0]), Math.abs(l[2] - pos[1])) / 5 : (h && h.costTo ? h.costTo(cur, pos, [String(l[0])]) : null); if (typeof c === 'number' && isFinite(c) && c < bc) { bc = c; best = i; } }); } catch (err) {}
    S.loc[m[0]] = best;
  }
  function nextLoc(m, j) {                                                                               // elity nie ma w tym miejscu – sprawdź następną lokalizację (jeśli jakieś zostały)
    const bm = Logic.mon(m[0]), L = locsOf(bm); j.tried = (j.tried || 0) + 1; if (j.tried >= L.length) return false;
    S.loc = S.loc || {}; S.loc[m[0]] = ((S.loc[m[0]] || 0) + 1) % L.length; j.stage = 'travel'; j.arriveAt = 0; j.seen = false; j.huntAt = now(); save(); lastStep = 0;
    log(m[1] + ': nie ma go tutaj – sprawdzam następne miejsce (' + L[S.loc[m[0]]][3] + ')'); return true;
  }

  // =============== RUCH / WALKA ===============
  const npcOnMap = m => { try { const l = Object.values(E().npcs.getDrawableList() || {}).map(n => n.d || n); return l.find(d => d.nick === m[1]) || l.find(d => +d.id === +m[0] || +d.tpl === +m[0]) || null; } catch (err) { return null; } };   // po nicku (instancja NPC ma inne id niż szablon)
  const mapIdsFor = m => { const ids = []; try { const mp = window.HHX.db().maps; Object.keys(mp).forEach(k => { if (mp[k].name === m[6]) ids.push(String(k)); }); } catch (err) {} if (!ids.length) ids.push(String(m[3])); return ids; };     // ta sama nazwa może mieć kilka id map
  const onMonMap = m => { try { const d = E().map.d; return d.name === m[6] || mapIdsFor(m).includes(String(d.id)); } catch (err) { return false; } };
  function goMap(mapId) { const h = window.HHX; if (!h || !h.navStep) return 'brak HeroHunta (włącz moduł HeroHunt)'; return h.navStep(mapId); }
  // teleport z torby, jeśli z jego miejsca docelowego jest bliżej do mapy potwora niż pieszo z obecnego miejsca
  const TP_MARGIN_S = 12, TP_USE_S = 4;
  let tpEvalAt = 0;
  function tryTeleport(ids, j) {                                                                         // jeden teleport na zadanie – po nim dalej pieszo
    try {
      const h = window.HHX; if (!h || !h.tps || !h.costTo) return false;
      S.tpBad = S.tpBad || {}; const t0 = now();
      if (!S.tpTry && t0 - tpEvalAt < 5000) return false; tpEvalAt = t0;                                  // wycena teleportu (kosztowne liczenie tras) co 5 s, nie co tik
      if (S.tpTry) {                                                                                     // sprawdź, czy poprzednie użycie zadziałało (mapa się zmieniła)
        if (String(E().map.d.id) !== String(S.tpTry.map)) { S.tpTry = null; return false; }
        if (t0 - S.tpTry.t < 6000) return true;                                                          // czekamy na przeniesienie
        S.tpBad[S.tpTry.id] = t0 + 120000; S.tpTry = null; if (j) j.tpDone = false;                       // nie zadziałał – chwilowo go nie używamy, można spróbować innego
      }
      S.tpMon = S.tpMon || {}; const mk = j && String(j.mon); if (j && (j.tpDone || (mk && S.tpMon[mk] > t0))) return false;      // raz na zadanie i raz na 10 min na tego samego potwora (zabezpieczenie przed pętlą)
      const cur = String(E().map.d.id), pos = [E().hero.d.x | 0, E().hero.d.y | 0];
      const walk = h.costTo(cur, pos, ids); const tps = h.tps().filter(t => t.wait <= 0 && !(S.tpBad[t.id] > t0));
      let best = null, bc = Infinity; tps.forEach(t => { const c = TP_USE_S + h.costTo(t.map, [t.x, t.y], ids); if (c < bc) { bc = c; best = t; } });
      if (best && !isFinite(walk) && isFinite(bc)) { S.tpTry = { id: best.id, map: cur, t: t0 }; if (j) { j.tpDone = true; S.tpMon[mk] = t0 + 600000; } save(); h.useTp(best.id); return true; }      // pieszo brak trasy, a z teleportu jest – bierzemy teleport
      if (!isFinite(walk)) return false;
      if (best && bc + TP_MARGIN_S < walk && bc < walk * 0.7) { S.tpTry = { id: best.id, map: cur, t: t0 }; if (j) { j.tpDone = true; S.tpMon[mk] = t0 + 600000; } save(); h.useTp(best.id); log('teleport: ' + (best.name || best.item) + ' (~' + Math.round(bc) + ' s zamiast ~' + (isFinite(walk) ? Math.round(walk) : '∞') + ' s pieszo)'); return true; }
    } catch (err) {}
    return false;
  }
  // podsłuch poleceń ruchu (diagnostyka „krok i stop”): Elita2.walkLog() – ostatnie wywołania autoGoTo z celem, pozycją i źródłem
  const WL = []; let wlOn = false;
  function hookWalk() { try { const h = E().hero; if (wlOn || !h || typeof h.autoGoTo !== 'function' || h.autoGoTo.__wl) return; const o = h.autoGoTo; const f = function (p) { try { const st = String(new Error().stack || '').split('\n').slice(2, 6).map(x => x.trim().replace(/^at\s+/, '').replace(/https?:\/\/[^\s)]*\//g, '')).join(' < '); WL.push({ t: Date.now() % 1000000, to: p && [p.x, p.y], at: [h.d.x, h.d.y], map: E().map.d.id, job: S.job ? S.job.stage + ':' + S.job.mon : null, from: st }); const en = WL[WL.length - 1]; setTimeout(() => { try { en.po700ms = [h.d.x, h.d.y]; const rd = h.road || h.path || h.d.path || h.d.road; en.droga = rd ? (rd.length != null ? rd.length : typeof rd) : null; } catch (err) {} }, 700); if (WL.length > 60) WL.shift(); } catch (err) {} return o.apply(this, arguments); }; f.__wl = 1; h.autoGoTo = f; wlOn = true; } catch (err) {} }
  const wk = { x: -1, y: -1, px: -1, py: -1, moved: 0, sent: 0 };
  function walkTo(x, y) {                                                                                // nie wydawaj nowego polecenia, dopóki postać idzie do tego samego celu (ponowne autoGoTo co chwilę przerywa marsz po jednym kroku)
    try {
      const h = E().hero, d = h.d, t = now();
      if (d.x !== wk.px || d.y !== wk.py) { wk.px = d.x; wk.py = d.y; wk.moved = t; }
      if (wk.x === x && wk.y === y && t - wk.sent < 20000 && t - wk.moved < 1500) return true;           // idzie – nie przeszkadzamy
      wk.x = x; wk.y = y; wk.sent = t; wk.moved = t; let tg = null; try { tg = window.HHX && window.HHX.nearTarget && window.HHX.nearTarget(x, y, 2); } catch (err) {} if (tg) { x = tg[0]; y = tg[1]; } h.autoGoTo({ x, y }); return true;
    } catch (err) { return false; } }
  // =============== TYTANI (obstawianie w przerwach między elitami) ===============
  // [id NPC, nazwa, lvl, id mapy, x, y, nazwa mapy] – respawn tytana (margoworld.pl/npc/titan)
  const TITANS = [[49550, 'Dziewicza Orlica', 51, 1800, 13, 45, 'Migotliwa Pieczara'], [47071, 'Zabójczy Królik', 70, 1745, 14, 18, 'Grota Caerbannoga - leże bestii'], [51534, 'Renegat Baulus', 101, 6950, 27, 11, 'Bandyckie Chowisko - skarbiec'],
    [49314, 'Piekielny Arcymag', 131, 7061, 23, 13, 'Wulkan Politraki - Piekielne Czeluście'], [333269, 'Versus Zoons', 154, 7478, 29, 10, 'Lokum Złych Goblinów - pracownia'], [240524, 'Łowczyni Wspomnień', 177, 6058, 31, 13, 'Źródło Wspomnień'],
    [237283, 'Przyzywacz Demonów', 204, 5947, 22, 20, 'Komnata Krwawych Obrzędów'], [368337, 'Maddok Magua', 231, 7849, 15, 54, 'Nora Jaszczurzych Koszmarów - źródło'], [75381, 'Tezcatlipoca', 258, 5710, 20, 10, 'Teotihuacan'],
    [257037, 'Barbatos Smoczy Strażnik', 285, 3313, 11, 14, 'Sala Zrujnowanej Świątyni'], [4876, 'Tanroth', 300, 2758, 32, 13, 'Sala Tronowa']];
  const titanOf = id => TITANS.find(t => t[0] === +id) || null;
  const titanHolders = () => { const as = S.titan || {}; return Object.keys(as).filter(c => as[c] && titanOf(as[c]) && S.chars[c] && !((S.dead || {})[c] > now())); };
  const PARK_LEAD_S = 5;                                                                 // na elitę logujemy 5 s przed minimalnym czasem respawnu (początek okna wg wzoru)
  let parkStepAt = 0;
  function parkStep() {                                                                  // przerwa między elitami: postać przypisana do tytana stoi przy jego respawnie
    const hs = titanHolders(); if (!S.titanOn || !hs.length) return false;
    const cur = me(), hid = hs.includes(cur) ? cur : hs[0], t = titanOf(S.titan[hid]);
    S.park = { char: hid, titan: t[1], at: now() };
    if (cur !== hid) {                                                                   // przelogowanie na postać obstawiającą tytana
      if (now() - (S.parkRelogAt || 0) < 20000) return true; S.parkRelogAt = now(); S.parkTry = (S.parkTry || 0) + 1;
      if (S.parkTry > 4) { S.titanOn = false; S.parkTry = 0; save(); try { render(); } catch (err) {} return false; }                 // 4 nieudane próby – wyłącz obstawianie, elity działają dalej
      save(); clickAvatar(hid); return true;
    }
    S.parkTry = 0;
    if (now() - parkStepAt < 1200) return true; parkStepAt = now();
    const e = E(), here = String(e.map.d.id) === String(t[3]);
    if (!here) { const pj = S.parkJob = S.parkJob || { mon: 'titan' }; if (tryTeleport([String(t[3])], pj)) return true; try { const r = window.HHX && window.HHX.navStepPos ? window.HHX.navStepPos(t[3], t[4], t[5]) : 'brak HeroHunta'; S.park.txt = r; } catch (err) {} return true; }
    S.parkJob = null; const d = e.hero.d;
    if (Math.max(Math.abs(d.x - t[4]), Math.abs(d.y - t[5])) > 2) walkTo(t[4], t[5]); else S.park.txt = 'stoję przy ' + t[1];
    return true;
  }
  function nearSpot(m, h) {                                                                // „na miejscu”: ≤2 pola od respawnu albo ≤8 pól i w tym samym obszarze mapy (nie trzeba schodzić na samo pole)
    const dd = Math.max(Math.abs(m[4] - h.x), Math.abs(m[5] - h.y)); if (dd <= 2) return true; if (dd > 8) return false;
    try { return !!(window.HHX && window.HHX.spotAreas && String(E().map.d.id) === String(m[3]) && (() => { const a = window.HHX.spotAreas(m[3], m[4], m[5]), lg = window.HHX.liveGroup ? window.HHX.liveGroup(m[3]) : null; return !a || lg == null || a.includes(String(lg)); })()); } catch (err) { return false; }
  }
  // =============== ZAPRASZANIE DO GRUPY ===============
  // przycisk w panelu: gdy włączony, co ~2 s zaprasza do grupy jednego gracza z mapy (komenda gry party&a=inv&id=…), każdego najwyżej raz na 3 min
  const INV = { at: 0, sent: {}, log: [] };
  function partyIds() {                                                                  // id graczy już w naszej grupie (różne wersje gry trzymają je w różnych polach)
    const ids = new Set();
    try { const pt = E().party; const src = pt && (pt.list || pt.members || (typeof pt.getMembers === 'function' && pt.getMembers()) || pt.d); if (src) Object.values(src).forEach(x => { const d = (x && x.d) || x; if (d && d.id != null) ids.add(String(d.id)); }); } catch (err) {}
    return ids;
  }
  function inviteTick() {
    if (!S.invOn || !E() || typeof window._g !== 'function') return;
    const t = now(); if (t - INV.at < 2000) return; INV.at = t;
    try {
      const e = E(); if (e.battle && e.battle.show) return;
      const me_ = String((e.hero.d || {}).id), pids = partyIds();
      const list = Object.values((e.others && e.others.getDrawableList && e.others.getDrawableList()) || {}).map(o => o.d || o).filter(d => d && d.id != null && String(d.id) !== me_ && !pids.has(String(d.id)) && !(INV.sent[d.id] > t - 180000));
      if (!list.length) return;
      list.sort((a, b) => Math.max(Math.abs(a.x - e.hero.d.x), Math.abs(a.y - e.hero.d.y)) - Math.max(Math.abs(b.x - e.hero.d.x), Math.abs(b.y - e.hero.d.y)));
      const d = list[0]; INV.sent[d.id] = t; window._g('party&a=inv&id=' + d.id);
      INV.log.push(new Date(t).toLocaleTimeString() + ' ' + (d.nick || d.id)); if (INV.log.length > 30) INV.log.shift();
    } catch (err) {}
  }
  function attack(d) {                                                                // atak NPC: dokładnie to polecenie, które gra wysyła przy ręcznym ataku (podsłuch _g)
    const e = E(), cmd = 'fight&a=attack&id=-' + d.id + '&ff=1', hd = e.hero.d;
    console.log('[Elita2] atak', cmd, { npc: { id: d.id, nick: d.nick, x: d.x, y: d.y, tpl: d.tpl, wt: d.wt, type: d.type }, hero: { x: hd.x, y: hd.y }, bitwa: !!(e.battle && e.battle.show) });
    try { if (typeof window._g === 'function') { window._g(cmd); return cmd + ' (npc ' + d.x + ',' + d.y + ' ja ' + hd.x + ',' + hd.y + ')'; } } catch (err) { return 'błąd: ' + err.message; }
    return 'brak _g';
  }

  // podsłuch poleceń _g: włącz Elita2.spy(), zaatakuj potwora ręcznie (prawy przycisk / kliknięcie), potem Elita2.spy(false) i wklej wynik
  const spyLog = [];
  function spy(on) {
    if (typeof window === 'undefined') return;
    if (on === false) { if (window.__e2g) { window._g = window.__e2g; window.__e2g = null; } return spyLog.join('\n') || 'brak poleceń'; }
    if (window.__e2g) return 'już włączony'; spyLog.length = 0; window.__e2g = window._g;
    window._g = function (cmd) { try { spyLog.push(new Date().toLocaleTimeString() + '  ' + String(cmd).slice(0, 160)); } catch (err) {} return window.__e2g.apply(this, arguments); }; return 'podsłuch włączony – zaatakuj potwora ręcznie, potem wpisz Elita2.spy(false)';
  }

  // =============== PRZELOGOWANIE ===============
  // Natywny relogger: .relogger__char-group[data-world="nyras"] > .relogger__one-character. Awatar postaci rozpoznajemy po ikonie (= pole icon z characterList)
  // i po kolejności (lista Nyras posortowana rosnąco wg lvl). Klikamy WYŁĄCZNIE w grupie Nyras i tylko gdy ikona się zgadza.
  const bgOf = n => { const d = n.querySelector('.img-avatar-correct'); const m = d && /url\(["']?([^"')]+)/.exec(d.style.backgroundImage || ''); return m ? m[1] : ''; };
  const avatars = () => [...document.querySelectorAll('.relogger__char-group[data-world="' + WORLD + '"] .relogger__one-character')].map((n, i) => ({ i, tip: n.getAttribute('tip-id'), bg: bgOf(n), disabled: n.classList.contains('disabled'), el: n }));
  function avatarOf(charId) {
    const c = worldChars().find(x => String(x.id) === String(charId)); if (!c) return null; const av = avatars(), ends = a => a.bg && c.icon && a.bg.endsWith(c.icon);
    const byIcon = av.filter(ends); if (byIcon.length === 1) return byIcon[0];
    if (byIcon.length > 1 && c.nick) {                                                                   // te same ikony u kilku postaci – rozstrzyga nick w dymku awatara
      const tipTxt = a => { try { const t = E().tips.getTip(a.tip); return (typeof t === 'string' ? t : JSON.stringify(t) || '').toLowerCase(); } catch (err) { return ''; } };
      const nk = String(c.nick).toLowerCase(), byNick = byIcon.filter(a => tipTxt(a).includes(nk)); if (byNick.length === 1) return byNick[0];
    }
    const idx = worldChars().findIndex(x => String(x.id) === String(charId)), a = av[idx]; return a && ends(a) ? a : null;                       // przy tych samych ikonach: kolejność, ale z weryfikacją ikony
  }
  function clickAvatar(charId) {
    if (!onWorld()) return 'to nie świat ' + WORLD; const a = avatarOf(charId); if (!a) return 'nie rozpoznano awatara postaci ' + charId + ' w grupie ' + WORLD + ' (nic nie kliknięto)'; if (a.disabled) return 'to bieżąca postać';
    ['mousedown', 'mouseup', 'click'].forEach(t => a.el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }))); return 'kliknięto awatar postaci ' + ((S.chars[charId] || {}).nick || charId);
  }
  function relogTo(charId) {
    const j = S.job; if (j && now() - (j.relogAt || 0) < 20000) return 'czekam na przelogowanie…';
    if (j) { j.relogAt = now(); j.relogTry = (j.relogTry || 0) + 1; if (j.relogTry > 4) { S.job = null; S.auto = false; save(); return 'przelogowanie nie działa (4 próby) – stop'; } save(); }
    return clickAvatar(charId);
  }
  function probe2() {                                                                // lista postaci: natywny relogger + Engine.characterList (kalibracja powiązania awatar → postać)
    const e = E(), out = {}, short = v => { try { const t = JSON.stringify(v, (k, x) => (typeof x === 'function' ? '[fn]' : x)); return t && t.length > 1800 ? t.slice(0, 1800) + '…' : t; } catch (err) { return '[cykl]'; } };
    const cl = e && e.characterList; out.characterListType = cl === undefined ? 'brak' : typeof cl;
    out.characterListKeys = cl && typeof cl === 'object' ? Object.getOwnPropertyNames(Object.getPrototypeOf(cl) || {}).concat(Object.keys(cl)).slice(0, 50) : null;
    out.characterList = short(cl);
    const g = document.querySelectorAll('.relogger__char-group'); out.grupy = [...g].map(n => ({ n: n.querySelectorAll('.relogger__one-character').length, html: n.outerHTML.slice(0, 700) }));
    out.reloggerHead = (document.querySelector('.relogger') || document.body).outerHTML.slice(0, 900);
    out.tipy = [...document.querySelectorAll('.relogger__one-character[tip-id]')].slice(0, 4).map(n => { let t = null; try { t = e.tips && e.tips.getTip ? e.tips.getTip(n.getAttribute('tip-id')) : null; } catch (err) {} return { tip: n.getAttribute('tip-id'), cls: n.className, tip_: t }; });
    out.charInfo = typeof window.getCharacterInfo === 'function' ? short(window.getCharacterInfo(String(e.hero.d.id))) : 'brak';
    out.qtrack = document.cookie.split(';').map(s => s.trim()).filter(s => /^(qtrack|mchar_id|user_id)/.test(s));
    console.log('[Elita2 probe2]', out); return JSON.stringify(out, null, 1);
  }
  function probe() {
    const e = E(), out = {}; const keys = o => { const s = new Set(); for (let x = o; x && x !== Object.prototype; x = Object.getPrototypeOf(x)) Object.getOwnPropertyNames(x).forEach(k => s.add(k)); return [...s]; };
    out.engine = e ? keys(e).filter(k => /char|login|logout|relog|account|select|world|user/i.test(k)) : null;
    out.hero = e && e.hero ? keys(e.hero).filter(k => /char|login|logout|account/i.test(k)) : null;
    out.heroD = e && e.hero && e.hero.d ? { id: e.hero.d.id, nick: e.hero.d.nick, lvl: e.hero.d.lvl, account: e.hero.d.account, world: e.hero.d.world || e.hero.d.worldName } : null;
    out.globals = Object.keys(window).filter(k => /char|login|logout|relog|account|loot/i.test(k)).slice(0, 40);
    out.dom = [...document.querySelectorAll('[class*="char" i],[id*="char" i],[class*="select" i]')].slice(0, 15).map(n => n.tagName + '.' + String(n.className).slice(0, 60) + '#' + n.id + ' «' + (n.textContent || '').trim().slice(0, 40) + '»');
    out.avatars = avatars().map(a => ({ i: a.i, tip: a.tip, bg: a.bg.slice(-40), disabled: a.disabled, postac: ((worldChars().find(c => avatarOf(c.id) && avatarOf(c.id).el === a.el)) || {}).nick || null }));
    out.url = location.href; out.cookies = document.cookie.split(';').map(s => s.split('=')[0].trim());
    console.log('[Elita2 probe]', out); return JSON.stringify(out, null, 1);
  }

  // =============== PLANER ===============
  const cfgOf = id => S.sel[id] || null;
  function statusOf(m) {
    const dm = S.dom && S.dom[m[0]], t = now();                                                  // okno Lootloga w grze (odczyt < 15 s temu) ma pierwszeństwo
    if (dm && t - dm.at < 15000 && S.ign && S.ign[m[0]]) { if (dm.state === 'before') delete S.ign[m[0]]; }   // timer znów odlicza (prawdziwe zabicie) – wracamy do odczytu z okna
    if (dm && t - dm.at < 15000 && !(S.ign && S.ign[m[0]])) {                                       // biały = przed oknem (odliczanie do otwarcia), pomarańczowy = okno otwarte, czerwony = po oknie
      if (dm.state === 'window') return { s: 'soon', left: Math.max(0, dm.sec - Math.round((t - dm.at) / 1000)) };                                    // okno otwarte (pomarańczowy)
      if (dm.state === 'over') return { s: 'up', left: 0 };                                       // po maks. czasie (czerwony) – stoi albo ktoś go zbił bez naszej wiedzy
      const r = dm.sec - Math.round((t - dm.at) / 1000); return r <= 0 ? { s: 'soon', left: 0 } : { s: 'down', left: r }; }
    return Logic.status(S.kills[m[0]], m[2], S.mult); }
  // czy potwór ma już za sobą maksymalny czas respawnu (powinien stać, a go nie ma → ktoś go zbił bez naszej wiedzy)
  function pastMax(m) {
    const w = Logic.respawnWindow(m[2], S.mult), t = now(), dm = S.dom && S.dom[m[0]];
    if (dm && t - dm.at < 15000 && !(S.ign && S.ign[m[0]])) return dm.state === 'over';
    const k = S.kills[m[0]]; return !!k && (t - k) / 1000 >= w[1];
  }
  // potwora nie ma po upływie maksymalnego respawnu: zapisz zabicie w chwili minimalnego czasu respawnu (najwcześniejszy możliwy respawn) i licz od niego kolejne okno
  function missed(m) {
    const w = Logic.respawnWindow(m[2], S.mult), t = now(), dm = S.dom && S.dom[m[0]]; let k = S.kills[m[0]];
    if (dm && t - dm.at < 15000 && !(S.ign && S.ign[m[0]]) && dm.state === 'over') k = t - (-(dm.sec - Math.round((t - dm.at) / 1000)) + w[1]) * 1000;   // tylko timer Lootloga: ile po terminie
    if (!k) return false;
    let n = k + w[0] * 1000; while (n + w[1] * 1000 <= t) n += w[0] * 1000;
    S.kills[m[0]] = n; S.ign = S.ign || {}; S.ign[m[0]] = 1; S.job = null; save();
    log(m[1] + ': nie ma go po maks. czasie respawnu – zapisuję zabicie w chwili min. respawnu, następne okno za ' + Math.max(0, Math.round((n + w[0] * 1000 - t) / 1000)) + ' s'); return true;
  }
  const imminent = r => r.st.s === 'soon' || (r.st.s === 'down' && r.st.left <= LEAD_S);      // okno otwarte lub otworzy się w ciągu 90 s – ten zawsze pierwszy
  // ważność: 0 = okno otwarte (najpierw ten, któremu najmniej zostało do maks. respawnu), 1 = po maks. czasie (zweryfikuj i zapisz) lub otwiera się ≤90 s, 2 = brak timera (pilnujemy), 3 = odliczanie
  const rankOf = r => imminent(r) ? 0 : ((r.st.s === 'unknown' && now() - ((S.visit || {})[r.m[0]] || 0) > RECHECK_MS)) ? 1 : (r.st.s === 'up' || r.st.s === 'unknown') ? 2 : 3;     // po maks. czasie i brak timera mają tę samą rangę – wybieramy na zmianę (najdawniej sprawdzany)
  function plan() {                                                                    // co teraz robić: lista kandydatów (włączone potwory posortowane wg gotowości)
    const act = Object.keys(S.sel).filter(id => S.sel[id].on && !((S.skip || {})[id] > now())).map(id => Logic.mon(id)).filter(Boolean);
    const rows = act.map(m => { const st = statusOf(m), c = Logic.pick(availChars(), m, DIFF0, S.sel[m[0]].char); return { m, st, c }; });
    LEAD_S = PARK_LEAD_S;                  // są potwory bez timera → wyprzedzenie 30 s; wszystkie timery znane → idziemy wg najniższego timera
    const rank = rankOf;
    const toMax = r => { const w = Logic.respawnWindow(r.m[2], S.mult); return (r.st.left || 0) + (r.st.s === 'down' ? w[1] - w[0] : 0); };      // czas do MAKSYMALNEGO respawnu: dla okna otwartego left to już czas do maksimum, dla odliczającego (left = czas do minimum) dodajemy długość okna
    const key = r => (r.st.s === 'unknown' || r.st.s === 'up') ? ((S.visit || {})[r.m[0]] || 0) : (rank(r) === 0 ? toMax(r) : (r.st.left || 0));                                  // najkrótszy czas do respawnu wygrywa (bez „kosztu przelogowania” – różnica nawet 10 s ma decydować)   // bez timera: najdawniej sprawdzany pierwszy (rotacja)                                         // w obrębie grupy: najmniejszy czas do respawnu
    const here = r => (r.c && String(r.c.id) === me() ? 0 : 1);                                           // przy remisie – bez przelogowania
    const near = r => { const k = rank(r); return k >= 1 && k <= 2 && locHere(r.m) >= 0 ? 0 : 1; };              // bez okna na liście: najpierw elity, które mają miejsce na mapie, na której stoimy (bez wychodzenia z mapy)
    return rows.sort((a, b) => rank(a) - rank(b) || near(a) - near(b) || key(a) - key(b) || here(a) - here(b) || a.m[2] - b.m[2]);
  }
  function summary() {                                                                 // krótki obraz sytuacji: co gotowe, czego brak timera, co odlicza
    const rows = plan(), f = r => r.m[1] + (r.c ? ' [' + r.c.nick + ']' : ' [brak postaci]');
    const g = rows.filter(imminent).map(r => f(r) + (r.st.left ? ' ' + r.st.left + 's' : ' TERAZ')), u = rows.filter(r => r.st.s === 'unknown').map(f), d = rows.filter(r => r.st.s === 'down' && !imminent(r)).map(r => f(r) + ' ' + fmt(r.st.left));
    return 'okna: ' + (g.join(', ') || '–') + ' | bez timera: ' + (u.join(', ') || '–') + ' | odliczają: ' + (d.join(', ') || '–');
  }
  const battleHas = m => { try { const w = E().battle.warriorsList || {}; return Object.keys(w).some(k => { const x = w[k] || {}, nm = x.name || x.nick || (x.d && (x.d.name || x.d.nick)) || ''; return nm === m[1] || String(k) === String(-m[0]) || String(x.id) === String(-m[0]) || String(x.id) === String(m[0]); }); } catch (err) { return false; } };   // czy w trwającej walce bierze udział ten potwór
  const inBattle = () => { try { const b = E().battle; return !!(b && b.warriorsList && Object.keys(b.warriorsList).length && b.show !== false && !b.endBattle); } catch (err) { return false; } };   // jak w Spell Triggerze
  let busy = false, lastStep = 0;
  async function loop() {
    if (S.auto && window.__elitaActive && window.__elitaActive !== MODID) { S.auto = false; S.job = null; save(); try { render(); } catch (err) {} return; }      // drugi moduł elit przejął sterowanie
    if (S.auto && !window.__elitaActive) claim();
    if (busy || !S.auto || !E() || !readMe()) return;
    readDeath();
    busy = true;
    try {
      let j = S.job;
      if (!inBattle()) {                                                                                 // elita II stoi na mapie, na której właśnie jesteśmy (np. po relogu) – bij ją od razu, zamiast ruszać dalej
        const mc = availChars().filter(c => String(c.id) === me());
        const here = mc.length && Object.keys(S.sel).filter(id => S.sel[id].on && !((S.skip || {})[id] > now()) && !(j && String(j.mon) === String(id) && j.stage === 'hunt')).map(id => Logic.mon(id)).filter(Boolean).find(m => !(S.sel[m[0]].noHit) && (!S.sel[m[0]].char || String(S.sel[m[0]].char) === me()) && Logic.eligible(mc, m, DIFF0).length && locHere(m) >= 0 && npcOnMap(m));
        if (here) { log('na mapie stoi ' + here[1] + ' – biję od razu'); S.loc = S.loc || {}; S.loc[here[0]] = locHere(here); S.job = j = { mon: here[0], char: me(), stage: 'hunt', t: now(), huntAt: now(), wait: false }; save(); }
      }
      const open = () => plan().find(r => r.c && rankOf(r) <= 1);                // potwór z oknem respawnu
      const standing = !!(j && j.stage === 'hunt' && Logic.mon(j.mon) && npcOnMap(Logic.mon(j.mon)));        // potwór stoi przed nami – nic nie przerywa dobijania go
      if (j && !j.wait && !j.fought && !inBattle() && !standing) {                                                  // pilniejszy potwór (okno blisko maks., przeterminowany timer) przerywa bieżące zadanie
        const rows = plan(), cur = rows.find(r => String(r.m[0]) === String(j.mon)), o = rows.find(r => r.c);
        if (o && cur && String(o.m[0]) !== String(j.mon) && rankOf(o) < rankOf(cur)) { log('pilniejszy: ' + o.m[1] + ' (' + (o.st.s === 'soon' ? 'okno, do maks. ' + o.st.left + ' s' : o.st.s) + ') zamiast ' + cur.m[1]); S.job = j = null; save(); }
        else if (!cur && o) { log('zadanie ' + Logic.mon(j.mon)[1] + ' nieaktualne – wybieram od nowa'); S.job = j = null; save(); }
      }
      if (j && j.wait && j.stage !== 'hunt-fight' && !standing) { const pl0 = plan(), o = pl0.find(r => r.c && String(r.m[0]) !== String(j.mon) && rankOf(r) <= 2), cr = pl0.find(r => String(r.m[0]) === String(j.mon)); if (o && !(cr && rankOf(cr) <= rankOf(o))) { log('okno respawnu: ' + o.m[1] + ' – przerywam czekanie'); S.job = null; save(); return; } }   // czekamy na potwora bez timera, ale otwarte okno ma pierwszeństwo
      if (j && S.sel[j.mon] && S.sel[j.mon].char && String(S.sel[j.mon].char) !== String(j.char) && !inBattle()) { log('zadanie na innej postaci niż wybrana – wybieram od nowa'); S.job = j = null; save(); }       // postać wybrana ręcznie ma pierwszeństwo nad zapamiętanym zadaniem
      if (j && !(S.sel[j.mon] && S.sel[j.mon].on)) { S.job = j = null; save(); }                               // potwór odznaczony – porzuć zadanie
      if (j && String(j.char) !== me() && j.stage !== 'relog') {                                            // jesteśmy na innej postaci niż przypisana do zadania (np. po śmierci/ręcznym relogu) – nigdy nie idziemy tą cudzą na potwora
        if (((S.dead || {})[j.char] > now())) { log('postać przypisana do ' + j.mon + ' nie żyje – zadanie anulowane'); S.job = j = null; save(); }       // martwa: zadanie na ten potwór czeka, aż wstanie
        else { j.stage = 'relog'; j.relogAt = 0; j.relogTry = 0; save(); }
      }
      if (!j) {
        let cand = open(), wait = false;
        if (!cand) { cand = plan().find(r => r.c); wait = !!cand && cand.st.s !== 'up'; }
        else if (cand.st.s === 'down' || cand.st.s === 'unknown') wait = true;                                                                      // jeszcze nie otwarte – ustaw się na miejscu   // brak okna: czekamy na miejscu na potwora bez timera (albo z najkrótszym odliczaniem)
        if (S.titanOn && (!cand || (rankOf(cand) >= 3 && (cand.st.left || 0) > PARK_LEAD_S)) && parkStep()) return;                                           // przerwa między elitami → obstawiamy tytana
        if (!cand) { log('brak gotowego potwora / postaci spełniającej przewagę lvl'); return; }
        if (!wait && !(S.sel[cand.m[0]] && S.sel[cand.m[0]].noHit) && await someoneFighting(cand.m)) { log(cand.m[1] + ': ktoś już bije (Lootlog), pomijam'); S.skip = S.skip || {}; S.skip[cand.m[0]] = now() + SKIP_MS; save(); return; }
        if (cand.st.s === 'unknown' || cand.st.s === 'up') { S.visit = S.visit || {}; S.visit[cand.m[0]] = now(); }
        pickLoc(cand.m); j = S.job = { mon: cand.m[0], char: cand.c.id, tried: 0, stage: String(cand.c.id) === me() ? 'travel' : 'relog', t: now(), wait }; save(); log((wait ? 'czekam na: ' : 'zadanie: ') + cand.m[1], '→ postać', cand.c.nick + '\n' + summary());
      }
      const m = curMon(j.mon);
      if (j.stage === 'relog') { if (me() === String(j.char)) { j.stage = 'travel'; save(); } else { const r = relogTo(j.char); log('przelogowanie:', r); return; } }
      if (j.stage === 'travel') {
        if (onMonMap(m) || npcOnMap(m)) { j.stage = 'hunt'; j.huntAt = now(); save(); }
        else if (now() - lastStep > 1200) { lastStep = now(); let r = ''; const ids = mapIdsFor(m); if (tryTeleport(ids, j)) return; for (const id of ids) { r = (String(id) === String(m[3]) && window.HHX && window.HHX.navStepPos) ? window.HHX.navStepPos(id, m[4], m[5]) : goMap(id); if (!/^brak trasy/.test(r)) break; }
          let known = false; try { known = ids.some(id => window.HHX.db().maps[id]); } catch (err) {}
          const cur = (() => { try { return E().map.d.name + ' #' + E().map.d.id; } catch (err) { return '?'; } })();
          if (/^brak trasy|nieznana/.test(r)) { j.noRoute = (j.noRoute || 0) + 1; if (j.noRoute >= 3) { S.skip = S.skip || {}; S.skip[m[0]] = now() + SKIP_MS; S.job = null; save(); log(); return; } } else j.noRoute = 0;
          log('podróż do: ' + m[1] + ' (' + m[6] + ', id ' + ids.join('/') + ') z: ' + cur + ' → ' + r + (known ? '' : ' [HeroHunt nie zna tej mapy – wejdź na nią raz ręcznie]')); }
      }
      if (j.stage === 'hunt' && !onMonMap(m) && !npcOnMap(m)) { j.stage = 'travel'; j.arriveAt = 0; save(); return; }       // wyszliśmy z mapy elity (objazd przez jaskinie) – wracamy do podróży
      if (j.stage === 'hunt') {
        const d = npcOnMap(m); if (d) j.seen = true;
        if (inBattle()) { j.inFight = true; j.lastBattle = now(); if (battleHas(m)) { j.fought = true; j.wait = false; } return; }          // walka z kimś innym (np. przeciwnik na mapie) NIE jest zabiciem elity
        if (j.inFight) { if (now() - (j.lastBattle || 0) < 2500) return; j.inFight = false; j.seen = !!npcOnMap(m) || j.seen; }       // po walce chwila na odświeżenie listy NPC; elita nadal stoi → nic nie zabite, bijemy dalej
        if (!j.fought && ((j.seen && !d) || ((S.kills[m[0]] || 0) > (j.huntAt || j.t) + 1000))) j.fought = true;          // potwór zniknął po tym, jak był na mapie, albo timer Lootloga się zresetował = zabity
        const noHit = !!(S.sel[m[0]] && S.sel[m[0]].noHit);
        if (!j.fought && d && !j.wait && !noHit && now() - (j.huntAt || j.t) > 90000) { S.skip = S.skip || {}; S.skip[m[0]] = now() + SKIP_MS; S.job = null; save(); log(m[1] + ': walka nie ruszyła w 90 s – pomijam na 30 s, wybieram następnego'); return; }                                          // trwa walka – nie przeszkadzamy (Spell Trigger / ręcznie)
        if (j.fought) { S.kills[m[0]] = now(); S.skip = S.skip || {}; S.skip[m[0]] = now() + SKIP_MS; S.job = null; save(); lastStep = 0; log('zabity', m[1], '– następny respawn ok.', Math.round(Logic.respawnSec(m[2], S.mult)), 's'); return; }
        if (!d && !j.fought && now() - (j.huntAt || j.t) > 4000 && pastMax(m) && missed(m)) { lastStep = 0; return; }
        if (!d) {                                                                                       // elity nie widać: mgła wojny – trzeba podejść pod jej miejsce, dopiero potem wiadomo, czy stoi
          const e = E().hero.d, atSpot = nearSpot(m, e), st = statusOf(m).s;
          if (!atSpot) { j.arriveAt = 0; if (now() - lastStep > 1200) { lastStep = now(); let nr = 'na miejscu'; try { if (window.HHX && window.HHX.navStepPos) nr = window.HHX.navStepPos(m[3], m[4], m[5]); } catch (err) {} if (nr === 'na miejscu' || /^brak trasy|nieznana|nie gotowa|błąd/.test(nr)) walkTo(m[4], m[5]); } return; }       // spot w innym obszarze mapy (np. za jaskiniami) – HeroHunt wyznacza drogę przez inne mapy
          if (!j.arriveAt) j.arriveAt = now();
          const waited = now() - j.arriveAt;
          if (st === 'down') { if (now() - lastStep > 15000) { lastStep = now(); log('czekam na ' + m[1] + ' (' + m[6] + ')\n' + summary()); } return; }           // znany timer, okno jeszcze nie otwarte – stoimy na miejscu
          if (st === 'soon') { if (waited > 8000 && nextLoc(m, j)) return; return; }                          // okno otwarte – czekamy na miejscu (albo sprawdzamy inne miejsce, jeśli są)
          if (waited > 2500) {                                                                                // dotarliśmy, lista NPC odświeżona, elity brak: inne miejsce albo następny potwór
            if (nextLoc(m, j)) return;
            S.visit = S.visit || {}; S.visit[m[0]] = now(); S.skip = S.skip || {}; S.skip[m[0]] = now() + SKIP_MS; S.job = null; save(); lastStep = 0;
            log(m[1] + ': nie stoi (sprawdzone ' + locsOf(Logic.mon(m[0])).length + ' miejsc) – biorę następnego'); }
          return; }
        const dist = Math.max(Math.abs(d.x - E().hero.d.x), Math.abs(d.y - E().hero.d.y));
        if (noHit) {                                                                                      // „nie bij”: stoimy w miejscu respawnu – nie podchodzimy do potwora i nie atakujemy
          const hh = E().hero.d, away = !nearSpot(m, hh);
          if (away && !j.stoodAtSpot) { if (now() - lastStep > 1200) { lastStep = now(); let nr = 'na miejscu'; try { if (window.HHX && window.HHX.navStepPos) nr = window.HHX.navStepPos(m[3], m[4], m[5]); } catch (err) {} if (nr === 'na miejscu' || /^brak trasy|nieznana|nie gotowa|błąd/.test(nr)) walkTo(m[4], m[5]); } }
          else j.stoodAtSpot = true;
          return; }
        if (dist > 1) { if (now() - lastStep > 1200) { lastStep = now(); walkTo(d.x, d.y); } } else if (now() - lastStep > 1500) { lastStep = now(); log('atak:', attack(d)); }
      }
    } catch (err) { console.warn('[Elita2]', err); } finally { busy = false; }
  }

  // =============== UI ===============
  const el = (t, txt, fn, st) => { const n = document.createElement(t); if (txt != null) n.textContent = txt; if (fn) n.onclick = fn; if (st) n.style.cssText = st; return n; };
  const fmt = s => s == null ? '–' : (s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60) + ' s' : s + ' s');
  function render() {
    if (!root) return; root.textContent = ''; root.style.font = '12px sans-serif'; root.style.color = '#e8e8ee'; root.style.padding = '6px';
    const top = el('div', null, null, 'display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap');
    top.append(el('button', S.auto ? '■ Stop (I)' : '▶ Start (I)', () => { S.auto = !S.auto; if (S.auto) claim(); save(); render(); }), el('button', 'Odśwież postacie', () => { readAccountChars(); readMe(); save(); render(); }));
    const mult = el('input'); mult.type = 'number'; mult.step = '0.1'; mult.value = S.mult; mult.style.width = '48px'; mult.onchange = () => { S.mult = +mult.value || 1; save(); render(); };
    top.append(el('span', 'mnożnik odradzania (Nyras = 3)'), mult); root.appendChild(top);
    root.appendChild(el('div', 'Postacie na Nyras (' + chars().length + '): ' + (chars().map(c => c.nick + ' ' + c.lvl).join(', ') || 'brak'), null, 'margin-bottom:6px;color:#aab'));
    const ib = el('button', 'Zapraszanie do grupy: ' + (S.invOn ? 'WŁ.' : 'wył.'), () => { S.invOn = !S.invOn; save(); render(); }, 'margin-bottom:6px;cursor:pointer;display:block' + (S.invOn ? ';background:#2e7d32;color:#fff;font-weight:bold' : ''));
    ib.title = 'Gdy włączone, automatycznie zaprasza do grupy graczy z mapy (każdego najwyżej raz na 3 min)'; root.appendChild(ib);
    const tt = el('div', null, null, 'margin-bottom:6px;padding:4px;border:1px solid #333');
    const ton = el('input'); ton.type = 'checkbox'; ton.checked = !!S.titanOn; ton.onchange = () => { S.titanOn = ton.checked; S.parkTry = 0; save(); render(); };
    tt.append(el('label', null, null, 'font-weight:bold').appendChild(ton).parentNode, el('span', ' Obstawiaj tytana w przerwach między elitami (postać stoi na respawnie tytana; gdy elita wchodzi w okno – przelogowanie, zbicie i powrót)', null, 'color:#cdb'));
    chars().sort((a, b) => b.lvl - a.lvl).forEach(ch => { S.titan = S.titan || {}; const sel = el('select'); sel.style.cssText = 'font-size:11px;max-width:230px';
      const o0 = el('option', '— nie obstawia —'); o0.value = ''; sel.appendChild(o0); TITANS.forEach(t => { const o = el('option', t[1] + ' (' + t[2] + ') – ' + t[6]); o.value = t[0]; if (String(S.titan[ch.id]) === String(t[0])) o.selected = true; sel.appendChild(o); });
      sel.onchange = () => { if (sel.value) S.titan[ch.id] = +sel.value; else delete S.titan[ch.id]; save(); }; const rw = el('div', null, null, 'display:flex;gap:6px;align-items:center;margin-top:2px'); rw.append(el('span', ch.nick + ' ' + ch.lvl, null, 'min-width:130px'), sel); tt.appendChild(rw); });
    root.appendChild(tt);
    if (S.titanOn && S.park && now() - S.park.at < 5000) root.appendChild(el('div', 'Obstawianie: ' + ((S.chars[S.park.char] || {}).nick || S.park.char) + ' → ' + S.park.titan + (S.park.txt ? ' • ' + S.park.txt : ''), null, 'color:#cdb;margin-bottom:6px'));
    const pl = plan();
    if (S.job) root.appendChild(el('div', 'Zadanie: ' + (Logic.mon(S.job.mon) || [])[1] + ' • etap: ' + S.job.stage + ' • ' + ((S.chars[S.job.char] || {}).nick || S.job.char), null, 'color:#7fd;margin-bottom:6px'));
    const filter = el('input'); filter.placeholder = 'szukaj potwora…'; filter.style.cssText = 'width:100%;margin-bottom:4px'; root.appendChild(filter);
    const tbl = el('div'); root.appendChild(tbl);
    const draw = () => { tbl.textContent = ''; const q = filter.value.toLowerCase();
      MON.filter(m => !q || m[1].toLowerCase().includes(q) || m[6].toLowerCase().includes(q)).forEach(m => {
        const c = S.sel[m[0]] || (S.sel[m[0]] = { on: false, char: '' }), st = statusOf(m), pk = Logic.pick(chars(), m, DIFF0, c.char);
        const el_ = Logic.eligible(chars(), m, DIFF0), chSel = el('select'); chSel.style.cssText = 'width:130px;font-size:11px'; chSel.title = 'Postać do tego potwora (auto = najniższa pasująca)';
        const o0 = el('option', el_.length ? 'auto: ' + (pk ? pk.nick : '') : 'brak postaci'); o0.value = ''; chSel.appendChild(o0);
        el_.forEach(ch => { const o = el('option', ch.nick + ' (' + ch.lvl + ')'); o.value = ch.id; if (String(c.char) === String(ch.id)) o.selected = true; chSel.appendChild(o); });
        chSel.disabled = !el_.length; chSel.onchange = () => { c.char = chSel.value; if (S.job && String(S.job.mon) === String(m[0]) && c.char && String(S.job.char) !== String(c.char)) { S.job = null; log('zmieniono postać dla ' + m[1] + ' – zadanie anulowane'); } save(); draw(); };
        const row = el('div', null, null, 'display:flex;gap:6px;align-items:center;padding:1px 0;border-bottom:1px solid #333');
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = c.on; cb.onchange = () => { c.on = cb.checked; if (!c.on && S.job && String(S.job.mon) === String(m[0])) { S.job = null; log('odznaczono ' + m[1] + ' – zadanie anulowane'); } save(); };
        const stt = { up: ['stoi', '#6c6'], soon: ['wkrótce ' + fmt(st.left), '#ec6'], down: ['za ' + fmt(st.left), '#999'], unknown: ['?', '#888'] }[st.s];
        const nh = el('input'); nh.type = 'checkbox'; nh.checked = !!c.noHit; nh.title = 'Nie bij: dojdź i stój na potworze, ale nie atakuj (np. bije klanowicz w grupie)'; nh.onchange = () => { c.noHit = nh.checked; save(); };
        row.append(cb, el('span', (E1IDS.has(m[0]) ? '[E] ' : '[E2] ') + m[1] + ' (' + m[2] + ')', null, 'flex:1'), el('label', null, null, 'font-size:11px;color:#c9a;white-space:nowrap').appendChild(nh).parentNode, el('span', 'nie bij', null, 'font-size:11px;color:#c9a'), el('span', m[6], null, 'flex:1.3;color:#99a;font-size:11px'), chSel, el('span', stt[0], null, 'width:90px;color:' + stt[1]), el('button', 'zabity teraz', () => { S.kills[m[0]] = now(); save(); draw(); }));
        tbl.appendChild(row); }); };
    filter.oninput = draw; draw();
  }

  const Elita2 = (typeof window !== 'undefined' ? window : {}).Elita2 = { inv: INV, avatarDebug: id => JSON.stringify({ szukana: worldChars().find(x => String(x.id) === String(id)), awatary: avatars().map(a => ({ i: a.i, tip: a.tip, disabled: a.disabled, bg: a.bg.slice(-40), dymek: (() => { try { const t = E().tips.getTip(a.tip); return (typeof t === 'string' ? t : JSON.stringify(t) || '').replace(/<[^>]*>/g, ' ').slice(0, 80); } catch (err) { return '?'; } })() })), wybrany: (avatarOf(id) || {}).i }), TITANS, parkStep, walkLog: () => WL.map(x => JSON.stringify(x)).join("\n"), logic: Logic, S, LOCS, locsOf, curMon, plan, probe, relogTo, attack, readMe, readAccountChars, readTimerTiles, spy, why: () => JSON.stringify({ auto: S.auto, job: S.job, ja: me(), pomijane: Object.keys(S.skip || {}).filter(k => S.skip[k] > now()).map(k => (Logic.mon(k) || [])[1] + ' jeszcze ' + Math.round((S.skip[k] - now()) / 1000) + ' s'), podsumowanie: summary(), potwory: plan().map(r => ({ nazwa: r.m[1], status: r.st.s, pozostalo: r.st.left, postac: r.c ? r.c.nick : null, timer: (S.dom || {})[r.m[0]] ? ((S.dom[r.m[0]].sec - Math.round((now() - S.dom[r.m[0]].at) / 1000)) + ' s (odczyt ' + Math.round((now() - S.dom[r.m[0]].at) / 1000) + ' s temu)') : 'brak kafelka' })) }, null, 1), probe2, avatars, clickAvatar, step: loop, routes: () => { const h = window.HHX, out = {}; (Logic.MON || MON).forEach(m => { const ids = mapIdsFor(m); let best = 'mapa nieznana'; ids.forEach(id => { const r = h.routeInfo(id); if (/^ok|miejscu/.test(r) || /nieznana/.test(best)) best = r; }); out[m[1] + ' (' + m[6] + ')'] = best; }); const bad = Object.keys(out).filter(k => !/^ok|miejscu/.test(out[k])); return JSON.stringify({ z: (() => { try { return E().map.d.name + ' #' + E().map.d.id; } catch (err) { return '?'; } })(), bez_trasy: bad.map(k => k + ': ' + out[k]), ok: Object.keys(out).length - bad.length }, null, 1); },
    setRelog: fn => { S.relog = { fn: String(fn) }; save(); return 'zapisano' }, killNow: id => { S.kills[id] = now(); save(); } };
  function start(a) {
    api = a; const sv = api.storage.get('state', null); if (sv) Object.assign(S, sv); if ((S.v || 0) < 2) { S.v = 2; S.kills = {}; S.skip = {}; S.dom = {}; S.ign = {}; S.job = null; }   /* wyczyść błędne „zabicia” zapisane przez poprzednie wersje */ Object.keys(S.sel || {}).forEach(k => { if (S.sel[k] && S.sel[k].diff === 13) S.sel[k].diff = DIFF0; }); root = api.container;
    document.addEventListener('keydown', e => {                                                   // skrót I: Start / Stop
      if (e.key !== 'i' && e.key !== 'I' || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      const t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      S.auto = !S.auto; if (S.auto) claim(); if (!S.auto) S.job = null; save(); log('skrót I: ' + (S.auto ? 'START' : 'STOP')); try { render(); } catch (err) {}
    });
    const boot = setInterval(() => { if (E() && E().hero && E().hero.d && E().hero.d.lvl > 0) { clearInterval(boot); readMe(); readAccountChars(); save(); render(); hookWalk(); try { if (window.HHX && window.HHX.watchSpots) window.HHX.watchSpots(MON.flatMap(m => locsOf(m).map(l => [l[0], l[1], l[2]]))); } catch (err) {} setInterval(inviteTick, 1000); setInterval(loop, 800); setInterval(() => { try { readTimerTiles(); } catch (err) {} }, 2000);  setInterval(() => { try { readAccountChars(); if (readMe()) save(); } catch (err) {} }, 30000); } }, 800);
  }
  if (typeof window !== 'undefined' && window.MargoPanel) window.MargoPanel.register({ id: 'elite2', name: 'Elity (I + II)', version: '1.23', description: 'Polowanie na elity i elity II (+ obstawianie tytana w przerwach) – jeden start (I), wspólny plan i przelogowania między postaciami: wybór potworów, postać wg przewagi lvl, podróż, respawn.', init: start });
  else if (typeof module !== 'undefined') module.exports = Logic;
})();
