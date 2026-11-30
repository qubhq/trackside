import { createContext } from "react"

import { FeatureSwitches } from "~/utils/features/feature_switches"

export const FeatureSwitchesContext = createContext(new FeatureSwitches())
