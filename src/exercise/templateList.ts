import { BUILDING_STRENGTH } from './buildingStrength.ts'
import { GETTING_STARTED } from './gettingStarted.ts'
import { RELAXATION } from './relaxation.ts'
import { SORE_KNEE } from './soreKnee.ts'
import { BODYWEIGHT_OVER_50 } from './starter.ts'
import type { Template } from './types.ts'

/** Every ready-made plan, in the order the Templates page shows them. */
export const TEMPLATES: Template[] = [GETTING_STARTED, BODYWEIGHT_OVER_50, BUILDING_STRENGTH, SORE_KNEE, RELAXATION]
