const number = new Intl.NumberFormat("pl-PL",{maximumFractionDigits:2});
const n = value => value == null ? "—" : number.format(value);
const ram = value => value == null ? "—" : `${n(value/1024**2)} MiB`;
const code = value => "`"+value+"`";
const date = value => new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium",timeStyle:"long",timeZone:"Europe/Warsaw"}).format(new Date(value));
const cell = value => String(value ?? "—").replaceAll("|","\\|").replace(/[\r\n]/g," ");
const rows = values => values.map(value => `| ${value.map(cell).join(" | ")} |`).join("\n");

const statuses = {completed:"Zakończona",stopped:"Zatrzymana",error:"Błąd"};
const outcomes = {win:"Zwycięstwa",loss:"Porażki",doubleDeath:"Jednoczesna śmierć",turnLimit:"Przekroczony limit tur",
  eventLimit:"Przekroczony limit zdarzeń",engineError:"Błędy silnika",invalidStat:"Nieprawidłowe statystyki",stopped:"Walki przerwane w trakcie"};
const anomalyNames = {...outcomes,"guard:queue":"Pełna kolejka efektów silnika","guard:dispatch":"Wyczerpany limit dispatchu efektów silnika"};
const metrics = {attempts:"Próby ataku",skipped:"Pominięte ataki",hits:"Trafienia",crits:"Trafienia krytyczne",dodges:"Własne uniki",
  blockAttempts:"Próby bloku (otrzymane trafienia przy szansie > 0)",blocks:"Udane bloki",blockPrevented:"Obrażenia zatrzymane blokiem",
  bonus:"Dodatkowe ataki wbudowane",extra:"Dodatkowe ataki z efektów",counters:"Kontrataki po otrzymaniu obrażeń",stuns:"Otrzymane ogłuszenia",
  armorIgnored:"Ataki ignorujące pancerz",damage:"Obrażenia zadane",prevented:"Obrażenia zatrzymane przez pancerz celu",
  recovered:"Obrażenia odzyskane dzięki przebiciu",effectiveArmor:"Suma efektywnego pancerza celu na trafienie",
  penetration:"Suma punktów przebicia na trafienie",healing:"Efektywne leczenie (HP)",reflected:"Odbite obrażenia"};
const rewards = {reward:"Złoto",purse:"Złoto z sakiewki (przed mnożnikiem)",exp:"EXP",maxHpGain:"Trwały przyrost maks. HP",
  levelGain:"Zdobyte poziomy",skillPoints:"Zdobyte punkty umiejętności",generalPoints:"Punkty ogólne z nagrody przeciwnika",subclassPoints:"Punkty podklasy z nagrody przeciwnika",permanentLayers:"Trwałe warstwy statystyk"};
function economyLines(e) {
  const s = e.steal, per = (value,unit="") => value == null ? "—" : n(value)+unit;
  return [
    `- Złoto początkowe: łącznie ${n(e.goldStart.total)}, średnio ${per(e.goldStart.mean)} na walkę. Złoto końcowe: łącznie ${n(e.goldEnd.total)}, średnio ${per(e.goldEnd.mean)}. Bilans ${n(e.net)} (średnio ${per(e.meanNet)}).`,
    `- Przychody ${n(e.gains.total)}: nagrody ${n(e.gains.rewards)}, inne ${n(e.gains.other)}.`,
    `- Straty ${n(e.losses.total)}: kradzieże ${n(e.losses.stolen)}, inne ${n(e.losses.other)}.`,
    `- Kradzież złota: próby ${n(s.attempts)}, udane ${n(s.successes)} (${s.successRate == null ? "—" : n(100*s.successRate)+"%"}), w tym puste (bez złota do zabrania) ${n(s.empty)}.`,
    `- Skradzione złoto ${n(s.stolen)}: średnio ${per(s.meanStolenPerEncounter)} na spotkanie z przeciwnikiem, ${per(s.meanStolenPerSuccess)} na udaną kradzież. Próby na spotkanie ${per(s.meanAttemptsPerEncounter)}.`
  ].join("\n");
}
const stats = {hp:"HP",dmg:"Obrażenia",armor:"Pancerz",speed:"Szybkość",crit:"Szansa krytyka",critD:"Obrażenia krytyczne",regen:"Regeneracja",
  goldBonus:"Bonus złota",armorPenetration:"Przebicie",healOnHit:"Leczenie przy trafieniu",damageReflect:"Odbicie",critFloor:"Minimum krytyka",
  damageReduction:"Redukcja obrażeń",attackDamageBonus:"Premia obrażeń",blockChance:"Szansa na blok",blockPower:"Siła bloku",dodgeChance:"Szansa na unik",damageTaken:"Otrzymywane obrażenia"};
