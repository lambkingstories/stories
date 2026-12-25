//! "Save as PDF" on Android: the web view ignores `<a download>` and has no share sheet, so the system's
//! "save to" dialog is opened and the bytes are written to the place the person picks. No permission is needed.
//! The same small plugin keeps the screen on while a story is read aloud (`keep_awake`).

use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "com.stories.lambking.savefile";

#[cfg(target_os = "android")]
struct Handle<R: Runtime>(tauri::plugin::PluginHandle<R>);

/// Hands a call on to the Kotlin class; on every other system it only says that it is not there.
fn call<R: Runtime>(app: tauri::AppHandle<R>, command: &str, args: serde_json::Value) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        let handle = app.state::<Handle<R>>();
        return handle.0.run_mobile_plugin(command, args).map_err(|e| e.to_string());
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (app, command, args);
        Err("this is only available on Android".into())
    }
}

/// `data` is the file as base64. Resolves `{ "status": "saved" | "cancelled" }`.
#[tauri::command]
async fn save<R: Runtime>(app: tauri::AppHandle<R>, name: String, mime: String, data: String) -> Result<serde_json::Value, String> {
    call(app, "save", serde_json::json!({ "name": name, "mime": mime, "data": data }))
}

/// A big file: opens the dialog. Resolves `{ "status": "open" | "cancelled" }`; the bytes follow with `part`, `finish` closes the file.
#[tauri::command]
async fn begin<R: Runtime>(app: tauri::AppHandle<R>, name: String, mime: String) -> Result<serde_json::Value, String> {
    call(app, "begin", serde_json::json!({ "name": name, "mime": mime }))
}

/// The next bytes of the open file, as base64.
#[tauri::command]
async fn part<R: Runtime>(app: tauri::AppHandle<R>, data: String) -> Result<serde_json::Value, String> {
    call(app, "part", serde_json::json!({ "data": data }))
}

/// Closes the open file; without `keep` it is deleted again.
#[tauri::command]
async fn finish<R: Runtime>(app: tauri::AppHandle<R>, keep: bool) -> Result<serde_json::Value, String> {
    call(app, "finish", serde_json::json!({ "keep": keep }))
}

/// Keeps the screen on, or lets it go dark again.
#[tauri::command]
async fn keep_awake<R: Runtime>(app: tauri::AppHandle<R>, on: bool) -> Result<serde_json::Value, String> {
    call(app, "keepAwake", serde_json::json!({ "on": on }))
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::<R, ()>::new("save-file")
        .invoke_handler(tauri::generate_handler![save, begin, part, finish, keep_awake])
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            {
                use tauri::Manager;
                let handle = _api.register_android_plugin(PLUGIN_IDENTIFIER, "SaveFilePlugin")?;
                _app.manage(Handle(handle));
            }
            Ok(())
        })
        .build()
}
