package com.zipri.easydebut

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class TactilePackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(Tactile(context), TrainingServices(context), Backup(context), Updates(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

@Suppress("DEPRECATION")
class Tactile(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "EasyDebutTactile"

  @ReactMethod
  fun pulse(ms: Double, power: Double, repeats: Double, gap: Double) {
    // Haptics are optional, including on tablets without a motor.
    try {
      val motor = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
      if (!motor.hasVibrator() || Settings.System.getInt(ctx.contentResolver, Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return
      val duration = ms.toLong().coerceIn(1, 60)
      val amplitude = power.toInt().coerceIn(1, 255)
      val count = repeats.toInt().coerceIn(1, 7)
      val pause = gap.toLong().coerceIn(1, 80)
      val timings = LongArray(count * 2) { if (it == 0) 0 else if (it % 2 == 0) pause else duration }
      if (Build.VERSION.SDK_INT >= 26 && motor.hasAmplitudeControl()) {
        val effect = if (count == 1) VibrationEffect.createOneShot(duration, amplitude)
                     else VibrationEffect.createWaveform(timings, IntArray(timings.size) { if (it % 2 == 0) 0 else amplitude }, -1)
        motor.vibrate(effect)
      } else {
        if (count == 1) motor.vibrate(duration) else motor.vibrate(timings, -1)
      }
    } catch (_: RuntimeException) {
      // A vendor policy may forbid vibration.
    }
  }
}