const changeNames = {hp:"Δ HP",effectiveHealing:"Efektywne leczenie (HP)",maxHp:"Δ maks. HP",gold:"Δ złoto",attackMultiplier:"Δ mnożnik ataku",hitMultiplier:"Δ mnożnik trafienia",damageBonus:"Δ premia obrażeń (%)",
  hitHeal:"Δ leczenie na trafienie",reflectAmount:"Δ wartość odbicia",reflectMultiplier:"Δ mnożnik odbicia",rewardMultiplier:"Δ mnożnik nagrody"};
const layerNames = {added:"dodano",stacked:"skumulowano",expired:"wygasło",replaced:"zastąpiono",onCrit:"usunięto po krytyku",
  onHit:"usunięto po trafieniu",consumed:"wykorzystano premię",
  afterAttackRoll:"usunięto po rzucie",conditionEnded:"koniec warunku",battleEnded:"koniec walki",read:"suma premii z odczytów bojowych"};
const names = {player:"Gracz",enemy:"Przeciwnik"};
function changeName(key) {
  const [,stat,reason] = key.split(":");
  return stat ? `${stats[stat] ?? stat}${reason ? ` (${layerNames[reason] ?? reason})` : ""}` : changeNames[key] ?? key;
}

function metadata({meta:{version,codeHash,commit,catalogHash,date:time,hardware,config,build},status}) {
  const {className,subclassName,initialHp,enemy,equipment,skills} = build;
  return [
    `- Stan **${statuses[status]}**. Wersja gry **${version}**. Data ${date(time)}.`,
    `- Kod ${code(codeHash)}${commit?` (baza Git ${code(commit)})`:""}. Katalogi ${code(catalogHash)}.`,
    ...(config.mode==="campaign"?[
      `- Postać **${className}${subclassName?` / ${subclassName}`:""}**, strategia ${config.strategies[0].params.name}, limit ${config.maxRounds} rund.`
    ]:[
      `- Postać **${className}${subclassName ? ` / ${subclassName}` : ""}**, poziom ${n(config.level)}, ${n(config.exp)} EXP, ${n(initialHp)} początkowego HP.`,
      `- Wyposażenie ${equipment.map(entry => `${entry.slot} – ${entry.name} (${entry.rarity})`).join(", ") || "brak"}.`,
      `- Umiejętności ${skills.map(({name}) => name).join(", ") || "brak"}.${config.passiveId?` Pasywka ${code(config.passiveId)}.`:""}`,
      `- Przeciwnik **${enemy.name}**, kategoria ${enemy.category}, runda ${n(config.round)}, po skalowaniu ${n(enemy.hp)} HP i ${n(enemy.damage)} obrażeń.`
    ]),
    `- Seed bazowy **${config.seed}**. Limit ${n(config.maxTurns)} tur i ${n(config.maxEvents)} zdarzeń na walkę.`,
    `- Sprzęt ${hardware.cpu}, ${hardware.threads} wątków, ${ram(hardware.ramBytes)} RAM, Node.js ${hardware.node}.`
  ].join("\n");
}

function parityText(check) {
  if (!check) return "Brak zapisanego testu zgodności dla użytej wersji kodu i katalogów.";
  if (check.mismatches.length) return `Test zgodności wykazał ${check.mismatches.length} rozbieżności.\n${check.mismatches.map(row => `- ${row.scenario}, seed ${row.seed} – ${row.message}`).join("\n")}`;
  return `Test ${code("fight()")} i trybu headless porównał ${check.comparisons} walk. Rozbieżności: 0.`;
}

