import { describe, expect, it } from 'vitest';
import { readState } from '../save/migrate';
import { buildStep, threeStoriesCatalog } from '../test/three-stories';
import { tinyCatalog } from '../test/tiny-catalog';
import { playUntil } from './playthrough';
import type { Catalog, Spot, Step } from './sheets';
import { newGame, type GameState } from './state';
import { activeChanges, advanceStory, currentStep, helpTarget, isPresent, requiredTime, residentSpot, stepsInProgress, type StoryAction } from './story';

const catalog = threeStoriesCatalog();
const guide: Spot = { area: 'town', x: 0, z: 3 };
const start = newGame();

function play(state: GameState, sheets: Catalog, ...actions: StoryAction[]): GameState {
  return actions.reduce((current, action) => advanceStory(current, sheets, action).state, state);
}

function expectNothing(state: GameState, sheets: Catalog, action: StoryAction) {
  const result = advanceStory(state, sheets, action);
  expect(result.state).toBe(state);
  expect(result.events).toEqual([]);
}

function withNiloSteps(...steps: Step[]): Catalog {
  const sheets = threeStoriesCatalog();
  sheets.stories.nilo.chapters[0].steps = steps;
  return sheets;
}

const talkToNilo = buildStep('ask', guide, { kind: 'talk', resident: 'nilo', lines: ['Ciao.'] });
const talkToTeo = buildStep('ask-teo', guide, { kind: 'talk', resident: 'teo', lines: ['Ciao.'] });
const midChapter = playUntil(tinyCatalog(), start, { story: 'nilo', chapter: 'nilo-1', step: 'search' });
const atOrder = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-2', step: 'sort-morning' });
const niloOnce = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-1' });

describe('starting a chapter', () => {
  it('sets the step, the followed story and the time', () => {
    const { state, events } = advanceStory({ ...start, time: 'night' }, catalog, { type: 'start', story: 'nilo' });

    expect(state.stories.nilo).toEqual({ done: [], step: 'talk-to-nilo', hint: 1, choices: {} });
    expect(state.followed).toBe('nilo');
    expect(state.time).toBe('day');
    expect(events).toEqual([{ type: 'chapterStarted', story: 'nilo', id: 'nilo-1' }]);
  });

  it('does nothing for a chapter that waits, is in progress or does not exist', () => {
    expectNothing(start, catalog, { type: 'start', story: 'ines' });
    expectNothing(atOrder, catalog, { type: 'start', story: 'nilo' });
    expectNothing(start, catalog, { type: 'start', story: 'nobody' });
  });
});

describe('the step in progress', () => {
  it('is null until the chapter starts, while the help already leads to the first step', () => {
    expect(currentStep(start, catalog, 'nilo')).toBeNull();
    expect(requiredTime(start, catalog, 'nilo')).toBe('day');
    expect(helpTarget(start, catalog, 'nilo')).toEqual({ time: 'day', spot: guide });
    expect(helpTarget(start, catalog, 'ines')).toBeNull();
    expect(requiredTime(start, catalog, 'ines')).toBeNull();
  });

  it('survives a save', () => {
    expect(currentStep(midChapter, tinyCatalog(), 'nilo')?.id).toBe('search');
    expect(currentStep(readState(JSON.parse(JSON.stringify(midChapter)))!, tinyCatalog(), 'nilo')).toEqual(
      currentStep(midChapter, tinyCatalog(), 'nilo'),
    );
  });

  it('goes back to the first of the chapter when the saved one is gone', () => {
    const stale = { ...midChapter, stories: { nilo: { ...midChapter.stories.nilo, step: 'removed' } } };

    expect(currentStep(stale, tinyCatalog(), 'nilo')?.id).toBe('ask');
    expect(play(stale, tinyCatalog(), { type: 'talk', story: 'nilo', resident: 'nilo' }).stories.nilo.step).toBe('search');
  });
});

