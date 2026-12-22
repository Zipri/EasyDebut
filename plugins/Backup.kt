package com.zipri.easydebut

import android.app.Activity
import android.content.Intent
import com.facebook.react.bridge.*
import java.io.ByteArrayOutputStream
import kotlin.concurrent.thread

// Only the URI selected by the user is accessible. Never retain a URI permission.
class Backup(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "EasyDebutBackup"
  private val readCode = 4381
  private val writeCode = 4382
  private data class Request(val code: Int, val json: String?, val promise: Promise)
  private var pending: Request? = null

  private val listener = object : BaseActivityEventListener() {
    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
      val request = pending ?: return
      if (requestCode != request.code) return
      pending = null
      val uri = data?.data
      if (resultCode != Activity.RESULT_OK || uri == null) {
        request.promise.resolve(null)
        return
      }
      thread(name = "EasyDebutBackup") {
        try {
          val resolver = ctx.contentResolver
          if (request.json != null) {
            requireNotNull(resolver.openOutputStream(uri, "wt")).use {
              it.write(request.json.toByteArray(Charsets.UTF_8))
            }
            request.promise.resolve(true)
          } else {
            val bytes = ByteArrayOutputStream()
            requireNotNull(resolver.openInputStream(uri)).use { input ->
              val buffer = ByteArray(8192)
              while (true) {
                val n = input.read(buffer)
                if (n < 0) break
                require(bytes.size() + n <= 16 * 1024 * 1024)
                bytes.write(buffer, 0, n)
              }
            }
            request.promise.resolve(bytes.toString("UTF-8"))
          }
        } catch (e: Exception) {
          request.promise.reject("FILE_IO", e)
        }
      }
    }
  }

  init { ctx.addActivityEventListener(listener) }

  @Suppress("DEPRECATION")
  private fun launch(intent: Intent, request: Request) {
    ctx.runOnUiQueueThread {
      if (pending != null) {
        request.promise.reject("BUSY", "Picker already open")
        return@runOnUiQueueThread
      }
      pending = request
      try {
        intent.addCategory(Intent.CATEGORY_OPENABLE)
        requireNotNull(ctx.currentActivity).startActivityForResult(intent, request.code)
      } catch (e: Exception) {
        pending = null
        request.promise.reject("PICKER", e)
      }
    }
  }

  @ReactMethod fun save(name: String, json: String, promise: Promise) {
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
    intent.putExtra(Intent.EXTRA_TITLE, name)
    launch(intent, Request(writeCode, json, promise))
  }

  @ReactMethod fun pick(promise: Promise) {
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
    intent.putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/json", "text/plain", "application/octet-stream"))
    launch(intent, Request(readCode, null, promise))
  }

  override fun invalidate() {
    ctx.removeActivityEventListener(listener)
    pending = null
    super.invalidate()
  }
}
