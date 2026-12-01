const {changeName}=require("./report.cjs");
const number=new Intl.NumberFormat("pl-PL",{maximumFractionDigits:2});
const n=value=>value==null?"—":number.format(value);
const pct=value=>value==null?"—":n(value*100)+"%";
const date=value=>new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium",timeStyle:"medium",timeZone:"Europe/Warsaw"}).format(new Date(value));
const outcomes={death:"Śmierć",roundLimit:"Limit rund",stopped:"Przerwane",turnLimit:"Limit tur",eventLimit:"Limit zdarzeń",
  actionLimit:"Limit decyzji",transaction:"Błąd transakcji",inventory:"Niespójny ekwipunek",invalidStat:"Nieprawidłowa statystyka",engineError:"Błąd silnika"};
const economy={earned:"Zdobyte złoto",spent:"Wydane złoto",unused:"Złoto na końcu",battleGold:"Nagrody w złocie",salesGold:"Złoto ze sprzedaży",
  questGold:"Złoto z zadań",stolenGold:"Skradzione złoto",startGold:"Złoto na początku",stealAttempts:"Próby kradzieży",
  stealSuccesses:"Udane kradzieże",stealEmpty:"Puste kradzieże (brak złota)",stolenBattles:"Walki z kradzieżą",purchaseGold:"Wydatki na zakupy",rerollGold:"Wydatki na losowania",buy:"Zakupy",sell:"Sprzedaże",equip:"Założenia z plecaka",
  unequip:"Zdjęcia",promote:"Ulepszenia do niepospolitego",merge:"Połączenia do rzadkiego",reroll:"Przelosowania",use:"Użyte mikstury",
  accept:"Przyjęte zadania",claim:"Rozliczone zadania",deliver:"Dostawy zadań",abandon:"Porzucone zadania",skill:"Kupione rangi",interestGold:"Złoto z odsetek"};
const kindLabels={level:"Poziom",quests:"Inne zadania",trial:"Próba bojowa",gold:"Dostawa złota",items:"Dostawa mikstur",hunt:"Polowanie"};
const availabilityLabels={starter:"Startowy",standing:"Stały",level:"Poziomowy",random:"Losowy"};
const skills={lifesteal:"Wampiryzm",dodge:"Unik",extra:"Dodatkowy atak",pierce:"Przebicie",charge:"Szarża",thick:"Gruba skóra",stealGold:"Kradzież złota"};
const reasons={danger:"Ryzyko przeżycia",unprofitable:"Za mała wartość ulepszenia",timeout:"Zbyt długie oczekiwanie",
  switched:"Wybrano lepszy cel",space:"Brak miejsca",gold:"Brak budżetu",noOffer:"Brak oferty",
  priority:"Inny zakup lub akcja miały pierwszeństwo",...outcomes};
const section={pair:"Pary przedmiotów",trio:"Trójki przedmiotów",itemSkill:"Przedmioty i umiejętności",effectPair:"Pary efektów",
  wheelPair:"Pary węzłów obu kół",subclassSkill:"Węzły i podklasy",
  build:"Zestawy wyposażenia",rare:"Rzadko obserwowane zestawy",strong:"Zestawy o wysokiej rundzie",lowItems:"Przedmioty związane z niższą rundą",
  lowSkills:"Umiejętności związane z niższą rundą"};
const status={completed:"Zakończono",stopped:"Zatrzymano",error:"Błąd"};
const cell=value=>String(value??"—").replaceAll("|","\\|").replace(/[\r\n]/g," ");
function table(headers,rows) {
  return [headers,headers.map(()=>"---"),...rows].map(row=>"| "+row.map(cell).join(" | ")+" |").join("\n");
}

function statsLine(label,stats) {
  return `- ${label} (n=${n(stats.n)}), średnia ${n(stats.mean)}, mediana ${n(stats.median)}, P10 ${n(stats.p10)}, P90 ${n(stats.p90)}, P95 ${n(stats.p95)}.`;
}
function metaLines(report) {
  const {meta:{config,build,version,codeHash,commit,catalogHash,date:time}}=report;
  return [
    `- ${status[report.status]}. Żelazny Szał ${version}, ${date(time)}.`,
    `- Postać ${build.className}${build.subclassName?" / "+build.subclassName:""}, seed bazowy ${config.seed}, limit ${n(config.maxRounds)} rund, ${n(config.workers)} workerów.`,
    `- Kod ${codeHash}${commit?" (Git "+commit+")":""}. Katalogi ${catalogHash}.`
  ].join("\n");
}