describe('stepsInProgress', () => {
  it('has one step for each chapter in progress, and none before the first', () => {
    expect(stepsInProgress(start, catalog)).toEqual([]);
    expect(stepsInProgress(midChapter, tinyCatalog()).map(({ id }) => id)).toEqual(['search']);
  });
});

describe('a story that is no longer in the sheets', () => {
  it('is ignored, keeps its progress and does not stop the others', () => {
    const tiny = tinyCatalog();
    const ghost = { done: ['ghost-1'], step: 'gone', hint: 2 as const, choices: {} };
    for (const followed of ['ghost', 'constructor']) {
      const stale: GameState = { ...midChapter, followed, stories: { ...midChapter.stories, ghost } };

      expect(currentStep(stale, tiny, followed)).toBeNull();
      expect(helpTarget(stale, tiny, followed)).toBeNull();
      expectNothing(stale, tiny, { type: 'start', story: followed });

      const { stories } = play(stale, tiny, { type: 'take', object: 'lost-flower' });
      expect(stories.nilo.done).toEqual(['nilo-1']);
      expect(stories.ghost).toBe(ghost);
    }
  });
});

describe('the time of a step', () => {
  const timeWith = (step: Step, chapterTime?: 'day' | 'night') => {
    const sheets = withNiloSteps(step);
    sheets.stories.nilo.chapters[0].time = chapterTime;
    return requiredTime(start, sheets, 'nilo');
  };

  it('comes from the step, then from the chapter, then from the resident', () => {
    expect(timeWith({ ...talkToTeo, time: 'day' }, 'night')).toBe('day');
    expect(timeWith(talkToNilo, 'night')).toBe('night');
    expect(timeWith(talkToTeo)).toBe('night');
    expect(timeWith({ ...talkToTeo, resident: 'ines' } as Step)).toBeNull();
    expect(timeWith(buildStep('look', guide, { kind: 'use', node: 'bench-1', line: 'Fatto.' }))).toBeNull();
  });

  it('is set when the step begins, and only then', () => {
    const sheets = withNiloSteps(talkToNilo, talkToTeo, buildStep('look', guide, { kind: 'use', node: 'bench-1', line: 'Fatto.' }));
    const atTeo = play(start, sheets, { type: 'start', story: 'nilo' }, { type: 'talk', story: 'nilo', resident: 'nilo' });
    expect(atTeo.time).toBe('night');
    expectNothing({ ...atTeo, time: 'day' }, sheets, { type: 'talk', story: 'nilo', resident: 'teo' });

    const atBench = play(atTeo, sheets, { type: 'talk', story: 'nilo', resident: 'teo' });
    expect(atBench.time).toBe('night');
    expect(currentStep(atBench, sheets, 'nilo')?.id).toBe('look');
  });
});

describe('a step at an hour when its resident is away', () => {
  const byDay: Step = { ...talkToTeo, time: 'day' };
  const talk: StoryAction = { type: 'talk', story: 'nilo', resident: 'teo' };
  const nearHome = [{ resident: 'teo', at: { area: 'town', x: 5, z: 3 } }];

  it('sends the player at the hour of the step, where only the cast makes the resident available', () => {
    const alone = withNiloSteps(byDay);
    expect(helpTarget(start, alone, 'nilo')).toEqual({ time: 'day', spot: guide });
    expectNothing(play(start, alone, { type: 'start', story: 'nilo' }), alone, talk);

    const inCast = withNiloSteps({ ...byDay, cast: nearHome });
    expect(helpTarget(start, inCast, 'nilo')).toEqual({ time: 'day', spot: guide });
    expect(play(start, inCast, { type: 'start', story: 'nilo' }, talk).stories.nilo.done).toEqual(['nilo-1']);
  });

  it('asks for the usual hour of a resident in the cast when no hour is written', () => {
    expect(requiredTime(start, withNiloSteps({ ...talkToTeo, cast: nearHome }), 'nilo')).toBe('night');
  });

  it('finds the resident whom the cast of another story in progress keeps around', () => {
    const sheets = threeStoriesCatalog();
    const [chapter] = sheets.stories.ines.chapters;
    chapter.condition = {};
    chapter.steps[0].cast = [{ resident: 'nilo', at: guide }];
    const onlyNilo: GameState = { ...play(start, sheets, { type: 'start', story: 'nilo' }), time: 'night' };
    expectNothing(onlyNilo, sheets, { type: 'talk', story: 'nilo', resident: 'nilo' });

    const both = play(onlyNilo, sheets, { type: 'start', story: 'ines' });
    expect(both.time).toBe('night');
    expect(play(both, sheets, { type: 'talk', story: 'nilo', resident: 'nilo' }).stories.nilo.done).toEqual(['nilo-1']);
  });
});

