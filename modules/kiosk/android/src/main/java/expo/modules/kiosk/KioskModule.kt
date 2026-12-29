package expo.modules.kiosk

import android.app.ActivityManager
import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Modo quiosque do tablet: fixa o app na tela (screen pinning / lock task).
 * Sem device owner o Android pede confirmação e permite sair pelo gesto do sistema
 * (com PIN, se "Pedir PIN para liberar" estiver ativo nas configurações).
 */
class KioskModule : Module() {
  private fun lockState(): Int {
    val ctx = appContext.reactContext ?: return ActivityManager.LOCK_TASK_MODE_NONE
    val am = ctx.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
      ?: return ActivityManager.LOCK_TASK_MODE_NONE
    return am.lockTaskModeState
  }

  override fun definition() = ModuleDefinition {
    Name("Kiosk")

    Function("isActive") {
      lockState() != ActivityManager.LOCK_TASK_MODE_NONE
    }

    Function("start") {
      val activity = appContext.currentActivity ?: return@Function false
      if (lockState() != ActivityManager.LOCK_TASK_MODE_NONE) return@Function true
      activity.runOnUiThread {
        try { activity.startLockTask() } catch (_: Exception) {}
      }
      true
    }

    Function("stop") {
      val activity = appContext.currentActivity ?: return@Function false
      if (lockState() == ActivityManager.LOCK_TASK_MODE_NONE) return@Function true
      activity.runOnUiThread {
        try { activity.stopLockTask() } catch (_: Exception) {}
      }
      true
    }
  }
}