function abilitiesForDisplay(rows) {
  // Older reports stored each built-in effect twice, once for the skill and once for its activation.
  const intrinsic=new Map(rows.filter(row=>row.kind==="ability"&&Object.hasOwn(skills,row.name))
    .map(row=>[row.enemy+"/"+skills[row.name],{...row,name:skills[row.name]}]));
  if(!intrinsic.size)return rows;
  return rows.flatMap(row=>{
    if(row.kind==="effect"&&intrinsic.has(row.enemy+"/"+row.name))return [];
    if(row.kind!=="ability"||!Object.hasOwn(skills,row.name))return [row];
    const name=skills[row.name];
    const activation=rows.find(other=>other.kind==="effect"&&other.enemy===row.enemy&&other.name===name);
    return [{...row,name,activations:activation?.observations??0}];
  });
}

function rareContext(result,brief) {
  if(!result.rare)return [];
  const rare=result.rare, limit=brief?3:10;
  const parts=[
    "### Rzadkie przedmioty i cele ulepszeń",
    `- Stworzono ${n(rare.created)} rzadkich przedmiotów. Średnia ${n(rare.average)} na ukończoną rozgrywkę. Przynajmniej jeden w ${n(rare.withRare)} rozgrywkach (${pct(rare.withRareRate)}).`,
    statsLine("Runda stworzenia pierwszego rzadkiego przedmiotu",rare.firstRound),
    "- Rozkład liczby rzadkich przedmiotów w zakończonych rozgrywkach "+(rare.distribution.histogram.map(([items,runs])=>`${items} → ${n(runs)}`).join(" · ")||"brak")+"."
  ];
  if(rare.items.length)parts.push(table(["Przedmiot","Stworzone","Śr. runda połączenia"],
    rare.items.slice(0,limit).map(row=>[row.name,n(row.created),n(row.meanRound)])));
  if(rare.plans.length)parts.push(table(["Cel ulepszenia","Rozpoczęte","Zrealizowane","Niezrealizowane"],
    rare.plans.slice(0,limit).map(row=>[row.name,n(row.started),n(row.completed??0),n(row.unmet??0)])));
  if(Object.keys(rare.unmet).length)parts.push("- Powody zakończenia celu "+Object.entries(rare.unmet).map(([key,value])=>`${reasons[key]??key} ${n(value)}`).join(" · ")+".");
  if(Object.keys(rare.blockers).length)parts.push("- Ostatnia zaobserwowana przeszkoda "+Object.entries(rare.blockers).map(([key,value])=>`${reasons[key]??key} ${n(value)}`).join(" · ")+".");
  if(rare.synergies.length)parts.push("### Kandydaci na synergie rzadkich efektów\n\n"+
    table(["Efekty","Rozgrywki","Śr. runda","Starcia z parą","Wygrane z parą","Obie aktywacje","Wygrane z obiema aktywacjami"],
      rare.synergies.slice(0,limit).map(row=>[row.labels,n(row.runs),n(row.meanRound),n(row.encounters),pct(row.winRate),n(row.bothActivated??0),pct(row.winRateWithBoth)]))+
    "\n\nDobór wyposażenia i chwila aktywacji wpływają na próbę. Efekt mógł aktywować się już po zwycięstwie.");
  return parts;
}

function goldLine(g) {
  const s=g.steal, per=value=>value==null?"—":n(value);
  return `- Rozliczenie złota: początek ${n(g.startGold.total)} (średnio ${per(g.startGold.mean)} na rozgrywkę), koniec ${n(g.endGold.total)} (średnio ${per(g.endGold.mean)}). `+
    `Nagrody ${n(g.rewards.total)} (średnio ${per(g.rewards.meanPerEncounter)} na spotkanie), straty: kradzieże ${n(g.losses.stolen)}, wydatki ${n(g.losses.spent)}. `+
    `Kradzieże: próby ${n(s.attempts)}, udane ${n(s.successes)} (${s.successRate==null?"—":n(100*s.successRate)+"%"}), puste ${n(s.empty)}, `+
    `średnio skradzione ${per(s.meanStolenPerEncounter)} na spotkanie i ${per(s.meanStolenPerRun)} na rozgrywkę.`;
}

const poolName=pool=>({general:"Ogólna",subclass:"Podklasy"})[pool]??pool;
const pointName=kind=>({start:"Start",level:"Awans",quest:"Zadanie",enemy:"Przeciwnik",spent:"Wydane",remaining:"Pozostałe"})[kind]??kind;
function openingsTable(rows,limit) {
  return table(["Konfiguracja","Próba","Śr. runda","Limit rund","Śr. punktacja","Niewydane ogólne / podklasy"],
    rows.slice(0,limit).map(row=>[row.label,n(row.runs),n(row.meanRound),pct(row.cappedRate),n(row.meanScore),
      n(row.meanUnspentGeneral)+" / "+n(row.meanUnspentSubclass)]));
}