describe('playing a step', () => {
  it('moves on only with the action that the step asks for', () => {
    const inProgress = play(start, tinyCatalog(), { type: 'start', story: 'nilo' });
    const others: StoryAction[] = [
      { type: 'talk', story: 'nilo', resident: 'teo' },
      { type: 'talk', story: 'ines', resident: 'nilo' },
      { type: 'give', story: 'nilo', resident: 'nilo' },
      { type: 'take', object: 'lost-flower' },
      { type: 'use', node: 'bench-1' },
      { type: 'choose', story: 'nilo', option: 'saturday' },
      { type: 'order', story: 'nilo', pieces: [] },
    ];
    for (const action of others) expectNothing(inProgress, tinyCatalog(), action);
    expectNothing(start, tinyCatalog(), { type: 'talk', story: 'nilo', resident: 'nilo' });

    const { state, events } = advanceStory(inProgress, tinyCatalog(), { type: 'talk', story: 'nilo', resident: 'nilo' });
    expect(currentStep(state, tinyCatalog(), 'nilo')?.id).toBe('search');
    expect(events).toEqual([{ type: 'stepDone', story: 'nilo', id: 'ask' }]);
  });

  it('needs the resident only to talk, give and choose', () => {
    const steps = {
      talk: talkToNilo,
      give: buildStep('give', guide, { kind: 'deliver', object: 'jar', resident: 'nilo', lines: ['Grazie.'] }),
      choose: threeStoriesCatalog().stories.nilo.chapters[2].steps[0],
      take: buildStep('take', guide, { kind: 'find', object: 'jar', shape: 'flower', at: guide, line: 'Eccolo.' }),
      use: buildStep('use', guide, { kind: 'use', node: 'bench-1', line: 'Fatto.' }),
      order: buildStep('order', guide, { kind: 'order', prompt: 'In ordine!', pieces: [{ id: 'milk', text: 'Latte' }] }),
    };
    const canPlayAtNight = (step: Step, action: StoryAction) => {
      const sheets = withNiloSteps(step);
      const atNight: GameState = { ...play(start, sheets, { type: 'start', story: 'nilo' }), time: 'night' };
      return advanceStory(atNight, sheets, action).events.some(({ type }) => type === 'chapterDone');
    };

    expect(canPlayAtNight(steps.talk, { type: 'talk', story: 'nilo', resident: 'nilo' })).toBe(false);
    expect(canPlayAtNight(steps.give, { type: 'give', story: 'nilo', resident: 'nilo' })).toBe(false);
    expect(canPlayAtNight(steps.choose, { type: 'choose', story: 'nilo', option: 'sunday' })).toBe(false);
    expect(canPlayAtNight(steps.take, { type: 'take', object: 'jar' })).toBe(true);
    expect(canPlayAtNight(steps.use, { type: 'use', node: 'bench-1' })).toBe(true);
    expect(canPlayAtNight(steps.order, { type: 'order', story: 'nilo', pieces: ['milk'] })).toBe(true);
    expect(canPlayAtNight({ ...steps.talk, cast: [{ resident: 'nilo', at: guide }] }, { type: 'talk', story: 'nilo', resident: 'nilo' })).toBe(true);
  });

  const bothAt = (step: Step) => {
    const sheets = threeStoriesCatalog();
    sheets.stories.ines.chapters[0].condition = {};
    for (const story of ['ines', 'nilo']) sheets.stories[story].chapters[0].steps = [step, talkToTeo];
    return { sheets, both: play(start, sheets, { type: 'start', story: 'ines' }, { type: 'start', story: 'nilo' }) };
  };
  const stepsNow = ({ stories }: GameState) => ({ ines: stories.ines.step, nilo: stories.nilo.step });

  it('moves on the story named by a talk, a delivery or an answer, whatever story is followed, and then follows it', () => {
    const question = threeStoriesCatalog().stories.nilo.chapters[2].steps[0];
    const meetings: [Step, (story: string) => StoryAction][] = [
      [talkToNilo, (story) => ({ type: 'talk', story, resident: 'nilo' })],
      [buildStep('give', guide, { kind: 'deliver', object: 'jar', resident: 'nilo', lines: ['Grazie.'] }), (story) => ({ type: 'give', story, resident: 'nilo' })],
      [question, (story) => ({ type: 'choose', story, option: 'sunday' })],
    ];
    for (const [step, actionFor] of meetings) {
      const { sheets, both } = bothAt(step);
      expect(stepsNow(both)).toEqual({ ines: step.id, nilo: step.id });
      for (const followed of ['nilo', 'ines', 'teo', null]) {
        for (const story of ['nilo', 'ines']) {
          const after = play({ ...both, followed }, sheets, actionFor(story));
          expect(stepsNow(after)).toEqual({ ines: step.id, nilo: step.id, [story]: 'ask-teo' });
          expect(after.followed).toBe(story);
        }
      }
    }
  });

  it('moves on, or tells of the mistake in, only the story named by the answer to a puzzle, when another one has the same pieces', () => {
    const pieces = [
      { id: 'milk', text: 'Latte' },
      { id: 'park', text: 'Parco' },
    ];
    const { sheets, both } = bothAt(buildStep('sort', guide, { kind: 'order', prompt: 'In ordine!', pieces }));
    for (const followed of ['nilo', 'ines', 'teo', null]) {
      const state = { ...both, followed };
      for (const story of ['nilo', 'ines']) {
        expect(advanceStory(state, sheets, { type: 'order', story, pieces: ['park', 'milk'] })).toEqual({ state, events: [{ type: 'wrongOrder', story }] });

        const right = advanceStory(state, sheets, { type: 'order', story, pieces: ['milk', 'park'] });
        expect(stepsNow(right.state)).toEqual({ ines: 'sort', nilo: 'sort', [story]: 'ask-teo' });
        expect(right.events).toEqual([{ type: 'stepDone', story, id: 'sort' }]);
      }
    }
  });

  it('gives an object or a node to the followed story when more than one needs it, otherwise to the first', () => {
    const { sheets, both } = bothAt(buildStep('look', guide, { kind: 'use', node: 'bench-1', line: 'Fatto.' }));
    const use: StoryAction = { type: 'use', node: 'bench-1' };
    expect(both.followed).toBe('nilo');
    expect(stepsNow(play(both, sheets, use))).toEqual({ ines: 'look', nilo: 'ask-teo' });
    for (const followed of ['ines', 'teo', null]) {
      const after = play({ ...both, followed }, sheets, use);
      expect(stepsNow(after)).toEqual({ ines: 'ask-teo', nilo: 'look' });
      expect(after.followed).toBe('ines');
    }
  });
});

