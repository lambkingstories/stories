package com.stories.lambking.savefile

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.util.Base64
import android.view.WindowManager
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.OutputStream

@InvokeArg
class SaveArgs {
  lateinit var name: String
  lateinit var mime: String
  lateinit var data: String
}

@InvokeArg
class BeginArgs {
  lateinit var name: String
  lateinit var mime: String
}

@InvokeArg
class PartArgs {
  lateinit var data: String
}

@InvokeArg
class FinishArgs {
  var keep: Boolean = true
}

@InvokeArg
class AwakeArgs {
  var on: Boolean = false
}

@TauriPlugin
class SaveFilePlugin(private val activity: Activity) : Plugin(activity) {
  // a big file that is written part by part: where it goes, and the open stream
  private var target: Uri? = null
  private var stream: OutputStream? = null

  /** Opens the system's "save to" dialog with the suggested file name. */
  @Command
  fun save(invoke: Invoke) {
    try {
      val args = invoke.parseArgs(SaveArgs::class.java)
      startActivityForResult(invoke, saveTo(args.name, args.mime), "saveResult")
    } catch (ex: Exception) {
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  private fun saveTo(name: String, mime: String): Intent {
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
    intent.addCategory(Intent.CATEGORY_OPENABLE)
    intent.type = mime
    intent.putExtra(Intent.EXTRA_TITLE, name)
    return intent
  }

  @ActivityCallback
  fun saveResult(invoke: Invoke, result: ActivityResult) {
    val uri = result.data?.data
    if (result.resultCode != Activity.RESULT_OK || uri == null) {
      answer(invoke, "cancelled")
      return
    }
    try {
      val args = invoke.parseArgs(SaveArgs::class.java)
      val out = open(uri)
      out.use { it.write(Base64.decode(args.data, Base64.DEFAULT)) }
      answer(invoke, "saved")
    } catch (ex: Exception) {
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  /** "wt" empties the file first: whoever saves over an older, bigger file must not keep the end of the old one. Not every place knows it. */
  private fun open(uri: Uri): OutputStream {
    val out = try {
      activity.contentResolver.openOutputStream(uri, "wt")
    } catch (ex: Exception) {
      activity.contentResolver.openOutputStream(uri, "w")
    }
    return out ?: throw IllegalStateException("The place cannot be written to.")
  }

  /** A big file (a film, the backup of all pictures): the same dialog, then the bytes come in parts (`part`) and `finish` closes the file. */
  @Command
  fun begin(invoke: Invoke) {
    try {
      val args = invoke.parseArgs(BeginArgs::class.java)
      startActivityForResult(invoke, saveTo(args.name, args.mime), "beginResult")
    } catch (ex: Exception) {
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  @ActivityCallback
  fun beginResult(invoke: Invoke, result: ActivityResult) {
    val uri = result.data?.data
    if (result.resultCode != Activity.RESULT_OK || uri == null) {
      answer(invoke, "cancelled")
      return
    }
    try {
      dropOpenFile()
      stream = open(uri)
      target = uri
      answer(invoke, "open")
    } catch (ex: Exception) {
      delete(uri)
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  @Command
  fun part(invoke: Invoke) {
    try {
      val args = invoke.parseArgs(PartArgs::class.java)
      val out = stream ?: throw IllegalStateException("No file is open.")
      out.write(Base64.decode(args.data, Base64.DEFAULT))
      answer(invoke, "open")
    } catch (ex: Exception) {
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  /** `keep`: the file is complete. Otherwise something went wrong and the half file is taken away again. */
  @Command
  fun finish(invoke: Invoke) {
    try {
      val args = invoke.parseArgs(FinishArgs::class.java)
      if (!args.keep) {
        dropOpenFile()
        answer(invoke, "cancelled")
        return
      }
      val out = stream ?: throw IllegalStateException("No file is open.")
      out.flush()
      out.close()
      stream = null
      target = null
      answer(invoke, "saved")
    } catch (ex: Exception) {
      // the file stays known, so that `finish` without `keep` can delete it
      invoke.reject(ex.message ?: "The file could not be saved.")
    }
  }

  private fun dropOpenFile() {
    try {
      stream?.close()
    } catch (ignored: Exception) {
      // it is deleted below
    }
    stream = null
    target?.let { delete(it) }
    target = null
  }

  private fun delete(uri: Uri) {
    try {
      DocumentsContract.deleteDocument(activity.contentResolver, uri)
    } catch (ignored: Exception) {
      // not every place allows it
    }
  }

  /** The screen stays on while a story is read aloud: a phone that locks itself stops the sound in the middle. */
  @Command
  fun keepAwake(invoke: Invoke) {
    try {
      val args = invoke.parseArgs(AwakeArgs::class.java)
      activity.runOnUiThread {
        if (args.on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }
      answer(invoke, if (args.on) "on" else "off")
    } catch (ex: Exception) {
      invoke.reject(ex.message ?: "The screen could not be kept on.")
    }
  }

  private fun answer(invoke: Invoke, status: String) {
    val ret = JSObject()
    ret.put("status", status)
    invoke.resolve(ret)
  }
}
