fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new()
                .commands(&["list_keys", "save_key", "copy_key", "delete_key"]),
        ),
    )
    .expect("failed to configure Tauri command permissions");
}