describe('an order step', () => {
  it('answers a wrong order without changing anything, and takes the right one after it', () => {
    for (const pieces of [['cartoon', 'milk', 'park'], ['milk', 'cartoon'], ['milk', 'cartoon', 'park', 'park'], []]) {
      const wrong = advanceStory(atOrder, catalog, { type: 'order', story: 'nilo', pieces });
      expect(wrong.state).toBe(atOrder);
      expect(wrong.events).toEqual([{ type: 'wrongOrder', story: 'nilo' }]);
    }
    expectNothing(atOrder, catalog, { type: 'order', story: 'nilo', pieces: ['lens', 'glass'] });

    const right = advanceStory(atOrder, catalog, { type: 'order', story: 'nilo', pieces: ['milk', 'cartoon', 'park'] });
    expect(right.state.stories.nilo.done).toEqual(['nilo-1', 'nilo-2']);
  });
});

describe('a choice', () => {
  const atChoice = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-3', step: 'pick-name' });

  it('goes on with every answer and remembers it', () => {
    for (const option of ['saturday', 'sunday']) {
      const { done, choices } = play(atChoice, catalog, { type: 'choose', story: 'nilo', option }).stories.nilo;
      expect(done).toContain('nilo-3');
      expect(choices).toEqual({ 'pick-name': option });
    }
    expectNothing(atChoice, catalog, { type: 'choose', story: 'nilo', option: 'monday' });
  });
});