function questSection(result,brief) {
  const totals=result.questTotals, rows=result.quests??[];
  if(!totals||!rows.length)return null;
  const p=totals.perRun;
  const lines=[
    `- Pule kontraktów ${n(totals.pools)}, przyjęte ${n(totals.accepted)}, ukończone ${n(totals.completed)}, nagrody odebrane ${n(totals.claimed)}, porzucone ${n(totals.abandoned)}.`,
    `- Wpływ na postać (łącznie / na rozgrywkę): poziomy ${n(totals.levels)} / ${n(p.levels)}, EXP ${n(totals.exp)} / ${n(p.exp)}, punkty koła ogólnego ${n(totals.generalPoints)} / ${n(p.generalPoints)}, `+
      `punkty koła podklasy ${n(totals.subclassPoints)} / ${n(p.subclassPoints)}.`,
    `- Ekonomia zadań: złoto z nagród ${n(totals.gold)}, oddane w dostawach ${n(totals.spentGold)} (saldo ${n(totals.netGold)}, na rozgrywkę ${n(p.netGold)}), mikstury z nagród ${n(totals.potions)}, oddane ${n(totals.spentPotions)}, przedmioty ${n(totals.items)}.`
  ];
  const head=["Zadanie","Rodzaj","Sposób","Pojawiło się","Przyjęte","% wyboru","Ukończone","% ukończenia","Odebrane","Porzucone","Przepadło","W toku na końcu","Pominięte","EXP","Złoto netto","Pkt ogólne","Pkt podklasy","Poziomy","Walki w próbie","Śmierci w próbie"];
  const body=rows.map(row=>[row.name,kindLabels[row.kind]??row.kind,availabilityLabels[row.availability]??row.availability,n(row.offered),n(row.accepted),pct(row.acceptRate),
    n(row.completed),pct(row.completeRate),n(row.claimed),n(row.abandoned),n(row.expired),n(row.unfinished),n(row.ignored),n(row.exp),n(row.gold-row.spentGold),
    n(row.generalPoints),n(row.subclassPoints),n(row.levels),row.kind==="trial"?n(row.trialFights):"—",row.kind==="trial"?pct(row.trialDeathRate):"—"]);
  return "### Zadania\n\n"+lines.join("\n")+"\n\n"+table(head,brief?body.slice(0,8):body)+
    "\n\n„Przepadło” to oferty zastąpione nową pulą albo odrzucone po wyborze innego kontraktu. „W toku na końcu” to zadania przyjęte, ale niewykonane. „Pominięte” to oferty dostępne do końca rozgrywki bez przyjęcia.";
}

// Polowania i tropienie: próby, spotkania naturalne i wymuszone, wybory i pominięcia celu, postęp wg rzadkości, czas blokowania i ryzyko.
function huntSection(result,brief) {
  const h=result.hunts;
  if(!h||!(h.rolls||h.natural||h.wins||h.taken||h.skipped||(result.quests??[]).some(row=>row.kind==="hunt"&&row.accepted)))return null;
  const p=h.perRun;
  const lines=[
    `- Rzuty tropienia ${n(h.rolls)} (udane ${n(h.successes)}, ${pct(h.rolls?h.successes/h.rolls:null)}), wymuszone cele ${n(h.forced)} (cele IV w pulach IV ${n(h.forcedIV)}, podmiany między kategoriami ${n(h.crossCategory)}), naturalne trafienia w cel ${n(h.natural)}.`,
    `- Wybory: oznaczona karta wybrana ${n(h.taken)}, pominięta ${n(h.skipped)} (${pct(h.taken+h.skipped?h.taken/(h.taken+h.skipped):null)} wyborów).`,
    `- Postęp według rzadkości pokonanych przeciwników: zwykli ${n(h.winsByRank.common)}, niepospolici ${n(h.winsByRank.uncommon)}, rzadcy ${n(h.winsByRank.rare)} (razem ${n(h.wins)}).`,
    `- Walki w czasie polowania ${n(h.fights)}, porażki ${n(h.deaths)} (${pct(h.deathRate)}). Starcia rozegrane na etapie IV łącznie ${n(h.ivEncounters)} (${n(p.ivEncounters)} na rozgrywkę).`,
    `- Blokowanie slotu zadań: ${n(h.blockRounds)} rund łącznie (kontrakty losowe ${n(h.contractBlockRounds)}), niezakończone na końcu ${n(h.blockedOpen)}. Na rozgrywkę: tropienia ${n(p.rolls)}, wymuszone ${n(p.forced)}, rundy blokady ${n(p.blockRounds)}.`
  ];
  const rows=(result.quests??[]).filter(row=>row.kind==="hunt");
  const head=["Polowanie","Przyjęte","Ukończone","% ukończenia","Porzucone","Rzuty tropienia","Udane","Wymuszone","Naturalne","Wybrany cel","Pominięty cel","Walki","Śmierci","% śmierci","Śr. wygranych do ukończenia","Śr. rund blokady","W toku na końcu"];
  const body=rows.map(row=>[row.name,n(row.accepted),n(row.completed),pct(row.completeRate),n(row.abandoned),n(row.huntRolls),n(row.huntRollSuccess),n(row.huntForced),n(row.huntNatural),
    n(row.huntTaken),n(row.huntSkipped),n(row.huntFights),n(row.huntDeaths),pct(row.huntDeathRate),n(row.meanWinsToComplete),n(row.meanBlockRounds),n(row.unfinished)]);
  const risky=(result.variants??[]).filter(row=>row.rank!=="common"&&(row.wins+row.losses)>=5).sort((a,b)=>b.lossRate-a.lossRate||b.encounters-a.encounters).slice(0,brief?3:8);
  const marked=(result.huntTargets??[]).slice(0,brief?3:10);
  return "### Polowania i tropienie\n\n"+lines.join("\n")+(rows.length?"\n\n"+table(head,brief?body.slice(0,6):body):"")+
    (marked.length?"\n\nWalki z oznaczonym celem (wariant · starcia · porażki):\n\n"+table(["Wariant","Ranga","Starcia","Wygrane","Porażki","% porażek"],
      marked.map(row=>[row.name,row.rankName??row.rank,n(row.encounters),n(row.wins),n(row.losses),pct(row.lossRate)])):"")+
    (risky.length?"\n\nNajgroźniejsze warianty niezwykłych rang (wszystkie starcia, co najmniej 5 rozstrzygnięć):\n\n"+table(["Wariant","Ranga","Starcia","Porażki","% porażek"],
      risky.map(row=>[row.name,row.rankName??row.rank,n(row.encounters),n(row.losses),pct(row.lossRate)])):"")+
    "\n\nSzansa tropienia to osobny rzut z zapisanego strumienia zadań, a nie naturalna szansa wystąpienia przeciwnika. „Rundy blokady” liczą czas od przyjęcia do ukończenia, porzucenia lub końca rozgrywki.";
}

