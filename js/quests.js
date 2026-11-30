function questState(quest) {
  return state.questStates[quest.id] ?? "available";
}

function questPosted(quest) {
  return quest.enabled && quest.locationId === activeLocation("town")?.id && questState(quest) === "available";
}

function questComplete(quest) {
  return questState(quest) === "accepted" && state.level >= quest.level;
}

function questReward(quest) {
  return ["Nagroda: " + quest.gold + " złota", skillRewardText(quest)].filter(Boolean).join(" · ");
}

function questDetails(quest) {
  const requirement = quest.name === "Zdobądź " + quest.level + ". poziom" ? "" : "Osiągnij poziom " + quest.level + ".";
  return [quest.description, requirement].filter(Boolean).join(" ");
}

function questStatus(quest) {
  return questState(quest) === "claimed" ? "Nagroda odebrana" : questComplete(quest) ? "Quest ukończony" : "W trakcie";
}

// Powiadomienie w dzienniku otwiera tablicę ogłoszeń bezpośrednio, nad bieżącym ekranem (poza walką).
let questBoardFromNotice = false;

function openQuestBoardFromNotice() {
  if (actionView.questOpen() || !canChangeLocation() || !worldCatalog.quests.some(questPosted)) return;
  questBoardFromNotice = true;
  actionView.openQuest();
}

function acceptQuest(quest) {
  if (!quest || (state.location !== "town" && !questBoardFromNotice) || !actionView.questOpen() || !questPosted(quest)) return;
  state.questStates[quest.id] = "accepted";
  questBoardFromNotice = false;
  actionView.closeQuest();
  return true;
}

function claimQuest(quest) {
  if (!quest || (state.location !== "menu" && state.location !== "arena") || !canChangeLocation() || !questComplete(quest)) return;
  state.questStates[quest.id] = "claimed";
  state.gold += quest.gold;
  grantSkillPoints(quest, "quest:" + quest.id);
  actionView.render();
  return true;
}

function renderExtraQuests(quests, board) {
  const container = $(board ? "extraPostedQuests" : "extraLoggedQuests");
  container.replaceChildren();
  for (const quest of quests) {
    if (board ? !questPosted(quest) : questState(quest) === "available") continue;
    const entry = document.createElement("div");
    entry.className = "item";
    function add(tag, text) {
      const element = document.createElement(tag);
      element.textContent = text;
      entry.appendChild(element);
      return element;
    }
    add("strong", quest.name);
    const details = questDetails(quest);
    if (details) add("div", details);
    add("div", questReward(quest));
    if (!board) add("div", questStatus(quest));
    if (board || questComplete(quest)) {
      const button = add("button", board ? "Przyjmij zadanie" : "Odbierz nagrodę");
      button.className = board ? "btn" : "btn btn-main claim-alert";
      button.disabled = !board && !canChangeLocation();
      button.onclick = () => board ? acceptQuest(quest) : claimQuest(quest);
    }
    container.appendChild(entry);
  }
}

function renderQuests() {
  const quests = worldCatalog.quests;
  const [first, ...others] = quests;
  $("postedQuest").hidden = !first || !questPosted(first);
  $("emptyQuestBoard").hidden = quests.some(questPosted);
  // Pulsujące powiadomienie znika, gdy na tablicy nie ma zadań do przyjęcia.
  $("questNotice").hidden = !quests.some(questPosted);
  $("questEntry").hidden = !first || questState(first) === "available";
  $("emptyQuestLog").hidden = quests.some(quest => questState(quest) !== "available");
  $("claimQuestReward").hidden = !first || !questComplete(first);
  if (first) $("questStatus").textContent = questStatus(first);
  renderExtraQuests(others, true);
  renderExtraQuests(others, false);
}

function initQuests() {
  const first = worldCatalog.quests[0];
  if (first) {
    $("postedQuestTitle").textContent = $("loggedQuestTitle").textContent = first.name;
    $("postedQuestDescription").textContent = $("loggedQuestDescription").textContent = questDetails(first);
    $("postedQuestReward").textContent = $("loggedQuestReward").textContent = questReward(first);
  }
  const board = $("questBoard");
  $("openQuestBoard").onclick = () => {
    if (state.location === "town" && !board.open) board.showModal();
  };
  $("acceptQuest").onclick = () => acceptQuest(first);
  $("questNotice").onclick = openQuestBoardFromNotice;
  board.onclose = () => {
    questBoardFromNotice = false;
    renderLocationLinks();
  };
  $("claimQuestReward").onclick = () => claimQuest(first);
}