describe('the end of a chapter', () => {
  const talk: StoryAction = { type: 'talk', story: 'nilo', resident: 'nilo' };
  const begun = play(start, catalog, { type: 'start', story: 'nilo' }, { type: 'moreHelp', story: 'nilo' });

  it('records the chapter and the reward, and clears step and hint', () => {
    const { state, events } = advanceStory(begun, catalog, talk);

    expect(state.stories.nilo).toEqual({ done: ['nilo-1'], step: null, hint: 1, choices: {} });
    expect(state.items).toEqual(['ice-cream-lamp']);
    expect(events).toEqual([
      { type: 'stepDone', story: 'nilo', id: 'talk-to-nilo' },
      { type: 'chapterDone', story: 'nilo', id: 'nilo-1' },
      { type: 'reward', item: 'ice-cream-lamp' },
    ]);
  });

  it('gives a reward only once', () => {
    const replay = advanceStory({ ...begun, items: ['ice-cream-lamp'] }, catalog, talk);
    const itemsAfterReplay = replay.state.items;

    expect(itemsAfterReplay.filter((item) => item === 'ice-cream-lamp')).toHaveLength(1);
    expect(replay.events.map(({ type }) => type)).toEqual(['stepDone', 'chapterDone']);
  });

  it('gives once a reward written twice', () => {
    const sheets = threeStoriesCatalog();
    sheets.stories.nilo.chapters[0].rewards = ['ice-cream-lamp', 'ice-cream-lamp'];

    expect(play(begun, sheets, talk).items).toEqual(['ice-cream-lamp']);
  });

  it('tells when the story is over and a roll is ready', () => {
    const atLastStep = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-3', step: 'pick-name' });

    expect(advanceStory(atLastStep, catalog, { type: 'choose', story: 'nilo', option: 'sunday' }).events).toEqual([
      { type: 'stepDone', story: 'nilo', id: 'pick-name' },
      { type: 'chapterDone', story: 'nilo', id: 'nilo-3' },
      { type: 'storyDone', story: 'nilo', id: 'nilo' },
      { type: 'rollReady', piece: 'wood' },
    ]);
  });

  it('does not tell that a story is over after the last chapter written, while others are still to write', () => {
    const sheets = threeStoriesCatalog();
    sheets.stories.nilo.isUnfinished = true;
    const atLastStep = playUntil(sheets, start, { story: 'nilo', chapter: 'nilo-3', step: 'pick-name' });
    const { state, events } = advanceStory(atLastStep, sheets, { type: 'choose', story: 'nilo', option: 'sunday' });

    expect(state.stories.nilo.done).toEqual(['nilo-1', 'nilo-2', 'nilo-3']);
    expect(events.map(({ type }) => type)).toEqual(['stepDone', 'chapterDone', 'rollReady']);
  });
});