function markdown(report) {
  const intro = `## Metadane\n\n${metadata(report)}`;
  if (["benchmark","campaignbench"].includes(report.kind)) {
    const {rows:bench,protocol,best} = report;
    const full=report.kind==="campaignbench", unit=full?"rozgrywek":"walk";
    return `# Simulation Studio – benchmark${full?" pełnych rozgrywek":""}\n\n${intro}\n- ${n(protocol.count)} ${unit} na pomiar, ${n(protocol.repeats)} pomiary, rozgrzewka ${n(protocol.warmup)} ${unit} na worker.\n\n## Wyniki pomiaru\n\n${rows([
      ["Workery","Mediana s",full?"Rozgrywki/s":"Walki/s","Ataki/s","Względem 1","Szczyt RSS","Błędy","Przerwane","Różnice agregatów"],Array(9).fill("---"),
      ...bench.map(row => [row.workers,n(row.seconds),n(row.fightsPerSecond),n(row.attacksPerSecond),n(row.speedup),ram(row.peakRssBytes),n(row.errors),n(row.interrupted),n(row.mismatches)])
    ])}\n\n${best ? `Najkrótsza zmierzona mediana: **${best} workerów**.` : "Brak pełnego pomiaru bez błędów lub przerwań."}\n${bench.filter(row => row.failure).map(row => `\n- ${row.workers} workerów – ${row.failure}`).join("")}\n\nPomiar obejmuje walki, komunikację z pulą i agregację. RSS mierzy cały proces Node.js wraz z workerami. Pomiary używają tych samych seedów.\n\n## Zgodność\n\n${parityText(report.parity)}\n`;
  }

  const {results:r,performance:p,meta:{config}} = report;
  const totals = [...Object.entries(r.outcomes).map(([key,value]) => `${outcomes[key]} ${n(value)}`),`Nierozstrzygnięte ${n(r.unresolved)}`,`Nieuruchomione ${n(r.unstarted)}`];
  const duration = r.length;
  const effects = r.effects.map(({name,id,source,origin,side,activations,fightsWithActivation,eligibleEvents,attacksWithStacks,stacksOnAttacks,executed,uses,changes}) => [
    names[side],origin??source,name??id,n(activations),n(fightsWithActivation),n(eligibleEvents),n(executed),n(attacksWithStacks),n(stacksOnAttacks),
    Object.entries(uses).map(([key,value]) => `${layerNames[key] ?? key} ${n(value)}`).join(", ") || "—",
    Object.entries(changes).map(([key,value]) => `${changeName(key)} ${n(value)}`).join(", ") || "—"]);
  const anomalies = Object.entries(r.anomalies).map(([key,{count,samples}]) => `- ${anomalyNames[key] ?? key} ${n(count)}. Seedy ${samples.map(({seed,index,message}) => `\`${seed}\` (#${index}${message?`, ${message}`:""})`).join(", ")}.`);
  const hp = r.hp.player ? rows([["Pozostałe HP","Średnia","Minimum","Maksimum"],Array(4).fill("---"),
    ...Object.entries(r.hp).map(([side,row]) => [names[side],n(row.mean),n(row.min),n(row.max)])]) : "Brak pomiaru końcowego HP.";
  return `# Simulation Studio – raport walk\n\n${intro}\n- Zlecone walki ${n(config.count)}. Workery ${n(config.workers)}.\n\n## Wyniki pomiaru\n\n- ${totals.join(" · ")}.\n- Wygrane ${r.winRate == null ? "—" : `${n(r.winRate)}%`} z walk doprowadzonych do końca (jednoczesna śmierć jest w mianowniku).\n- Tury: średnia ${n(duration.mean)}, mediana ${n(duration.median)}, P05 ${n(duration.p05)}, P90 ${n(duration.p90)}, P95 ${n(duration.p95)}, P99 ${n(duration.p99)}.\n\n${hp}\n\n${rows([["Zdarzenia bojowe","Gracz","Przeciwnik"],["---","---","---"],
    ...Object.entries(metrics).map(([key,label]) => [label,n(r.combat.player[key]),n(r.combat.enemy[key])])])}\n\n### Efekty i źródła\n\n${effects.length ? rows([["Strona","Źródło","Efekt","Aktywacje","Walki z aktywacją","Zdarzenia kwalifikujące","Wykonane próby ataku","Ataki z kumulacjami","Suma kumulacji na atakach","Warstwy i warunki","Zmierzony wkład"],Array(11).fill("---"),...effects]) : "Brak aktywacji zapisanych w tej serii."}\n\n### Nagrody i trwałe efekty\n\n${Object.entries(rewards).map(([key,label]) => `- ${label} ${n(r.rewards[key])}.`).join("\n")}\n\n### Rozliczenie złota\n\n${r.economy ? economyLines(r.economy) : "Brak danych o złocie."}\n\n## Anomalie\n\n${anomalies.join("\n") || "- Brak anomalii zaobserwowanych w tej serii."}${report.failure?`\n- Błąd puli: ${report.failure}`:""}\n- ${parityText(report.parity)}\n${r.trace?`- Szczegółowy ślad walki #${r.trace.index}, seed \`${r.trace.seed}\`; pominięte wpisy ${n(r.trace.omitted)}.\n`:""}\n## Wydajność\n\n- Obliczenia i agregacja ${n(p.seconds)} s. Z uruchomieniem puli ${n(p.wallSeconds)} s.\n- ${n(p.fightsPerSecond)} walk/s i ${n(p.attacksPerSecond)} ataków/s. Rozliczono ${n(r.attacks)} ataków i ${n(r.events)} zdarzeń budżetu.\n- RSS procesu ${ram(p.peakRssBytes)} w szczycie, ${ram(p.startRssBytes)} na początku pomiaru.\n\nDługość, końcowe HP i nagrody obejmują walki doprowadzone do końca. Zdarzenia bojowe obejmują też częściowe przebiegi z limitów i zatrzymania. Wkład efektów pokazuje bezpośrednie zmiany HP, parametrów i warstw. Wpływ pancerza i przebicia obliczono dla tego samego trafienia z uwzględnieniem limitu HP celu.\n`;
}