function context(result,brief=false) {
  const parts=[];
  const top=(rows,transform,size=brief?3:10)=>rows.slice(0,size).map(transform);
  parts.push("### Wyniki i ekonomia\n\n"+[
    `- Zakończone ${n(result.completed)}, maksimum ${n(result.maxRound)}, potyczki ${n(result.battles)}.`,
    "- "+Object.entries(result.outcomes).map(([key,value])=>(outcomes[key]??key)+" "+n(value)).join(" · ")+` · Nieuruchomione ${n(result.unstarted)}.`,
    statsLine("Runda śmierci",result.death),statsLine("Osiągnięta runda",result.reached),
    statsLine("Poziom",result.levels),statsLine("Punktacja",result.scores),
    "- Progi rund "+result.survival.map(row=>`${row.round} → ${row.total?pct(row.n/row.total):"—"} (${row.n}/${row.total})`).join(" · ")+".",
    "- "+Object.entries(result.economy).filter(([key])=>!brief||["earned","spent","unused","stolenGold","interestGold","buy","sell","use","reroll","merge","claim"].includes(key))
      .map(([key,value])=>economy[key]+" "+n(value)).join(" · ")+".",
    ...(result.goldLedger?[goldLine(result.goldLedger)]:[]),
    ...(result.blocks?[`- Blok gracza: ${n(result.blocks.playerBlocks)} z ${n(result.blocks.playerAttempts)} prób, zatrzymane obrażenia ${n(result.blocks.playerPrevented)}. `+
      `Blok przeciwników: ${n(result.blocks.enemyBlocks)} z ${n(result.blocks.enemyAttempts)} prób, zatrzymane obrażenia ${n(result.blocks.enemyPrevented)}.`]:[])
  ].join("\n"));
  const quests=questSection(result,brief);
  if(quests)parts.push(quests);
  const hunts=huntSection(result,brief);
  if(hunts)parts.push(hunts);
  const effectRows=Object.entries(result.playerEffects??{}).sort((a,b)=>b[1]-a[1]);
  const effectName=row=>row.action==="amplifyStat"?row.name+" (wzmocnienie kumulacji)":
    row.action==="damagePerStack"?row.name+" (obrażenia od kumulacji)":row.name;
  if(result.effectiveHealing)parts.push(`- Efektywne leczenie w walce (HP): gracz ${n(result.effectiveHealing.player)}, przeciwnicy ${n(result.effectiveHealing.enemy)}.`);
  if(result.effectActivations?.length)parts.push("### Aktywacje efektów gracza\n\n"+table(
    ["Efekt","Źródło","Aktywacje","Walki z aktywacją","Zdarzenia kwalifikujące","Wykorzystane premie","Ataki z kumulacjami","Suma kumulacji na atakach","Efektywne leczenie (HP)","Zmierzony wkład"],
    top(result.effectActivations,row=>[effectName(row),row.source,n(row.activations),n(row.fightsWithActivation),n(row.eligibleEvents),n(row.consumed),
      n(row.attacksWithStacks),n(row.stacksOnAttacks),n(row.changes?.effectiveHealing),
      Object.entries(row.changes??{}).filter(([key])=>key!=="effectiveHealing")
        .map(([key,value])=>`${changeName(key)} ${n(value)}`).join(", ") || (row.gold?n(row.gold)+" złota":"—")],brief?5:25)));
  else if(!brief&&effectRows.length)parts.push("### Aktywacje efektów gracza\n\n"+table(["Efekt","Aktywacje"],effectRows.slice(0,25).map(([name,value])=>[name,n(value)])));
  if(result.openings?.length)parts.push("### Konfiguracje startowe przed pierwszą walką\n\n"+openingsTable(result.openings,brief?4:12));
  if(result.skillRanks?.length)parts.push("### Zakupy i użycie rang\n\n"+table(["Pula","Węzeł","Ranga","Koszt rangi","Zakupy","Odsetek prób","Starcia na tej randze"],
    top(result.skillRanks,row=>[poolName(row.pool),row.name,row.rank,row.cost,n(row.purchases),pct(row.purchaseRate),n(row.encounters)],brief?8:20)));
  if(result.pointSources?.length)parts.push("### Punkty umiejętności\n\n"+table(["Pula","Źródło lub rozchód","Identyfikator","Punkty"],
    result.pointSources.map(row=>[poolName(row.pool),pointName(row.kind),row.id,n(row.points)])));
  if(result.enemies.length)parts.push("### Przeciwnicy\n\n"+table(["Przeciwnik","Kategoria","Starcia","Wygrane","Porażki","Odsetek porażek"],
    top(result.enemies.slice().sort((a,b)=>b.lossRate-a.lossRate||b.encounters-a.encounters),row=>
      [row.name,row.categoryLabel,n(row.encounters),n(row.wins??0),n(row.losses??0),pct(row.lossRate)])));
  if(result.enemyRanks?.length)parts.push("### Rzadkości przeciwników (ranga wariantu)\n\n"+table(["Ranga","Pokazane w puli","Wybrane","Starcia","Wygrane","Porażki","Odsetek porażek","Śr. złoto","Śr. EXP"],
    result.enemyRanks.map(row=>[row.name??row.rank,n(row.offered),n(row.chosen),n(row.encounters),n(row.wins),n(row.losses),pct(row.lossRate),n(row.meanGold),n(row.meanExp)])));
  if(result.enemyKinds?.length)parts.push("### Rodzaje przeciwników\n\n"+table(["Rodzaj","Starcia","Wygrane","Porażki","Odsetek porażek","Śr. złoto","Śr. EXP"],
    result.enemyKinds.map(row=>[row.name??row.kind,n(row.encounters),n(row.wins),n(row.losses),pct(row.lossRate),n(row.meanGold),n(row.meanExp)])));
  if(result.enemyBonuses?.length)parts.push("### Dodatkowe statystyki z rzadkości\n\n"+table(["Statystyka","Starcia","Wygrane","Porażki","Odsetek porażek"],
    result.enemyBonuses.map(row=>[row.stat,n(row.encounters),n(row.wins),n(row.losses),pct(row.lossRate)])));
  if(result.pathOffers?.length)parts.push("### Pula ścieżek\n\n"+table(["Liczba opcji w puli","Rundy"],result.pathOffers.map(row=>[row.size,n(row.rounds)])));
  if(result.rounds.length&&!brief)parts.push("### Rundy i kategorie o największej liczbie porażek\n\n"+
    table(["Runda","Kategoria","Starcia","Porażki","Odsetek"],top(result.rounds.slice().sort((a,b)=>(b.losses??0)-(a.losses??0)),row=>
      [row.roundLabel,row.categoryLabel,n(row.encounters),n(row.losses??0),pct((row.losses??0)/row.encounters)])));
  if(result.abilities.length)parts.push("### Zdolności i efekty przeciwników\n\n"+
    table(["Przeciwnik","Zdolność lub efekt","Starcia","Starcia z aktywacją","Porażki"],top(abilitiesForDisplay(result.abilities).slice().sort((a,b)=>(b.losses??0)-(a.losses??0)),row=>
      [row.enemy,row.name,n(row.observations),n(row.activations??0),n(row.losses??0)])));
  if(!brief&&result.items.length)parts.push("### Przedmioty najczęściej kupowane\n\n"+
    table(["Przedmiot","Rzadkość","Oferty","Zakupy","Sprzedaże","Założenia","Ulepszenia","Próba użycia","Śr. runda"],
      top(result.items.slice().sort((a,b)=>(b.bought??0)-(a.bought??0)),row=>
        [row.name,row.rarity,n(row.offered??0),n(row.bought??0),n(row.sold??0),n(row.equipped??0),n(row.upgraded??0),n(row.runs??0),n(row.meanRound)])));
  if(!brief&&Object.keys(result.rarity).length)parts.push("### Rzadkość i moment zdobycia\n\n"+
    table(["Rzadkość","Obserwacje przedmiot × rozgrywka","Śr. osiągnięta runda"],Object.entries(result.rarity).map(([key,row])=>[key,n(row.itemRunObservations),n(row.meanRound)]))+"\n\n"+
    table(["Przedmiot","Rzadkość","Runda zdobycia","Próba","Śr. rundy użycia","Śr. wynik"],top(result.acquisition.slice().sort((a,b)=>b.runs-a.runs),row=>
      [row.name,row.rarity,row.bucket,n(row.runs),n(row.meanExposure),n(row.meanRound)])));
  if(result.paths.length&&!brief)parts.push("### Najczęstsze ścieżki rozwoju\n\n"+
    table(["Kolejność odblokowania","Próba","Śr. runda"],top(result.paths,row=>[row.path,n(row.runs),n(row.meanRound)])));
  parts.push(...rareContext(result,brief));
  parts.push("### Kandydaci do kontrolowanych testów\n\n"+
    `Minimalna próba ${result.synergies.minGroup} rozgrywek. Obserwacje są korelacjami i zależą od strategii, momentu zdobycia oraz liczby przeżytych rund.\n\n`+
    table(["Grupa","Obserwacja","Próba","Śr. pierwsza runda","Śr. rundy użycia","Śr. osiągnięta runda"],
      Object.entries(section).flatMap(([key,label])=>top(result.synergies[key]??[],row=>
        [label,row.labels??row.name,n(row.runs),n(row.meanFirstRound),n(row.meanExposure),n(row.meanRound)],brief?1:4))));
  const anomalies=Object.entries(result.anomalies).map(([key,row])=>`- ${outcomes[key]??key} ${n(row.count)}. Seedy ${row.samples.map(sample=>sample.seed+(sample.message?" ("+sample.message+")":"")).join(", ")}.`);
  parts.push("### Anomalie\n\n"+(anomalies.join("\n")||"Brak zaobserwowanych anomalii."));
  return parts.join("\n\n");
}

