// Interfejs zadań: tablica ogłoszeń, dziennik, wybór nagrody i widoczność aktywnej próby. Mechanika jest w js/quests.js.
let questLogNotice = "";

function questEl(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function questPut(parent, ...children) {
  for (const child of children) parent.appendChild(child);
  return parent;
}

function questItemLabel(entry) {
  const item = questRewardItem(entry);
  return item ? item.name + " (" + questRarities[itemRarity(item)] + ")" : entry.itemId;
}

function questRewardLines(def, inst) {
  return (inst?.rewards ?? def.rewards).map(reward => {
    if (reward.resolved) return "Przedmiot: " + questItemLabel(reward.resolved);
    if (reward.options) return "Do wyboru: " + reward.options.map(questItemLabel).join(", ");
    if (reward.type === "item") return "Przedmiot: " + questItemLabel(reward);
    const text = questRewardText(reward, questLookup);
    return text.charAt(0).toLocaleUpperCase("pl") + text.slice(1);
  });
}

// Cele polowania: opis z rodzajami, rangami i wymaganymi premiami (wylosowanymi przed przyjęciem), a dla aktywnego polowania postęp i tropienie.
function questHuntTracking(inst) {
  const info = questHuntInfo(inst);
  const box = questEl("div", undefined, "quest-tracking");
  questPut(box, questEl("div", "Tropienie: szansa następnej kwalifikującej się próby to " + info.chance + "% (nieudane próby: " + info.counter + ").", "quest-tracking-chance"));
  questPut(box, questEl("div", info.trackable ? "Tropienie działa teraz w kategoriach: " + info.categories.map(category => questCategoryNames[category]).join(", ") + "." :
    "Żaden niewykonany cel nie jest teraz tropiony. Pojawi się wyłącznie naturalnie.", "small"));
  questPut(box, questEl("div", "To nie jest naturalna szansa wystąpienia przeciwnika. To osobny rzut: przy sukcesie jedna karta w kolejnej puli zostaje podmieniona na cel, a każda nieudana próba zwiększa szansę. Zwykli przeciwnicy nie są wymuszani.", "small quest-note"));
  return box;
}

function questHuntBlock(def, inst) {
  const box = questEl("div", undefined, "quest-hunt");
  const list = questEl("ul", undefined, "quest-hunt-list");
  for (const objective of questHuntObjectivesOf(def, inst)) {
    const wins = inst?.progress.objectives?.[objective.id]?.wins ?? 0;
    const item = questEl("li", undefined, inst && wins >= objective.count ? "is-done" : "");
    questPut(item, questEl("strong", (objective.label || objective.id) + (inst && inst.state !== "available" ? " — " + Math.min(wins, objective.count) + "/" + objective.count : "")),
      questEl("div", huntObjectiveText(objective, questLookup, enemyBonusText), "small"));
    const note = huntNothingTrackedText(objective);
    if (note) questPut(item, questEl("div", note, "small quest-note"));
    list.appendChild(item);
  }
  questPut(box, questEl("div", "Cele polowania:", "quest-label"), list);
  if (inst?.state === "active") questPut(box, questHuntTracking(inst));
  return box;
}

function questCard(def, inst, status) {
  const card = questEl("div", undefined, "item quest-card quest-card--" + def.kind);
  card.setAttribute("data-quest", def.id);
  questPut(card, questPut(questEl("div", undefined, "quest-head"), questEl("strong", def.name),
    questEl("span", questAvailabilities[def.availability] + " · " + questKinds[def.kind].label, "quest-kind small")));
  if (def.description) questPut(card, questEl("div", def.description, "quest-description"));
  questPut(card, questEl("div", questGoalText(def, questLookup), "quest-goal"));
  if (def.kind === "hunt") questPut(card, questHuntBlock(def, inst));
  const hardships = questHardships(def);
  if (hardships.length) {
    questPut(card, questEl("div", "Utrudnienia:", "quest-label"), questPut(questEl("ul", undefined, "quest-hardships"), ...hardships.map(text => questEl("li", text))));
  }
  const cost = questCostText(def);
  if (cost) questPut(card, questEl("div", cost, "quest-cost"));
  if (status) questPut(card, status);
  const lines = questRewardLines(def, inst);
  questPut(card, questPut(questEl("div", undefined, "quest-rewards"), questEl("span", "Nagroda:", "quest-label"),
    questPut(questEl("ul", undefined, "quest-reward-list"), ...(lines.length ? lines : ["brak"]).map(line => questEl("li", line)))));
  return card;
}

function renderQuestBoard() {
  const board = questBoardModel();
  const contracts = $("contractOffers"), posted = $("extraPostedQuests");
  contracts.replaceChildren();
  posted.replaceChildren();
  const addButton = (card, entry) => {
    if (entry.block) {
      questPut(card, questEl("p", entry.block, "quest-block"));
      return;
    }
    const button = questEl("button", "Przyjmij zadanie", "btn");
    button.onclick = () => acceptQuest(entry.inst ?? entry.def);
    questPut(card, button);
  };
  for (const entry of board.contracts) {
    const card = questCard(entry.def, entry.inst);
    addButton(card, entry);
    contracts.appendChild(card);
  }
  for (const entry of board.posted) {
    const card = questCard(entry.def, null);
    addButton(card, entry);
    posted.appendChild(card);
  }
  $("questContracts").hidden = !board.contracts.length;
  $("questContractsNote").textContent = board.contracts.length ?
    "Wybierz jeden kontrakt z puli. Pozostałe przepadną po przyjęciu. Możesz mieć tylko jeden aktywny kontrakt losowy." : "";
  $("questStanding").hidden = !board.posted.length;
  $("emptyQuestBoard").hidden = board.contracts.length > 0 || board.posted.length > 0;
}

function askRewardChoice(inst, pending, picks) {
  const index = pending[0];
  const reward = inst.rewards[index], dialog = $("rewardChoice");
  $("rewardChoiceHint").textContent = questDef(inst.defId).name + " · wybierz jeden przedmiot (rzadkość: " + questRarities[reward.options[0].rarity] + "). Wyboru nie można zmienić.";
  const list = $("rewardChoiceOptions");
  list.replaceChildren();
  reward.options.forEach((option, choice) => {
    const item = questRewardItem(option);
    const button = questEl("button", undefined, "btn reward-option " + (item ? rarityFrame(item) : ""));
    button.type = "button";
    button.innerHTML = itemIcon(item) + "<strong>" + esc(item.name) + "</strong>" + itemRarityBadge(item) +
      '<span class="small">' + esc(itemDescription(item)) + "</span>";
    button.onclick = () => {
      dialog.close();
      const next = {...picks, [index]:choice};
      if (pending.length > 1) askRewardChoice(inst, pending.slice(1), next);
      else completeClaim(inst, next);
    };
    list.appendChild(button);
  });
  dialog.showModal();
}

function completeClaim(inst, picks) {
  const result = claimQuest(inst, picks);
  if (!result) {
    questLogNotice = questClaimBlock(inst, picks) || "Nie można odebrać nagrody.";
    renderQuests();
    return;
  }
  const parts = [];
  if (result.exp) parts.push(result.exp + " EXP");
  if (result.gold) parts.push(result.gold + " złota");
  if (result.generalPoints) parts.push(questAmount(result.generalPoints, "punkt", "punkty", "punktów") + " koła ogólnego");
  if (result.subclassPoints) parts.push(questAmount(result.subclassPoints, "punkt", "punkty", "punktów") + " koła podklasy");
  if (result.potions) parts.push(questAmount(result.potions, "mikstura", "mikstury", "mikstur"));
  for (const item of result.items) parts.push(item.name);
  questLogNotice = "Odebrano: " + (parts.join(", ") || "brak nagrody") + ".";
  renderQuests();
}

function claimFromLog(inst) {
  const pending = questChoicePending(inst);
  if (pending.length) askRewardChoice(inst, pending, {});
  else completeClaim(inst, {});
}

function questLogEntry(inst) {
  const def = questDef(inst.defId);
  const status = questEl("div", questStatusText(inst), "quest-status");
  status.setAttribute("role", "status");
  const card = questCard(def, inst, status);
  card.className += " quest-" + inst.state;
  if (inst.state === "active") {
    if (questKinds[def.kind].delivery) {
      const reason = questDeliveryBlock(inst) || (questAtLog() ? "" : "Dostawy możesz wykonać poza walką.");
      const button = questEl("button", def.kind === "gold" ? "Oddaj " + def.goal.amount + " złota" : "Oddaj " + questAmount(def.goal.count, "miksturę", "mikstury", "mikstur"), "btn btn-main");
      button.disabled = Boolean(reason);
      button.onclick = () => {
        // Dostawa jest nieodwracalna, więc wymaga świadomego potwierdzenia.
        if (typeof confirm === "function" && !confirm("Oddać: " + questGoalText(def, questLookup).replace(/^Oddaj /, "").replace(/.$/, "") + "? Tego nie można cofnąć.")) return;
        if (deliverQuest(inst)) questLogNotice = "Dostarczono: " + questGoalText(def, questLookup).replace(/^Oddaj /, "").replace(/\.$/, "") + ". Nagroda czeka w dzienniku.";
        renderQuests();
      };
      questPut(card, button);
      if (reason) questPut(card, questEl("p", reason, "quest-block"));
    }
    if (def.abandonable && !questNoAbandon(def.kind)) {
      const hunt = def.kind === "hunt";
      const delivery = questKinds[def.kind].delivery;
      const label = hunt ? "polowanie" : delivery ? "kontrakt" : "zadanie";
      const button = questEl("button", "Porzuć " + label, "btn quest-abandon");
      button.title = hunt ? "Porzucenie zdejmuje oznaczenia i wpływ tropienia, ale nie usuwa już wygenerowanych przeciwników." : "Porzucenie nie daje nagrody i nie przywraca wykorzystanej puli.";
      button.onclick = () => {
        if (confirm(hunt ? "Porzucić polowanie „" + def.name + "”? Postęp przepadnie, a oznaczenia i tropienie znikną. Już wygenerowani przeciwnicy zostaną." :
            "Porzucić " + label + " „" + def.name + "”? Nie dostaniesz nagrody, a wykorzystana pula nie wróci.")) {
          abandonQuest(inst);
          renderQuests();
        }
      };
      questPut(card, button);
    } else if (questNoAbandon(def.kind)) questPut(card, questEl("p", "Próby bojowej nie można porzucić.", "small quest-note"));
  }
  if (inst.state === "completed") {
    const reason = questClaimBlock(inst);
    const button = questEl("button", "Odbierz nagrodę", "btn btn-main claim-alert");
    button.disabled = Boolean(reason);
    if (reason) button.title = reason;
    button.onclick = () => claimFromLog(inst);
    questPut(card, button);
    if (reason) questPut(card, questEl("p", reason, "quest-block"));
  }
  return card;
}

function trialBannerLines() {
  const hunt = questHuntActive();
  if (hunt) {
    const info = questHuntInfo(hunt);
    return {title:"Aktywne polowanie: " + questDef(hunt.defId).name, lines:[...info.objectives.map(objective => (objective.label || objective.id) + ": " + Math.min(objective.wins, objective.count) + "/" + objective.count),
      "Szansa następnej próby tropienia: " + info.chance + "% (osobny rzut, nie szansa naturalna)"], icon:"🎯"};
  }
  const inst = questTrial();
  if (!inst) return null;
  const def = questDef(inst.defId), progress = questProgress(inst);
  return {title:"Aktywna próba: " + def.name + " · pozostało walk: " + Math.max(0, progress.target - progress.current), lines:questHardships(def)};
}

function renderTrialBanners() {
  const banner = trialBannerLines();
  for (const id of ["trialBanner", "trialNext", "trialCombat"]) {
    const box = $(id);
    box.replaceChildren();
    box.hidden = !banner;
    if (!banner) continue;
    questPut(box, questEl("strong", (banner.icon ?? "⚔") + " " + banner.title), questPut(questEl("ul", undefined, "trial-lines"), ...banner.lines.map(text => questEl("li", text))));
  }
}

function renderQuestLog() {
  const container = $("extraLoggedQuests");
  container.replaceChildren();
  const all = questList();
  const current = all.filter(inst => ["active", "completed"].includes(inst.state));
  const history = all.filter(inst => ["claimed", "abandoned"].includes(inst.state));
  // Najpierw zadania z nagrodą do odebrania, potem aktywna próba, potem pozostałe.
  const weight = inst => inst.state === "completed" ? 0 : questCombatKind(inst.kind) ? 1 : 2;
  for (const inst of current.sort((a, b) => weight(a) - weight(b))) container.appendChild(questLogEntry(inst));
  if (history.length) {
    container.appendChild(questPut(questEl("details", undefined, "quest-history"), questEl("summary", "Historia zadań (" + history.length + ")"),
      ...history.map(inst => questEl("div", questDef(inst.defId).name + " · " + questStatusText(inst), "small quest-history-row"))));
  }
  $("emptyQuestLog").hidden = current.length > 0 || history.length > 0;
  const notice = $("questLogNotice");
  notice.textContent = questLogNotice;
  notice.hidden = !questLogNotice;
}

function renderQuests() {
  if (!state.quests) return;
  // Pulsujące powiadomienie znika, gdy na tablicy nie ma zadań do przyjęcia.
  $("questNotice").hidden = !questHasAcceptable();
  renderQuestLog();
  renderTrialBanners();
  if ($("questBoard").open) renderQuestBoard();
}

function initQuests() {
  const board = $("questBoard");
  $("openQuestBoard").onclick = () => {
    if (state.location === "town" && !board.open) {
      board.showModal();
      renderQuests();
    }
  };
  $("questNotice").onclick = () => {
    openQuestBoardFromNotice();
    renderQuests();
  };
  $("rewardChoiceCancel").onclick = () => $("rewardChoice").close();
  board.onclose = () => {
    questBoardFromNotice = false;
    renderLocationLinks();
  };
}
