const COMMANDS: &[&str] = &["save", "begin", "part", "finish", "keep_awake"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).android_path("android").build();
}
