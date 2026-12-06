export type MissionStep = {
  id: string;
  title: string;
  hint: string;
  place: "research" | "greenhouse" | "kitchen";
  dialogue: string;
  rewards?: string[];
};

export const MISSION_STEPS: MissionStep[] = [
  {
    id: "briefing",
    title: "Report to the Research Station",
    hint: "Walk to the Research Station and press E.",
    place: "research",
    dialogue:
      "Mission Control: Welcome, astronaut. Paati's recipe needs fresh ingredients, and the Greenhouse has grown them. Head there next.",
  },
  {
    id: "harvest",
    title: "Harvest ingredients in the Greenhouse",
    hint: "Walk to the Greenhouse and press E.",
    place: "greenhouse",
    dialogue:
      "You harvested curry leaves, tomatoes and green chillies. Paati will be so happy. Take them to her kitchen.",
    rewards: ["Curry leaves", "Tomatoes", "Green chillies"],
  },
  {
    id: "deliver",
    title: "Bring the ingredients to Paati's Kitchen",
    hint: "Walk to Paati's Kitchen and press E.",
    place: "kitchen",
    dialogue:
      "Paati: Ah, my dear, just in time! Let us cook something that tastes like home.",
  },
];

export type InteractionResult = {
  nextStep: number;
  message: string;
  mission: string;
  hint: string;
  rewards: string[];
};

function isPlace(name: string, place: MissionStep["place"]) {
  return name.toLowerCase().includes(place);
}

export function resolveInteraction(
  stepIndex: number,
  placeName: string,
  description: string
): InteractionResult {
  const step = MISSION_STEPS[stepIndex];

  if (!step) {
    return {
      nextStep: stepIndex,
      message: description,
      mission: "All missions complete",
      hint: "Cooking is coming in the next update.",
      rewards: [],
    };
  }

  if (isPlace(placeName, step.place)) {
    const nextStep = stepIndex + 1;
    const next = MISSION_STEPS[nextStep];
    return {
      nextStep,
      message: step.dialogue,
      mission: next ? next.title : "All missions complete",
      hint: next
        ? next.hint
        : "Paati's kitchen is ready. Cooking is coming in the next update.",
      rewards: step.rewards ?? [],
    };
  }

  return {
    nextStep: stepIndex,
    message: `${description} (Objective: ${step.title})`,
    mission: step.title,
    hint: step.hint,
    rewards: [],
  };
}