describe('help', () => {
  it('gives the second hint once, and the first again at the next step', () => {
    const tiny = tinyCatalog();
    const helped = play(start, tiny, { type: 'start', story: 'nilo' }, { type: 'moreHelp', story: 'nilo' });
    expect(helped.stories.nilo.hint).toBe(2);
    expectNothing(helped, tiny, { type: 'moreHelp', story: 'nilo' });
    expectNothing(start, tiny, { type: 'moreHelp', story: 'nilo' });
    expect(play(helped, tiny, { type: 'talk', story: 'nilo', resident: 'nilo' }).stories.nilo.hint).toBe(1);
  });

  it('follows only a story that can be played, without touching the time', () => {
    const following = play({ ...niloOnce, time: 'night' }, catalog, { type: 'follow', story: 'ines' });
    expect(following.followed).toBe('ines');
    expect(following.time).toBe('night');
    expectNothing(following, catalog, { type: 'follow', story: 'ines' });
    expectNothing(following, catalog, { type: 'follow', story: 'teo' });
  });
});

describe('activeChanges', () => {
  it('lists the finished chapters and the answers given, in the order of the story', () => {
    expect(activeChanges(start, catalog)).toEqual([]);
    expect(activeChanges(niloOnce, catalog)).toEqual([{ node: 'bench-1', variant: 'hidden' }]);

    const niloDone = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-3' });
    expect(activeChanges(niloDone, catalog)).toEqual([
      { node: 'bench-1', variant: 'hidden' },
      { node: 'bench-1', variant: 'saturday' },
    ]);
  });

  it('shows an answer at once, before the chapter ends', () => {
    const sheets = threeStoriesCatalog();
    sheets.stories.nilo.chapters[2].steps.push(talkToNilo);
    const answered = playUntil(sheets, start, { story: 'nilo', chapter: 'nilo-3', step: 'ask' });

    expect(answered.stories.nilo.done).not.toContain('nilo-3');
    expect(activeChanges(answered, sheets)).toContainEqual({ node: 'bench-1', variant: 'saturday' });
  });

  it('puts in force everything that an answer changes', () => {
    const sheets = threeStoriesCatalog();
    const [choice] = sheets.stories.nilo.chapters[2].steps;
    const changes = [
      { node: 'lamp-outside', variant: 'yellow' },
      { node: 'lamp-inside', variant: 'yellow' },
    ];
    if (choice.kind === 'choose') choice.options[0].changes = changes;

    expect(activeChanges(playUntil(sheets, start, { story: 'nilo', chapter: 'nilo-3' }), sheets).slice(-2)).toEqual(changes);
  });

  describe('with steps that change the city', () => {
    const ofFirst = { node: 'bench-1', variant: 'first' };
    const ofAnswer = { node: 'lamp', variant: 'answer' };
    const ofSecond = { node: 'bench-1', variant: 'second' };
    const ofLast = { node: 'flag', variant: 'last' };
    const ofChapter = { node: 'bench-1', variant: 'hidden' };
    const sheets = withNiloSteps(
      { ...talkToNilo, changes: [ofFirst] },
      {
        ...buildStep('pick', guide, {
          kind: 'choose',
          resident: 'nilo',
          question: 'Quale?',
          options: [{ id: 'red', text: 'Rosso', reply: 'Bene.', changes: [ofAnswer] }],
        }),
        changes: [ofSecond],
      },
      { ...talkToNilo, id: 'ask-again', changes: [ofLast] },
    );
    sheets.stories.nilo.chapters[1].steps[0].changes = [{ node: 'later', variant: 'a' }];
    const started = play(start, sheets, { type: 'start', story: 'nilo' });
    const atChoice = play(started, sheets, { type: 'talk', story: 'nilo', resident: 'nilo' });
    const atLast = play(atChoice, sheets, { type: 'choose', story: 'nilo', option: 'red' });
    const finished = play(atLast, sheets, { type: 'talk', story: 'nilo', resident: 'nilo' });
    const withSavedStep = (state: GameState, step: string): GameState => ({ ...state, stories: { nilo: { ...state.stories.nilo, step } } });

    it('puts in force the ones of the steps behind the player, then the ones of the finished chapter', () => {
      expect(activeChanges(start, sheets)).toEqual([]);
      expect(activeChanges(started, sheets)).toEqual([]);
      expect(activeChanges(atChoice, sheets)).toEqual([ofFirst]);
      expect(activeChanges(atLast, sheets)).toEqual([ofFirst, ofAnswer, ofSecond]);
      expect(finished.stories.nilo.done).toEqual(['nilo-1']);
      expect(activeChanges(finished, sheets)).toEqual([ofFirst, ofAnswer, ofSecond, ofLast, ofChapter]);
    });

    it('has none of a step when the saved one is no longer in the sheet', () => {
      expect(activeChanges(withSavedStep(atChoice, 'removed'), sheets)).toEqual([]);
      expect(activeChanges(withSavedStep(atLast, 'removed'), sheets)).toEqual([ofAnswer]);
    });

    it('keeps them after a save', () => {
      expect(activeChanges(readState(JSON.parse(JSON.stringify(atLast)))!, sheets)).toEqual([ofFirst, ofAnswer, ofSecond]);
    });
  });
});

