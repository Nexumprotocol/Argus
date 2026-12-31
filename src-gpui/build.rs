#[path = "../build-support/app-resource.rs"]
mod app_resource;
#[path = "../build-support/build-version.rs"]
mod build_version;
#[path = "../build-support/packed-text.rs"]
mod packed_text;
#[path = "../build-support/windows-runtime.rs"]
mod windows_runtime;

fn main() {
    configure_theme();
    windows_runtime::configure();
    for language in packed_text::LANGUAGES {
        packed_text::file(&format!("changelog/{language}.md"));
    }
    packed_text::file("LICENSE");
    packed_text::file("THIRD-PARTY-NOTICES.txt");
    let version = build_version::detect();
    println!("cargo:rustc-env=ARGUS_VERSION={}", version.full);
    println!("cargo:rustc-env=ARGUS_BUILD_NUMBER={}", version.build);
    app_resource::configure(&app_resource::Program {
        bin: "argus",
        description: None,
        icon: true,
        version: &version.full,
        build: version.build,
    });
    let out = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    println!("cargo:rerun-if-env-changed=ARGUS_BUILD_ASSETS");
    let assets = std::env::var_os("ARGUS_BUILD_ASSETS")
        .map(std::path::PathBuf::from)
        .or_else(|| {
            (std::env::var("PROFILE").as_deref() == Ok("release")).then(|| {
                // The helpers are next to Cargo's `build` directory. How deep
                // OUT_DIR lies below it depends on the Cargo version
                // (`build/<package>-<hash>/out`, `build/<package>/<hash>/out`
                // since 1.100).
                out.ancestors()
                    .find(|path| path.file_name().is_some_and(|name| name == "build"))
                    .and_then(std::path::Path::parent)
                    .expect("Cargo profile directory")
                    .to_owned()
            })
        });
    let code = if let Some(path) = assets {
        let launcher = path.join("argus-taskmgr-launcher.exe");
        let recover = path.join("argus-taskmgr-recover.exe");
        assert!(
            launcher.is_file() && recover.is_file(),
            "task manager helpers must be built first"
        );
        println!("cargo:rerun-if-changed={}", launcher.display());
        println!("cargo:rerun-if-changed={}", recover.display());
        format!(
            "const ASSETS: Option<(&[u8], &[u8])> = Some((include_bytes!({:?}), include_bytes!({:?})));",
            launcher, recover
        )
    } else {
        "const ASSETS: Option<(&[u8], &[u8])> = None;".into()
    };
    std::fs::write(out.join("taskmgr-assets.rs"), code).unwrap();
}

/// Presets are trusted, compiled resources, not runtime plugin paths.
fn configure_theme() {
    println!("cargo:rerun-if-env-changed=ARGUS_THEME_PRESET");
    let preset = std::env::var("ARGUS_THEME_PRESET").unwrap_or_else(|error| match error {
        std::env::VarError::NotPresent => "default".into(),
        std::env::VarError::NotUnicode(_) => panic!("ARGUS_THEME_PRESET must be Unicode"),
    });
    let relative = match preset.as_str() {
        "default" => "../resources/theme.json",
        "cupertino" => "../resources/themes/cupertino.json",
        "cypherpunk" => "../resources/themes/cypherpunk.json",
        _ => panic!("ARGUS_THEME_PRESET must be default, cupertino, or cypherpunk"),
    };
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join(relative);
    println!("cargo:rerun-if-changed={}", path.display());
    println!("cargo:rustc-env=ARGUS_THEME_FILE={}", path.display());
}
