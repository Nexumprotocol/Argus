//! Opens only the Windows system copy of the Services console.
use std::ffi::OsString;
use std::io;
use std::os::windows::ffi::OsStringExt;
use std::path::{Path, PathBuf};
use std::process::Command;

use windows::Win32::System::SystemInformation::GetSystemDirectoryW;

pub(crate) fn open() -> io::Result<()> {
    let system = system_directory()?;
    command(&system).spawn().map(|_| ())
}

fn system_directory() -> io::Result<PathBuf> {
    let mut buffer = [0u16; 1024];
    let length = unsafe { GetSystemDirectoryW(Some(&mut buffer)) } as usize;
    if length == 0 {
        return Err(io::Error::last_os_error());
    }
    if length >= buffer.len() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "system directory exceeds the path buffer",
        ));
    }
    let path = PathBuf::from(OsString::from_wide(&buffer[..length]));
    if !path.is_absolute() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "system directory is not absolute",
        ));
    }
    Ok(path)
}

fn command(system: &Path) -> Command {
    // A portable app directory must not supply mmc.exe or services.msc.
    // Preserve the caller's privilege context, but never search for either
    // file or inherit an untrusted working directory.
    let mut command = Command::new(system.join("mmc.exe"));
    command.arg(system.join("services.msc")).current_dir(system);
    command
}

#[cfg(test)]
mod tests {
    use super::{command, system_directory};
    use std::path::Path;

    #[test]
    fn executable_console_and_working_directory_use_the_system_directory() {
        let system = system_directory().unwrap();
        let command = command(&system);
        assert!(system.is_absolute());
        assert_eq!(command.get_program(), system.join("mmc.exe").as_os_str());
        assert_eq!(
            command.get_args().collect::<Vec<_>>(),
            vec![system.join("services.msc").as_os_str()]
        );
        assert_eq!(command.get_current_dir(), Some(system.as_path()));
    }

    #[test]
    fn paths_with_spaces_and_unicode_remain_separate_command_arguments() {
        let system = Path::new(r"C:\Windows Test\系统\System32");
        let command = command(system);
        assert_eq!(command.get_program(), system.join("mmc.exe").as_os_str());
        assert_eq!(
            command.get_args().collect::<Vec<_>>(),
            vec![system.join("services.msc").as_os_str()]
        );
        assert_eq!(command.get_current_dir(), Some(system));
    }
}
