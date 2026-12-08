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
    title: "Get Paati's order from Mission Control",
    hint: "Press E at the Research Station, or talk to the robot near the start.",
    place: "research",
    dialogue:
      "Mission Control: Welcome, astronaut. Paati is making tomato curry and needs curry leaves, tomatoes and green chillies. The Greenhouse has grown them. Collect them and bring them to her kitchen.",
  },
  {
    id: "harvest",
    title: "Harvest ingredients in the Greenhouse",
    hint: "Find the 3 glowing ingredients around the Greenhouse and press E next to each.",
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
      "Paati: Ah, my dear, just in time! Curry leaves, tomatoes and green chillies. Perfect. Come, let us cook something that tastes like home.",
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
      mission: "Cook Paati's tomato curry",
      hint: "Press E at Paati's Kitchen to start cooking.",
      rewards: [],
    };
  }

  if (isPlace(placeName, step.place)) {
    const nextStep = stepIndex + 1;
    const next = MISSION_STEPS[nextStep];
    return {
      nextStep,
      message: step.dialogue,
      mission: next ? next.title : "Cook Paati's tomato curry",
      hint: next
        ? next.hint
        : "Press E at Paati's Kitchen to start cooking.",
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