describe('residentSpot and isPresent', () => {
  const { nilo, ines, teo } = catalog.residents;
  const whoIsAround = (state: GameState, sheets = catalog) =>
    Object.values(sheets.residents)
      .filter((resident) => isPresent(resident, state, sheets))
      .map(({ id }) => id);
  const nearRoad: Spot = { area: 'town', x: 5, z: 3 };

  it('follows the hours of each resident', () => {
    expect(whoIsAround(start)).toEqual(['nilo', 'ines']);
    expect(whoIsAround({ ...start, time: 'night' })).toEqual(['ines', 'teo']);
    expect(residentSpot(nilo, start, catalog)).toEqual(nilo.at);
    expect(residentSpot(teo, start, catalog)).toBeNull();
  });

  it('gathers everybody in the finale, at night, from the moment it starts', () => {
    const inFinale = playUntil(catalog, start, { story: 'finale', chapter: 'finale-1', step: 'watch' });

    expect(inFinale.time).toBe('night');
    expect(whoIsAround(inFinale)).toEqual(['nilo', 'ines', 'teo']);
    expect(whoIsAround({ ...inFinale, stories: { ...inFinale.stories, finale: { ...inFinale.stories.finale, step: null } } })).toEqual(['ines', 'teo']);
  });

  it('puts the cast of a step in progress in its place, also when another story is followed', () => {
    const sheets = withNiloSteps({ ...talkToNilo, cast: [{ resident: 'teo', at: nearRoad }] });
    const started = play(start, sheets, { type: 'start', story: 'nilo' });

    expect(residentSpot(teo, start, sheets)).toBeNull();
    expect(residentSpot(teo, started, sheets)).toEqual(nearRoad);
    expect(residentSpot(teo, { ...started, followed: 'ines' }, sheets)).toEqual(nearRoad);
    expect(residentSpot(ines, started, sheets)).toEqual(ines.at);
  });

  it('shows who is only in the stories when a step or a cast names them, at their hours', () => {
    const baker = { ...nilo, id: 'baker', onlyInStory: true };
    const askBaker = buildStep('ask-baker', guide, { kind: 'talk', resident: 'baker', lines: ['Ciao.'] });
    const whenPlaying = (...steps: Step[]) => {
      const sheets = withNiloSteps(...steps);
      sheets.residents.baker = baker;
      const started = play(start, sheets, { type: 'start', story: 'nilo' });
      return [start, started, { ...started, time: 'night' as const }].map((state) => isPresent(baker, state, sheets));
    };

    expect(whenPlaying(talkToNilo, askBaker)).toEqual([false, false, false]);
    expect(whenPlaying(askBaker)).toEqual([false, true, false]);
    expect(whenPlaying({ ...talkToNilo, cast: [{ resident: 'baker', at: nearRoad }] })).toEqual([false, true, true]);
  });
});