function markdown(report,brief=false) {
  const parts=[report.kind==="evolution"?"# Simulation Studio · odkrywanie buildów":"# Simulation Studio · pełne rozgrywki",metaLines(report)];
  if(report.kind==="campaign") {
    parts.push("## Porównanie strategii\n\n"+table(
      ["Strategia","Próba","Śr. runda","Mediana","P10","Maksimum","Limit rund","Runda 10","Runda 20","Śr. poziom","Śr. punktacja"],
      report.groups.map(({params,results:r})=>[params.name,n(r.completed),n(r.reached.mean),n(r.reached.median),n(r.reached.p10),r.maxRound,
        n(r.outcomes.roundLimit??0),...([10,20].map(round=>r.completed?pct(r.survival.find(row=>row.round===round).n/r.completed):"—")),n(r.levels.mean),n(r.scores.mean)])));
    if(report.groups.some(group=>group.results.rare))parts.push("### Rzadkie przedmioty według strategii\n\n"+
      table(["Strategia","Stworzone","Na rozgrywkę","Rozgrywki z rzadkim","Mediana pierwszej rundy","Przelosowania","Złoto na końcu"],
        report.groups.map(({params,results:r})=>[params.name,n(r.rare?.created),n(r.rare?.average),pct(r.rare?.withRareRate),
          n(r.rare?.firstRound.median),n(r.economy.reroll),n(r.economy.unused)])));
    if(report.groups.length>1&&report.groups.some(group=>group.results.openings?.length))parts.push("### Najczęstsze otwarcia według strategii\n\n"+
      table(["Strategia","Otwarcie","Próba","Śr. runda","Śr. punktacja"],report.groups.flatMap(({params,results})=>
        (results.openings??[]).slice(0,brief?1:3).map(row=>[params.name,row.label,n(row.runs),n(row.meanRound),n(row.meanScore)]))));
    parts.push(context(report.results,brief));
  }else{
    parts.push(`- Trening od seedu ${report.trainingSeed}, walidacja od ${report.holdoutSeed}. Próby w obu zbiorach są rozłączne.\n- Populacja ${report.protocol.population}, pokolenia ${report.protocol.generations}, próba treningowa ${report.protocol.runs} na strategię, próba walidacji ${report.protocol.holdout} na finalistę.`);
    parts.push("## Pokolenia\n\n"+table(["Pokolenie","Najlepsza strategia","Funkcja oceny","Śr. runda","P10","Różnorodność"],
      report.generations.map(({generation,diversity,ranking:[top]})=>[generation,top.id,n(top.training.score),n(top.training.reached.mean),n(top.training.reached.p10),n(diversity)])));
    parts.push("## Walidacja na niezależnych seedach\n\n"+table(["Strategia","Próba","Ocena treningowa","Ocena walidacyjna","Śr. runda","Mediana","P10","Odch. std.","Limit","Stworzone rzadkie"],
      report.validations.map(x=>[x.id,x.validation.completed,n(x.training.score),n(x.validation.score),n(x.validation.reached.mean),
        n(x.validation.reached.median),n(x.validation.reached.p10),n(x.validation.reached.sd),n(x.validation.capped),n(x.results.rare?.created)])));
    const training=report.generations.flatMap(group=>group.ranking);
    if(training.some(item=>item.training.rare))parts.push(`- W próbach treningowych stworzono ${n(training.reduce((total,item)=>total+(item.training.rare?.created??0),0))} rzadkich przedmiotów, łącznie dla wszystkich ocenianych strategii i pokoleń.`);
    const best=report.validations[0];
    if(report.validations.some(row=>row.results.openings?.length))parts.push("### Najczęstsze otwarcia w walidacji\n\n"+
      table(["Strategia","Otwarcie","Próba","Śr. runda"],report.validations.flatMap(row=>
        (row.results.openings??[]).slice(0,brief?1:3).map(start=>[row.id,start.label,n(start.runs),n(start.meanRound)]))));
    if(best) {
      parts.push("## Najlepsza zweryfikowana strategia\n\n"+best.id+
        "\n\n- Najwyższe wagi "+Object.entries(best.params.weights).sort(([,a],[,b])=>b-a).slice(0,6).map(([key,value])=>key+" "+n(value)).join(" · ")+
        ".\n- Rezerwa "+n(best.params.reserve)+", próg mikstury "+pct(best.params.potionUse)+", preferencja ulepszeń "+n(best.params.upgrade)+
        ". Pełne parametry są w eksporcie JSON i pliku strategii.");
      parts.push(context(best.results,brief));
    }
    if(!brief) {
      const suspect=report.generations.flatMap(row=>row.ranking.filter(item=>Object.keys(item.training.anomalies).length)
        .map(item=>({generation:row.generation,id:item.id,anomalies:item.training.anomalies})));
      if(suspect.length)parts.push("## Anomalie treningu\n\n"+suspect.map(row=>`- Pokolenie ${row.generation}, ${row.id}. ${Object.entries(row.anomalies).map(([key,value])=>
        (outcomes[key]??key)+" "+value.count+" (seedy "+value.samples.map(sample=>sample.seed).join(", ")+")").join(" · ")}`).join("\n"));
    }
  }
  if(report.failure)parts.push("Błąd puli "+report.failure);
  if(report.campaignParity)parts.push(`Test zgodności pełnej gry na tej wersji porównał ${report.campaignParity.comparisons} rozgrywek. ${report.campaignParity.mismatches.length?
    "Rozbieżności "+report.campaignParity.mismatches.map(row=>`seed ${row.seed} (${row.message})`).join(", "):"Brak rozbieżności."}`);
  const perf=report.performance;
  parts.push(`## Wydajność\n\n${n(perf.seconds)} s, ${n(perf.runsPerSecond)} rozgrywek/s, szczyt RSS ${n(perf.peakRssBytes/1024**2)} MiB.`);
  return parts.join("\n\n")+"\n";
}

