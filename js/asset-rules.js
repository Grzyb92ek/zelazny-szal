const assetCategories={items:"Przedmioty",enemies:"Przeciwnicy",classes:"Klasy",subclasses:"Podklasy",
  skills:"Umiejętności",locations:"Lokacje",ui:"UI",effects:"Efekty"};
const assetUiTargets={gameTitle:"Tytuł gry",questBoardTitle:"Tytuł tablicy zadań",skillHeading:"Tytuł koła umiejętności"};
const assetAnimationStates=["idle","attack","hurt","critical","dodge","death","victory","battleCry","rage"];
const assetPathPattern=/^(?:[a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*\.(?:png|webp|jpe?g|svg|gif)$/i;
const assetMime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",svg:"image/svg+xml",gif:"image/gif"};
const assetFormat=path=>path.split(".").at(-1).toLowerCase();
function sheetIssue(row,width,height){
  const fields=["frameWidth","frameHeight","columns","rows","first","last"];
  if(fields.some(key=>!Number.isSafeInteger(row[key])||row[key]<(key==="first"||key==="last"?0:1))||
      !Number.isFinite(row.fps)||row.fps<1||row.fps>60||typeof row.loop!=="boolean")return "Sprawdź wymiary, indeksy klatek i FPS (1–60).";
  if(row.columns*row.frameWidth>width||row.rows*row.frameHeight>height||
      row.last<row.first||row.last>=row.columns*row.rows)return "Klatki wykraczają poza arkusz lub podany zakres.";
  return "";
}
if(typeof module!=="undefined"&&module.exports)module.exports={
  assetCategories,assetUiTargets,assetAnimationStates,assetPathPattern,assetMime,assetFormat,sheetIssue
};