function csv(report) {
  const lines = [["sekcja","metryka","strona_lub_źródło","wartość"]];
  const put = (section,object,source="",labels={}) => {
    for(const [key,value] of Object.entries(object)) if(value === null || typeof value !== "object") lines.push([section,labels[key]??key,source,value]);
  };
  put("Metadane",report.meta);
  put("Metadane",{status:statuses[report.status]});
  put("Konfiguracja",report.meta.config);
  put("Postać",report.meta.build);
  put("Statystyki postaci",report.meta.build.stats??{});
  put("Przeciwnik",report.meta.build.enemy??{});
  for(const item of report.meta.build.equipment??[]) put("Wyposażenie",item,item.slot);
  for(const skill of report.meta.build.skills??[]) put("Umiejętności",skill,skill.id);
  put("Sprzęt",report.meta.hardware);
  if(["benchmark","campaignbench"].includes(report.kind)) {
    put("Protokół benchmarku",report.protocol);
    for(const row of report.rows) {
      put("Wynik benchmarku",row,row.workers);
      row.measurements.forEach((measurement,index) => {
        put(`Pomiar ${index+1}`,measurement,row.workers);
        put(`Pomiar ${index+1}`,measurement.outcomes,row.workers,outcomes);
      });
    }
  } else {
    const {results:r} = report;
    put("Wynik",r);
    put("Rozstrzygnięcia",r.outcomes,"",outcomes);
    put("Długość",r.length);
    for(const [turn,count] of r.length.histogram) lines.push(["Długość","Histogram",turn,count]);
    for(const [side,data] of Object.entries(r.combat)) put("Walka",data,names[side],metrics);
    for(const [side,data] of Object.entries(r.hp)) if(data) put("Końcowe HP",data,names[side]);
    for(const row of r.effects) {
      const source = `${names[row.side]} / ${row.origin ?? row.source} / ${row.name ?? row.id}`;
      put("Efekty",{Aktywacje:row.activations,"Walki z aktywacją":row.fightsWithActivation,"Zdarzenia kwalifikujące":row.eligibleEvents,
        "Wykonane próby ataku":row.executed,"Ataki z kumulacjami":row.attacksWithStacks,"Suma kumulacji na atakach":row.stacksOnAttacks},source);
      put("Warstwy",row.uses,source,layerNames);
      for(const [key,value] of Object.entries(row.changes)) lines.push(["Wkład efektu",changeName(key),source,value]);
    }
    put("Nagrody",r.rewards,"",rewards);
    if(r.economy) {
      const e = r.economy;
      put("Złoto",{walki:e.fights,"początkowe łącznie":e.goldStart.total,"początkowe średnio":e.goldStart.mean,"końcowe łącznie":e.goldEnd.total,
        "końcowe średnio":e.goldEnd.mean,bilans:e.net,"przychody":e.gains.total,"przychody z nagród":e.gains.rewards,"przychody inne":e.gains.other,
        "straty":e.losses.total,"straty z kradzieży":e.losses.stolen,"straty inne":e.losses.other});
      put("Kradzież złota",{"próby":e.steal.attempts,"udane":e.steal.successes,"puste":e.steal.empty,"skuteczność":e.steal.successRate,
        "skradzione złoto":e.steal.stolen,"średnio na spotkanie":e.steal.meanStolenPerEncounter,"średnio na udaną":e.steal.meanStolenPerSuccess,
        "próby na spotkanie":e.steal.meanAttemptsPerEncounter});
    }
    for(const [key,row] of Object.entries(r.anomalies)) {
      lines.push(["Anomalie",anomalyNames[key] ?? key,"",row.count]);
      for(const {index,seed} of row.samples) lines.push(["Seed anomalii",anomalyNames[key] ?? key,index,seed]);
    }
    put("Wydajność",report.performance);
  }
  return "\uFEFF"+lines.map(line => line.map(value => `"${String(value ?? "").replaceAll('"','""')}"`).join(";")).join("\r\n")+"\r\n";
}

function exportReport(report,format) {
  if(["campaign","evolution"].includes(report.kind))return require("./campaign-report.cjs").campaignExport(report,format);
  if(format === "json") return JSON.stringify({...report,slownik:{statuses,outcomes,metrics,rewards,stats,changeNames,layerNames}},null,2)+"\n";
  if(format === "csv") return csv(report);
  if(format === "trace") return report.results?.trace ? JSON.stringify(report.results.trace,null,2)+"\n" : null;
  if(format === "md" || format === "txt" || format === "ai") return markdown(report);
  return null;
}

module.exports = {exportReport,changeName};