function csv(report) {
  const lines=[["sekcja","strategia","rekord","metryka","wartość"]];
  function row(section,group,id,values) {
    for(const [key,value] of Object.entries(values))if(value==null||typeof value!=="object")lines.push([section,group,id,key,value]);
  }
  row("Metadane","","",report.meta);row("Konfiguracja","","",report.meta.config);row("Wydajność","","",report.performance);
  const results=report.kind==="campaign"?[...report.groups.map(group=>[group.params.name,group.results]),["Razem",report.results]]:
    report.validations.map(item=>[item.id,item.results]);
  for(const [name,metrics] of results) {
    row("Rozgrywki",name,"",metrics);row("Rozstrzygnięcia",name,"",metrics.outcomes);row("Ekonomia",name,"",metrics.economy);
    if(metrics.effectiveHealing)row("Efektywne leczenie (HP)",name,"",metrics.effectiveHealing);
      if(metrics.goldLedger){const g=metrics.goldLedger;row("Rozliczenie złota",name,"",{"początek łącznie":g.startGold.total,"początek średnio":g.startGold.mean,
        "koniec łącznie":g.endGold.total,"koniec średnio":g.endGold.mean,"nagrody":g.rewards.total,"nagrody na spotkanie":g.rewards.meanPerEncounter,"straty z kradzieży":g.losses.stolen,
        "wydatki":g.losses.spent});row("Kradzież złota",name,"",{"próby":g.steal.attempts,"udane":g.steal.successes,"puste":g.steal.empty,"skuteczność":g.steal.successRate,
        "skradzione":g.steal.stolen,"na spotkanie":g.steal.meanStolenPerEncounter,"na rozgrywkę":g.steal.meanStolenPerRun,"na udaną":g.steal.meanStolenPerSuccess})}
    for(const id of ["reached","death","scores","levels"]) {
      row("Rozkład",name,id,metrics[id]);
      for(const [value,count] of metrics[id].histogram)row("Histogram",name,id,{value,count});
    }
    if(metrics.hunts)row("Polowania – podsumowanie",name,"",{...metrics.hunts,winsByRank:undefined,perRun:undefined,"postęp: zwykli":metrics.hunts.winsByRank.common,"postęp: niepospolici":metrics.hunts.winsByRank.uncommon,
      "postęp: rzadcy":metrics.hunts.winsByRank.rare,...Object.fromEntries(Object.entries(metrics.hunts.perRun).map(([key,value])=>["na rozgrywkę: "+key,value]))});
    if(metrics.questTotals)row("Zadania – podsumowanie",name,"",{...metrics.questTotals,perRun:undefined,...Object.fromEntries(Object.entries(metrics.questTotals.perRun).map(([key,value])=>["na rozgrywkę: "+key,value]))});
    for(const id of ["items","acquisition","enemies","enemyRanks","enemyKinds","enemyBonuses","pathOffers","rounds","abilities","paths","survival","skills","quests","skillRanks","openings","pointSources","effectActivations","variants","huntTargets"]){
      const entries=id==="abilities"?abilitiesForDisplay(metrics[id]):metrics[id]??[];
      entries.forEach((item,index)=>row(id,name,index+1,item));
    }
    for(const [index,item] of (metrics.effectActivations??[]).entries())
      if(item.changes)row("Wkład efektu",name,index+1,item.changes);
    if(metrics.rare){
      row("Rzadkie",name,"",metrics.rare);
      for(const id of ["distribution","firstRound"]){
        row("Rzadkie – rozkład",name,id,metrics.rare[id]);
        for(const [value,count] of metrics.rare[id].histogram)row("Rzadkie – histogram",name,id,{value,count});
      }
      for(const id of ["items","plans","synergies"])metrics.rare[id].forEach((item,index)=>row("Rzadkie – "+id,name,index+1,item));
      for(const id of ["unmet","blockers"])row("Rzadkie – "+id,name,"",metrics.rare[id]);
    }
    for(const [kind,list] of Object.entries(metrics.synergies))if(Array.isArray(list))list.forEach((item,index)=>row(kind,name,index+1,item));
    for(const [id,anomaly] of Object.entries(metrics.anomalies))for(const sample of anomaly.samples)row("Anomalie",name,id,{...sample,count:anomaly.count});
  }
  if(report.kind==="evolution"){
    row("Protokół","","",report.protocol);row("Seedy","","",{trening:report.trainingSeed,walidacja:report.holdoutSeed});
    for(const generation of report.generations)for(const item of generation.ranking)row("Trening",item.id,generation.generation,{...item.training,diversity:generation.diversity});
    for(const generation of report.generations)for(const item of generation.ranking)if(item.training.rare)row("Rzadkie – trening",item.id,generation.generation,item.training.rare);
    for(const generation of report.generations)for(const item of generation.ranking)
      for(const start of item.training.openings??[])row("Otwarcia – trening",item.id,generation.generation,start);
    for(const item of report.validations)row("Walidacja",item.id,"",item.validation);
  }
  return "\uFEFF"+lines.map(line=>line.map(value=>'"'+String(value??"").replaceAll('"','""')+'"').join(";")).join("\r\n")+"\r\n";
}

function campaignExport(report,format) {
  if(format==="json")return JSON.stringify(report,null,2)+"\n";
  if(format==="csv")return csv(report);
  if(format==="md"||format==="txt"||format==="ai")return markdown(report,format==="ai");
  if(format==="strategies")return report.bestStrategies?JSON.stringify(report.bestStrategies,null,2)+"\n":null;
  if(format==="trace")return report.results?.trace?JSON.stringify(report.results.trace,null,2)+"\n":null;
  return null;
}

module.exports={campaignExport};
