import type { Catalog } from '../core/sheets';
import { rollStatus } from '../core/rules';
import { visibleSigns } from '../core/signs';
import { canEnter, type Visitable } from '../core/spots';
import type { GameState } from '../core/state';
import { finaleStarts, openScenes, sceneOf, scenesInProgress, type StoryAction } from '../core/story';
import { stepPanel, timePanel, type Panel } from './panels';

export interface Interaction {
  panel: Panel | null;
  action: StoryAction | null;
}

const opening = (panel: Panel): Interaction => ({ panel, action: null });

/**
 * Returns what happens when the player is where a story wants them: the chapter to begin starts, the resident who waits talks or asks, the puzzle opens. When the resident is not around at this time of day a panel offers to change it.
 * It returns null when the story waits for something else, as an object to find.
 */
export function interactWithStory(story: string, state: GameState, catalog: Catalog): Interaction | null {
  const scene = sceneOf(state, catalog, story);
  if (!scene) return null;
  const timeToChange = timePanel(story, state, catalog);
  if (timeToChange) return opening(timeToChange);
  if (!scene.isStarted) return { panel: null, action: { type: 'start', story } };
  const panel = stepPanel(catalog, scene);
  return panel && opening(panel);
}

function storyOfResident(resident: string, state: GameState, catalog: Catalog): string | undefined {
  const scenes = openScenes(state, catalog).filter(({ story, step, isStarted }) => {
    if (isStarted) return 'resident' in step && step.resident === resident;
    const { kind, leader } = catalog.stories[story];
    return kind !== 'finale' && leader === resident;
  });
  const scene = scenes.find(({ story }) => story === state.followed) ?? scenes.find(({ isStarted }) => isStarted) ?? scenes[0];
  return scene?.story;
}

function storyAtDoor({ front }: Visitable, state: GameState, catalog: Catalog): string | undefined {
  const signs = visibleSigns(state, catalog).filter(({ spot }) => spot.area === front.area && spot.x === front.x && spot.z === front.z);
  const sign = signs.find(({ isFollowed }) => isFollowed) ?? signs[0];
  return sign?.kind === 'story' ? sign.story : undefined;
}

/**
 * Returns the question of a piece ready to unroll, or null when it is still closed or already open.
 */
export function interactWithRoll(piece: string, state: GameState, catalog: Catalog): Interaction | null {
  if (rollStatus(state, catalog, piece) !== 'ready') return null;
  return opening({ kind: 'unroll', piece, question: catalog.pieces[piece].readyLine ?? catalog.texts['roll-ready'] });
}

/**
 * Returns what the stories do with the thing the player opens, or null when no story needs it and it shows its usual sentence. The tap, the arrival, the approach button and Enter all come here.
 * A house or a shop answers for the resident whose sign is over it. A roll that is ready asks to be unrolled. For an object to take and a node to use, the panel shows the sentence of the step and the action goes to the story at once. A finale does not start from its leader: it starts from its sign and from the first node it uses.
 */
export function interact(visitable: Visitable, state: GameState, catalog: Catalog): Interaction | null {
  const { kind, id } = visitable;
  switch (kind) {
    case 'object':
    case 'node': {
      const scene = scenesInProgress(state, catalog).find(({ step }) => (step.kind === 'find' && step.object === id) || (step.kind === 'use' && step.node === id));
      if (!scene) {
        const start = kind === 'node' && finaleStarts(state, catalog).find(({ node }) => node === id);
        return start ? interactWithStory(start.story, state, catalog) : null;
      }
      if (!('line' in scene.step)) return null;
      const { chapter, step } = scene;
      return {
        panel: { kind: 'talk', title: chapter.title, lines: [step.line], action: null },
        action: step.kind === 'find' ? { type: 'take', object: id } : { type: 'use', node: id },
      };
    }
    case 'order':
      return interactWithStory(id, state, catalog);
    case 'resident':
    case 'place':
    case 'friend-house': {
      const story = kind === 'resident' ? storyOfResident(id, state, catalog) : storyAtDoor(visitable, state, catalog);
      return story === undefined ? null : interactWithStory(story, state, catalog);
    }
    case 'roll':
      return interactWithRoll(id, state, catalog);
    case 'next-roll':
    case 'fishing':
    case 'catches':
      return null;
  }
}

/**
 * Returns the area where the player goes by opening a thing that no story needs: the room of a place that can be entered, or the other end of a door or of the stairs. It is null for everything else.
 */
export function areaBehind({ kind, id, leadsTo }: Visitable, state: GameState, catalog: Catalog): string | null {
  if (leadsTo) return leadsTo;
  return kind === 'place' && canEnter(state, catalog, id) ? id : null;
}
