import babel from "@rolldown/plugin-babel"
import { reactCompilerPreset } from "@vitejs/plugin-react"

export function reactCompiler() {
  return babel({ presets: [reactCompilerPreset()] })
}
