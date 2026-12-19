declare module 'virtual:movekit-clips' {
  export interface MoveKitClip {
    id: string;
    name: string;
    aliases: string[];
    primaryMuscles: string[];
    secondaryMuscles: string[];
    equipment: string[];
    movementPattern: string[];
    difficulty: string | null;
    description: string;
    instructions: string[];
    commonMistakes: string[];
    video: string;
    poster: string | null;
  }
  export const clips: MoveKitClip[];
}
