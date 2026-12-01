// Jedyne źródło changeloga w grze (okno Wiki i Changelog; działa lokalnie i offline).
// Wpisy piszemy krótko i po polsku, z myślą o graczach: najnowsza wersja na górze.
// Każda istotna zmiana zawartości, mechanik, balansu, interfejsu lub poprawka widoczna dla gracza dopisuje się tutaj.
// Grupy: "Nowości", "Zmiany", "Poprawki". Pola `version` i `note` to dowolny tekst.
const gameChangelog = [
  {
    version: "1.9.0",
    note: "Nowe ścieżki, kontrakty i polowania",
    groups: [
      {title: "Nowości", items: [
        "W Przygodzie można spotkać 11 nowych przeciwników z własnymi portretami i zdolnościami. Wśród nich są Wilk, Szkielet, Duch i Demon z Beczką.",
        "Od piątego poziomu po wygranej może się pojawić dodatkowe starcie z Ropuchą Puchą, Minotaurem lub Demonem z Beczką. Na pozostałych ścieżkach możesz wybrać przeciwnika z poprzedniej kategorii.",
        "Wybór przeciwnika: przed walką wybierasz jedną z maksymalnie trzech kart. Każda pokazuje portret, rzadkość, rodzaj, statystyki, zdolności i nagrodę. Wybór nie zaczyna walki; po kliknięciu „Walcz” pozostałe karty znikają.",
        "Rzadkości przeciwników: niepospolity (zielona ramka) ma jedną dodatkową statystykę i daje o 25% więcej złota i EXP, rzadki (niebieska ramka) ma dwie i daje o 50% więcej. Zwykli (biała ramka) są najczęstsi.",
        "Przeciwnicy mają rodzaj (np. bestia, humanoid, człowiek).",
        "Polowania: dziesięć zadań łowieckich (dwa poziomowe od 5. i 7. poziomu oraz osiem losowych kontraktów, m.in. Plaga dzików, Krwawe żniwa, Bagienne łowy, Wielkie polowanie i Głowa Minotaura). Każde ma jeden lub kilka celów, a niektóre wymagają przeciwnika z konkretnymi dodatkowymi statystykami, wylosowanymi i pokazanymi przed przyjęciem zadania.",
        "Tropienie: gdy masz aktywne polowanie, kolejne pule przeciwników mogą zawierać cel. Szansa osobnego rzutu zwykle zaczyna się od 35% i rośnie po nieudanych próbach aż do pewności. Możesz wybrać inną kartę, a odświeżenie gry zachowuje pulę.",
        "Pasujące karty przeciwników (także zwykłych) mają napis „CEL POLOWANIA” z ikoną zwoju i pulsującą ramką. Dziennik pokazuje postęp każdego celu, wymagane rangi i statystyki oraz szansę następnej próby tropienia. Polowanie można porzucić, a jedno zadanie bojowe (próba lub polowanie) jest aktywne naraz.",
        "Wiki przedmiotów: encyklopedia wszystkich rzadkich przedmiotów ze statystykami i efektami specjalnymi, z wyszukiwarką.",
        "Zadania i kontrakty: trzy zadania startowe od początku gry, zadanie poziomowe Podatek od krwi i losowe kontrakty. Po 3. zwycięstwie i dalej co 3 tablica ogłoszeń proponuje trzy kontrakty do wyboru (jeden aktywny naraz).",
        "Próby bojowe: jedenaście prób z utrudnieniami (np. Klątwa krwi, Wyczerpanie, Abstynencja, Żelazny głód, Gniew Croma). Aktywną próbę i liczbę pozostałych walk widać w dzienniku, nad kartami przeciwników i w walce. Po ukończeniu utrudnienia znikają, a nagroda czeka w dzienniku.",
        "Dostawy: oddaj złoto lub mikstury za EXP i punkty umiejętności. Nagrody łączą EXP, złoto, punkty obu kół, przedmioty (konkretne, losowe i do wyboru) oraz mikstury, a przy pełnym plecaku zostają w dzienniku.",
        "Changelog w grze: historia zmian dostępna także bez internetu."
      ]},
      {title: "Zmiany", items: [
        "Futrzany Płaszcz daje teraz +4 regeneracji, a Pancerz druida +5.",
        "Miecz daje teraz +3 obrażeń, Katana +5, a Łuk +4.",
        "Rzadki Kamień szybkości daje dodatkowy atak co 6 ataków. Bazowa cena Żelaznego topora wynosi 10 złota.",
        "Losowe kontrakty na złoto i mikstury można porzucić w dzienniku po potwierdzeniu. Zaopatrzenie medyka wymaga 3 mikstur, Polowy szpital 5, a Ofiara dla Croma 10.",
        "W Głowie Minotaura możesz wytropić rzadkiego Minotaura w każdej kategorii. Szansa rośnie od 30% do 100% po pięciu nieudanych próbach. Nadal wybierasz, z kim walczysz.",
        "Pierwszy atak Minotaura zadaje o 65% więcej obrażeń zamiast podwójnych. Pierwsze trafienie nadal ogłusza.",
        "Krwawa przemiana zamienia więcej regeneracji na leczenie przy trafieniu, a regeneracja jest po niej mniejsza."
      ]}
    ]
  },
  {
    version: "1.8.1",
    groups: [
      {title: "Zmiany", items: [
        "Rage odświeża czas wszystkich swoich kumulacji przy każdym obrażeniu i wygasa naraz.",
        "Panel statystyk postaci pokazuje wartości zgodne z walką, także z efektami zależnymi od statystyk i złota."
      ]},
      {title: "Poprawki", items: [
        "Autozapis dokładniej wykrywa błędy pamięci przeglądarki i nie nadpisuje ostatniego poprawnego zapisu."
      ]}
    ]
  },
  {
    version: "1.8.0",
    groups: [
      {title: "Nowości", items: [
        "Autozapis i przycisk „Kontynuuj grę” na ekranie startowym.",
        "Menu w grze: powrót do ekranu startowego i nowa gra z potwierdzeniem.",
        "Buildy startowe: zapisuj i wczytuj rozdział punktów ogólnego koła umiejętności.",
        "Animacje Berserka: Okrzyk bojowy, ogłuszenie przeciwnika i czerwona aura Rage.",
        "Ogólne koło umiejętności: nowe statystyki, zniżki w sklepie i dodatkowe przelosowania."
      ]},
      {title: "Zmiany", items: [
        "Okrzyk bojowy ogłusza przeciwnika na 2 ataki zamiast 3.",
        "Okno kół umiejętności ma zakładki, legendę i powiększanie koła."
      ]},
      {title: "Poprawki", items: [
        "Odświeżenie strony w trakcie walki wznawia tę samą walkę bez podwójnych nagród."
      ]}
    ]
  },
  {
    version: "1.7.1",
    groups: [
      {title: "Zmiany", items: [
        "Prostsze opisy przedmiotów, efektów i umiejętności.",
        "W rankingach widać klasę i podklasę postaci.",
        "W sklepie oznaczenia UŻYWANY i W PLECAKU; mikstura losowana osobno od ofert wyposażenia."
      ]}
    ]
  },
  {
    version: "1.7.0",
    groups: [
      {title: "Nowości", items: [
        "Plecak, sprzedaż przedmiotów i łączenie dwóch niepospolitych w rzadki.",
        "Podklasa Berserk i koło umiejętności.",
        "Wyposażenie z nowymi statystykami: leczenie przy trafieniu, odbicie obrażeń i przebicie pancerza."
      ]}
    ]
  },
  {
    version: "1.6.0",
    groups: [
      {title: "Nowości", items: ["Globalny ranking TOP 100."]}
    ]
  }
];
