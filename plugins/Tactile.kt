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
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(Tactile(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

@Suppress("DEPRECATION")
class Tactile(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "EasyDebutTactile"

  @ReactMethod
  fun pulse(strength: Double, error: Boolean) {
    // Haptics are optional, including on tablets without a motor.
    try {
      val motor = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
      if (!motor.hasVibrator() || Settings.System.getInt(ctx.contentResolver, Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return
      val level = strength.toInt().coerceIn(0, 2)
      if (Build.VERSION.SDK_INT >= 26 && motor.hasAmplitudeControl()) {
        val amplitude = intArrayOf(70, 155, 255)[level]
        val effect = if (error) VibrationEffect.createWaveform(longArrayOf(24, 53, 24), intArrayOf(amplitude, 0, amplitude), -1)
                     else VibrationEffect.createOneShot(23, amplitude)
        motor.vibrate(effect)
      } else {
        val duration = longArrayOf(12, 24, 40)[level]
        if (error) motor.vibrate(longArrayOf(0, duration, 53, duration), -1)
        else motor.vibrate(duration)
      }
    } catch (_: RuntimeException) {
      // A vendor policy may forbid vibration.
    }
  }
}
