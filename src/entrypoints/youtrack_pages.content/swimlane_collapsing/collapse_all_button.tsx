import unfoldLessIcon from "@jetbrains/icons/unfold-less"
import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/controls-height"
import Icon, { Color } from "@jetbrains/ring-ui-built/components/icon/icon"
import Tooltip from "@jetbrains/ring-ui-built/components/tooltip/tooltip"

const NAME = "Collapse all swimlanes"

type CollapseAllButtonProps = {
  isPressed: boolean
  onPress: () => void
  tooltipRoot: Element
}

export function CollapseAllButton({
  isPressed,
  onPress,
  tooltipRoot
}: CollapseAllButtonProps) {
  return (
    <Tooltip
      className="toolbar-button"
      title={NAME}
      theme="inherit"
      popupProps={{ target: tooltipRoot, top: 0 }}>
      <Button
        height={ControlsHeight.S}
        active={isPressed}
        aria-label={NAME}
        aria-pressed={isPressed}
        onClick={onPress}>
        <Icon glyph={unfoldLessIcon} color={Color.GRAY} />
      </Button>
    </Tooltip>
  )
}
