import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'
export default class MainAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    stage.getMainWindowSync().setWindowLayoutFullScreen(false)
    stage.loadContent('pages/Home')
  }
}
