//! Reads installer preference for "drop CSV on shortcut" behavior.
//! Registry path must match NSIS `MANUFACTURER` + `PRODUCTNAME` (see tauri.conf.json `identifier` + `productName`).

#[cfg(windows)]
pub fn read_from_registry() -> String {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    const SUBKEY: &str = r"Software\csvtoexcel\Csv to Excel";
    const VALUE_NAME: &str = "DropLaunchMode";

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let Ok(key) = hkcu.open_subkey(SUBKEY) else {
        return "openExcel".to_string();
    };
    let Ok(raw) = key.get_value::<String, _>(VALUE_NAME) else {
        return "openExcel".to_string();
    };
    match raw.trim() {
        "openConverter" => "openConverter".to_string(),
        _ => "openExcel".to_string(),
    }
}

#[cfg(not(windows))]
pub fn read_from_registry() -> String {
    "openExcel".to_string()
}
