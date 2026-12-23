package com.zipri.easydebut

import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.*
import java.io.File
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import javax.net.ssl.HttpsURLConnection

class UpdateFileProvider : FileProvider()

@Suppress("DEPRECATION")
class Updates(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "EasyDebutUpdates"
  private val worker = Executors.newSingleThreadExecutor()
  private val folder = File(ctx.cacheDir, "updates")
  private val apk = File(folder, "EasyDebut.apk")
  private val repo = "https://github.com/Zipri/EasyDebut/releases/download/"
  @Volatile private var percent = 0

  @ReactMethod fun progress(promise: Promise) = promise.resolve(percent)

  private fun validateArguments(version: String, code: Int, bytes: Int, sha: String) {
    require(version.matches(Regex("""[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}""")))
    require(code > BuildConfig.VERSION_CODE && bytes in 1..134217728)
    require(sha.matches(Regex("[a-f0-9]{64}")))
  }

  private fun verify(file: File, version: String, code: Int, bytes: Int, sha: String) {
    require(file.length() == bytes.toLong())
    val digest = MessageDigest.getInstance("SHA-256")
    file.inputStream().buffered().use { input ->
      val buffer = ByteArray(65536)
      while (true) {
        val n = input.read(buffer)
        if (n < 0) break
        digest.update(buffer, 0, n)
      }
    }
    require(digest.digest().joinToString("") { "%02x".format(it) } == sha)
    val pm = ctx.packageManager
    val flags = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
    val info = requireNotNull(pm.getPackageArchiveInfo(file.absolutePath, flags))
    val installed = pm.getPackageInfo(ctx.packageName, flags)
    val archiveCode = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
    require(info.packageName == ctx.packageName && archiveCode == code.toLong() && info.versionName == version)
    fun signatures(p: PackageInfo) = if (Build.VERSION.SDK_INT >= 28)
      p.signingInfo?.apkContentsSigners else p.signatures
    val local = requireNotNull(signatures(installed)).toSet()
    require(local.isNotEmpty() && local == signatures(info)?.toSet())
  }

  private fun download(version: String, bytes: Int, out: File) {
    var url = URL(repo + "v" + version + "/EasyDebut.apk")
    repeat(5) {
      require(url.protocol == "https" && url.port in listOf(-1, 443) &&
        (url.host == "github.com" || url.host.endsWith(".githubusercontent.com")))
      val conn = url.openConnection() as HttpsURLConnection
      try {
        conn.instanceFollowRedirects = false
        conn.connectTimeout = 15000
        conn.readTimeout = 25000
        conn.setRequestProperty("Accept-Encoding", "identity")
        val status = conn.responseCode
        if (status in listOf(301, 302, 303, 307, 308)) {
          url = URL(url, requireNotNull(conn.getHeaderField("Location")))
          return@repeat
        }
        check(status == 200)
        var received = 0
        conn.inputStream.use { input ->
          out.outputStream().buffered().use { target ->
            val buffer = ByteArray(65536)
            while (true) {
              check(!Thread.currentThread().isInterrupted)
              val n = input.read(buffer)
              if (n < 0) break
              received += n
              require(received <= bytes)
              target.write(buffer, 0, n)
              percent = (received.toLong() * 100 / bytes).toInt().coerceAtMost(99)
            }
          }
        }
        require(received == bytes)
        return
      } finally {
        conn.disconnect()
      }
    }
    error("Too many redirects")
  }

  @ReactMethod fun prepare(version: String, code: Int, bytes: Int, sha: String, promise: Promise) {
    percent = 0
    worker.execute {
      val partial = File(folder, "download.part.apk")
      try {
        validateArguments(version, code, bytes, sha)
        folder.mkdirs()
        if (!apk.isFile || runCatching { verify(apk, version, code, bytes, sha) }.isFailure) {
          apk.delete()
          download(version, bytes, partial)
          verify(partial, version, code, bytes, sha)
          check(partial.renameTo(apk))
        }
        percent = 100
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject(if (e is IllegalArgumentException) "INVALID_APK" else "DOWNLOAD", "Update unavailable")
      } finally {
        partial.delete()
      }
    }
  }

  @ReactMethod fun install(version: String, code: Int, bytes: Int, sha: String, promise: Promise) {
    worker.execute {
      try {
        validateArguments(version, code, bytes, sha)
        verify(apk, version, code, bytes, sha)
      } catch (e: Exception) {
        apk.delete()
        promise.reject("INVALID_APK", "Invalid package")
        return@execute
      }
      ctx.runOnUiQueueThread {
        try {
          val activity = requireNotNull(ctx.currentActivity)
          check(!activity.isFinishing && !activity.isDestroyed)
          if (Build.VERSION.SDK_INT >= 26 && !ctx.packageManager.canRequestPackageInstalls()) {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
              Uri.parse("package:" + ctx.packageName)))
            promise.resolve("permission")
          } else {
            val uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".updates", apk)
            val intent = Intent(Intent.ACTION_VIEW)
              .setDataAndType(uri, "application/vnd.android.package-archive")
              .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            activity.startActivity(intent)
            promise.resolve("opened")
          }
        } catch (e: Exception) {
          promise.reject("INSTALL", "Cannot start installer")
        }
      }
    }
  }

  override fun invalidate() {
    worker.shutdownNow()
    super.invalidate()
  }
}
