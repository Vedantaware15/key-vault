#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use fs2::FileExt;
use serde::{Deserialize, Serialize};
use std::{fs, io::{self, Write}, path::Path};
use tauri::{AppHandle, Manager};
use tauri_plugin_clipboard_manager::ClipboardExt;
use uuid::Uuid;
use zeroize::Zeroizing;

const SERVICE: &str = "com.vedant.keyvault.localprototype";

#[derive(Serialize, Deserialize)]
struct EntryMeta {
    id: String,
    provider: String,
    label: String,
}

fn use_vault<T>(app: &AppHandle, task: impl FnOnce(&Path, Vec<EntryMeta>) -> Result<T, String>) -> Result<T, String> {
    let dir = app.path().app_local_data_dir().map_err(|_| "Cannot locate local app data.")?;
    fs::create_dir_all(&dir).map_err(|_| "Cannot create the local vault directory.")?;
    let lock = fs::OpenOptions::new().read(true).write(true).create(true).truncate(false)
        .open(dir.join("vault.lock")).map_err(|_| "Cannot open the vault lock.")?;
    FileExt::try_lock_exclusive(&lock).map_err(|_| "The vault is busy. Try again.")?;
    let path = dir.join("entries.json");
    let entries = match fs::read(&path) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(|_| "The vault index is unreadable. It was not overwritten.")?,
        Err(e) if e.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(_) => return Err("Cannot read the vault index.".into()),
    };
    let result = task(&path, entries);
    drop(lock);
    result
}

fn write_index(path: &Path, entries: &[EntryMeta]) -> Result<(), String> {
    let fail = |_| "Could not save the vault index.".to_string();
    let parent = path.parent().ok_or("Invalid vault index path.")?;
    let mut file = tempfile::NamedTempFile::new_in(parent).map_err(fail)?;
    serde_json::to_writer(file.as_file_mut(), entries).map_err(|_| "Could not encode the vault index.")?;
    file.as_file_mut().flush().map_err(fail)?;
    file.as_file().sync_all().map_err(fail)?;
    file.persist(path).map_err(|_| "Could not replace the vault index.")?;
    Ok(())
}

fn credential(id: &str) -> Result<keyring::Entry, String> {
    Uuid::parse_str(id).map_err(|_| "Invalid entry identifier.")?;
    keyring::Entry::new(SERVICE, id).map_err(|_| "Could not access the OS credential store.")
        .map_err(str::to_string)
}

#[tauri::command]
fn list_keys(app: AppHandle) -> Result<Vec<EntryMeta>, String> {
    use_vault(&app, |_, entries| Ok(entries))
}

#[tauri::command]
fn save_key(app: AppHandle, provider: String, label: String, secret: String) -> Result<(), String> {
    let secret = Zeroizing::new(secret);
    let provider = provider.trim();
    let label = label.trim();
    if ![provider, label].into_iter().all(|v| !v.is_empty() && v.chars().count() <= 60 && !v.chars().any(char::is_control)) {
        return Err("Enter a provider and key name of up to 60 characters each.".into());
    }
    if secret.is_empty() || secret.len() > 1024 || secret.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("Enter a key up to 1,024 bytes with no whitespace.".into());
    }
    use_vault(&app, |path, mut entries| {
        let id = Uuid::new_v4().to_string();
        let native = credential(&id)?;
        entries.push(EntryMeta { id, provider: provider.into(), label: label.into() });
        native.set_password(&secret).map_err(|_| "The OS credential store did not save the key. Check that it is unlocked.")?;
        if let Err(error) = write_index(path, &entries) {
            if native.delete_credential().is_err() {
                return Err("The index was not saved and the credential could not be rolled back. Do not retry until the store is checked.".into());
            }
            return Err(error);
        }
        Ok(())
    })
}

#[tauri::command]
fn copy_key(app: AppHandle, id: String) -> Result<(), String> {
    use_vault(&app, |_, entries| {
        if !entries.iter().any(|e| e.id == id) {
            return Err("That entry was not found.".into());
        }
        let secret = Zeroizing::new(credential(&id)?.get_password()
            .map_err(|_| "Could not read this key from the OS credential store.")?);
        app.clipboard().write_text(secret.as_str()).map_err(|_| "Copy failed. Check clipboard access.")?;
        Ok(())
    })
}

#[tauri::command]
fn delete_key(app: AppHandle, id: String) -> Result<(), String> {
    use_vault(&app, |path, mut entries| {
        let index = entries.iter().position(|e| e.id == id).ok_or("That entry was not found.")?;
        match credential(&id)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => {}
            Err(_) => return Err("The key could not be removed from the OS credential store.".into()),
        }
        entries.remove(index);
        write_index(path, &entries).map_err(|_| "The secret was deleted, but its list entry remains. Retry removal to clear it.".into())
    })
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .invoke_handler(tauri::generate_handler![list_keys, save_key, copy_key, delete_key])
        .run(tauri::generate_context!())
        .expect("Key Vault could not launch");
}
