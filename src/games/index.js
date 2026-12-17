/** Engine registry: lazy-loaded so each activity only downloads what it needs. */
const ENGINES = {
  learnCards: () => import('./learnCards.js'),
  multipleChoice: () => import('./multipleChoice.js'),
  findIt: () => import('./findIt.js'),
  matchLines: () => import('./matchLines.js'),
  dragToSlot: () => import('./dragToSlot.js'),
  dragToCount: () => import('./dragToCount.js'),
  sortBuckets: () => import('./sortBuckets.js'),
  swapToMatch: () => import('./swapToMatch.js'),
  popBalloon: () => import('./popBalloon.js'),
  tracing: () => import('./tracing.js'),
  letterTrace: () => import('./letterTrace.js'),
  beePath: () => import('./beePath.js'),
  letterMatch: () => import('./letterMatch.js'),
  appleFind: () => import('./appleFind.js'),
  // Games ported from the original Kiddora site (src/games/kd/)
  kdLearnAbc: () => import('./kd/learnAbc.js'),
  kdColour: () => import('./kd/colour.js'),
  kdColourSwap: () => import('./kd/colourSwap.js'),
  kdColourMatch: () => import('./kd/colourMatch.js'),
  kdColourCrayon: () => import('./kd/colourCrayon.js'),
  kdAnimals: () => import('./kd/animals.js'),
  kdBody: () => import('./kd/body.js'),
  kdShapes: () => import('./kd/shapes.js'),
  kdTransport: () => import('./kd/transport.js'),
  kdFood: () => import('./kd/food.js'),
  kdJobs: () => import('./kd/jobs.js'),
  kdColouring: () => import('./kd/colouring.js'),
  kdSpace: () => import('./kd/space.js'),
  kdPuzzle: () => import('./kd/puzzle.js'),
  kdEmergency: () => import('./kd/emergency.js'),
  kdMoney: () => import('./kd/money.js'),
  // Kiddy Reads app's storybooks (a name without 'kd' keeps Kiddora's navy game look off).
  storybooks: () => import('./kd/reads.js'),
  ghTopic: () => import('./gh/topic.js'),
  // Bijak Math app: the whole original app in one engine.
  bijakmath: () => import('./bm/app.js'),
  kdSpellItRight: () => import('./kd/spellItRight.js'),
  kdChoo: () => import('./kd/choo.js'),
  kdSukuKata: () => import('./kd/sukuKata.js'),
  kdLearn123: () => import('./kd/learn123.js'),
  kdMatch123: () => import('./kd/match123.js'),
  kdCount123: () => import('./kd/count123.js'),
  kdFind123: () => import('./kd/find123.js'),
  kdAddUp: () => import('./kd/addUp.js'),
  kdTakeAway: () => import('./kd/takeAway.js'),
  kdColumn: () => import('./kd/column.js'),
  colouring: () => import('./colouring.js'),
  spelling: () => import('./spelling.js'),
  buildSentence: () => import('./buildSentence.js'),
  arithmetic: () => import('./arithmetic.js'),
  lessonPage: () => import('./lessonPage.js'),
  quiz: () => import('./quiz.js'),
  shopScene: () => import('./shopScene.js'),
  spaceFind: () => import('./spaceFind.js'),
};

export const engineNames = Object.keys(ENGINES);

export async function loadEngine(name) {
  if (!ENGINES[name]) throw new Error(`Unknown engine: ${name}`);
  const mod = await ENGINES[name]();
  return mod.default;
}
