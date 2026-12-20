package com.zipri.easydebut

import android.app.*
import android.content.*
import android.media.AudioAttributes
import android.media.SoundPool
import android.os.Build
import com.facebook.react.bridge.*
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class TrainingServices(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "TrainingServices"
  private val audio = SoundPool.Builder().setMaxStreams(4).setAudioAttributes(
    AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
  ).build()
  private val cues = mapOf("place" to R.raw.place, "take" to R.raw.take, "castle" to R.raw.castle,
    "miss" to R.raw.miss, "finish" to R.raw.finish).mapValues { audio.load(ctx, it.value, 1) }

  @ReactMethod fun play(name: String, volume: Double) {
    val gain = volume.toFloat().coerceIn(0f, 1f)
    cues[name]?.let { audio.play(it, gain, gain, 1, 0, 1f) }
  }
  override fun invalidate() {
    audio.release()
    super.invalidate()
  }

  @ReactMethod fun pickTime(minutes: Double, promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) { promise.resolve(null); return }
    activity.runOnUiThread {
      if (activity.isFinishing || activity.isDestroyed) { promise.resolve(null); return@runOnUiThread }
      val m = minutes.toInt()
      val picker = TimePickerDialog(activity, android.R.style.Theme_Material_Dialog_Alert,
        { _, h, minute -> promise.resolve(h * 60 + minute) }, m / 60, m % 60, true)
      picker.setOnCancelListener { promise.resolve(null) }
      picker.show()
    }
  }

  @ReactMethod fun reminders(enabled: Boolean, minutes: Double, todayDone: Boolean, promise: Promise) {
    try {
      val prefs = ctx.getSharedPreferences("daily", Context.MODE_PRIVATE)
      val edit = prefs.edit().putBoolean("enabled", enabled).putInt("minute", minutes.toInt())
      if (todayDone) edit.putString("last", DailyReminder.day())
      edit.apply()
      val manager = ctx.getSystemService(NotificationManager::class.java)
      if (!enabled || todayDone) manager.cancel(51)
      if (enabled && Build.VERSION.SDK_INT >= 26) {
        manager.createNotificationChannel(NotificationChannel("training", "Ежедневная тренировка", NotificationManager.IMPORTANCE_DEFAULT))
      }
      DailyReminder.schedule(ctx)
      val available = manager.areNotificationsEnabled() && (Build.VERSION.SDK_INT < 26 ||
        manager.getNotificationChannel("training")?.importance != NotificationManager.IMPORTANCE_NONE)
      promise.resolve(available)
    } catch (e: RuntimeException) { promise.reject("reminder", e) }
  }
}

class DailyReminder : BroadcastReceiver() {
  companion object {
    private const val ACTION = "com.zipri.easydebut.REMIND"
    fun day() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    fun schedule(ctx: Context) {
      val preferences = ctx.getSharedPreferences("daily", Context.MODE_PRIVATE)
      val alarm = ctx.getSystemService(AlarmManager::class.java)
      val request = PendingIntent.getBroadcast(ctx, 51, Intent(ctx, DailyReminder::class.java).setAction(ACTION),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      if (!preferences.getBoolean("enabled", false)) { alarm.cancel(request); return }
      val minute = preferences.getInt("minute", 1140)
      val now = System.currentTimeMillis()
      val next = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, minute / 60)
        set(Calendar.MINUTE, minute % 60)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (timeInMillis <= now || preferences.getString("last", "") == day() ||
            preferences.getString("sent", "") == day()) add(Calendar.DAY_OF_YEAR, 1)
      }
      // A daily practice nudge does not require the exact alarm permission.
      alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.timeInMillis, request)
    }
  }

  override fun onReceive(ctx: Context, intent: Intent) {
    val prefs = ctx.getSharedPreferences("daily", Context.MODE_PRIVATE)
    if (!prefs.getBoolean("enabled", false)) return
    try {
      val today = day()
      val now = Calendar.getInstance()
      if (intent.action != ACTION || prefs.getString("last", "") == today || prefs.getString("sent","") == today ||
          now.get(Calendar.HOUR_OF_DAY)*60 + now.get(Calendar.MINUTE) < prefs.getInt("minute",1140)) return
      val manager = ctx.getSystemService(NotificationManager::class.java)
      if (!manager.areNotificationsEnabled()) return
      val open = PendingIntent.getActivity(ctx, 51, Intent(ctx, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      @Suppress("DEPRECATION")
      val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx,"training") else Notification.Builder(ctx)
      manager.notify(51,builder.setSmallIcon(R.drawable.ic_reminder).setContentTitle("Время для шахмат")
        .setContentText("Повтори один вариант, чтобы продолжить серию.").setContentIntent(open).setAutoCancel(true).build())
      prefs.edit().putString("sent",today).apply()
    } catch (_: SecurityException) {
      // Notifications may have been disabled by the user.
    } finally { schedule(ctx) }
  }
}
