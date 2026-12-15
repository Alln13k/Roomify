//! Exécute des opérations bornées sans interpréteur de commandes.
use std::{path::Path, process::Stdio, time::Duration};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    process::Command,
};

#[derive(Debug, thiserror::Error)]
pub enum ProcessError {
    #[error("Impossible de démarrer l'outil")]
    Start,
    #[error("L'outil n'a pas répondu à temps")]
    Timeout,
    #[error("La sortie de l'outil dépasse la limite")]
    OutputLimit,
    #[error("La communication avec l'outil a échoué")]
    Io,
    #[error("Opération annulée")]
    Cancelled,
}
#[derive(Debug)]
pub struct ProcessOutput {
    pub success: bool,
    pub code: Option<i32>,
    pub stdout: Vec<u8>,
    pub stderr: Vec<u8>,
}
const OUTPUT_LIMIT: u64 = 64 * 1024;
async fn bounded<R: tokio::io::AsyncRead + Unpin>(reader: R) -> Result<Vec<u8>, ProcessError> {
    let mut buffer = Vec::new();
    reader
        .take(OUTPUT_LIMIT + 1)
        .read_to_end(&mut buffer)
        .await
        .map_err(|_| ProcessError::Io)?;
    if buffer.len() as u64 > OUTPUT_LIMIT {
        return Err(ProcessError::OutputLimit);
    }
    Ok(buffer)
}
/// Ne journalise pas les arguments, l'entrée ou les sorties qui peuvent contenir des secrets.
pub async fn run(
    executable: &Path,
    args: &[&str],
    env: &[(&str, &std::ffi::OsStr)],
    input: Option<&[u8]>,
    timeout: Duration,
) -> Result<ProcessOutput, ProcessError> {
    run_inner(executable, args, env, input, timeout, None).await
}
pub async fn run_cancellable(
    executable: &Path,
    args: &[&str],
    env: &[(&str, &std::ffi::OsStr)],
    input: Option<&[u8]>,
    timeout: Duration,
    cancel: tokio::sync::watch::Receiver<bool>,
) -> Result<ProcessOutput, ProcessError> {
    run_inner(executable, args, env, input, timeout, Some(cancel)).await
}
async fn run_inner(
    executable: &Path,
    args: &[&str],
    env: &[(&str, &std::ffi::OsStr)],
    input: Option<&[u8]>,
    timeout: Duration,
    mut cancel: Option<tokio::sync::watch::Receiver<bool>>,
) -> Result<ProcessOutput, ProcessError> {
    let mut command = Command::new(executable);
    command
        .args(args)
        .env_clear()
        .envs(env.iter().copied())
        .stdin(if input.is_some() {
            Stdio::piped()
        } else {
            Stdio::null()
        })
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    #[cfg(windows)]
    command.creation_flags(0x08000000);
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    command.process_group(0);
    let mut child = command.spawn().map_err(|_| ProcessError::Start)?;
    #[cfg(any(windows, target_os = "macos", target_os = "linux"))]
    let _registration = owned::track(&child).ok_or(ProcessError::Start)?;
    let stdout = child.stdout.take().ok_or(ProcessError::Io)?;
    let stderr = child.stderr.take().ok_or(ProcessError::Io)?;
    let mut stdin = child.stdin.take();
    let operation = async {
        let write = async {
            if let (Some(mut pipe), Some(bytes)) = (stdin.take(), input) {
                pipe.write_all(bytes).await.map_err(|_| ProcessError::Io)?;
                pipe.shutdown().await.map_err(|_| ProcessError::Io)?;
            }
            Ok::<_, ProcessError>(())
        };
        let (output, errors, _, status) =
            tokio::try_join!(bounded(stdout), bounded(stderr), write, async {
                child.wait().await.map_err(|_| ProcessError::Io)
            })?;
        Ok(ProcessOutput {
            success: status.success(),
            code: status.code(),
            stdout: output,
            stderr: errors,
        })
    };
    let result = tokio::select! {
        result=tokio::time::timeout(timeout,operation)=>result.map_err(|_|ProcessError::Timeout).and_then(|r|r),
        _=async { if let Some(receiver)=cancel.as_mut(){if !*receiver.borrow(){let _=receiver.changed().await;}}else{std::future::pending::<()>().await} } => Err(ProcessError::Cancelled),
    };
    match result {
        Ok(output) => Ok(output),
        Err(error) => {
            let _ = child.kill().await;
            let _ = child.wait().await;
            Err(error)
        }
    }
}
#[cfg(all(test, unix))]
mod tests {
    use super::*;
    #[tokio::test]
    async fn terminates_after_timeout() {
        let result = run(
            Path::new("/bin/sleep"),
            &["10"],
            &[],
            None,
            Duration::from_millis(50),
        )
        .await;
        assert!(matches!(result, Err(ProcessError::Timeout)));
    }
    #[tokio::test]
    async fn limits_output() {
        let result = run(
            Path::new("/usr/bin/yes"),
            &[],
            &[],
            None,
            Duration::from_secs(2),
        )
        .await;
        assert!(matches!(result, Err(ProcessError::OutputLimit)));
    }
    #[tokio::test]
    async fn supplies_only_explicit_environment() {
        let output = run(
            Path::new("/usr/bin/env"),
            &[],
            &[("ROOMIFY_ACCOUNT", std::ffi::OsStr::new("account-a"))],
            None,
            Duration::from_secs(2),
        )
        .await
        .expect("process executes");
        assert!(output.success);
        assert_eq!(output.stdout, b"ROOMIFY_ACCOUNT=account-a\n");
        assert!(output.stderr.is_empty());
    }
    #[tokio::test]
    async fn concurrent_processes_receive_separate_environments() {
        let env_a = [("ACCOUNT_HOME", std::ffi::OsStr::new("/account/a"))];
        let env_b = [("ACCOUNT_HOME", std::ffi::OsStr::new("/account/b"))];
        let first = run(
            Path::new("/usr/bin/env"),
            &[],
            &env_a,
            None,
            Duration::from_secs(2),
        );
        let second = run(
            Path::new("/usr/bin/env"),
            &[],
            &env_b,
            None,
            Duration::from_secs(2),
        );
        let (a, b) = tokio::join!(first, second);
        assert_eq!(
            a.expect("first process").stdout,
            b"ACCOUNT_HOME=/account/a\n"
        );
        assert_eq!(
            b.expect("second process").stdout,
            b"ACCOUNT_HOME=/account/b\n"
        );
    }
}

#[cfg(all(test, windows))]
mod windows_tests {
    use super::*;
    use std::{ffi::OsStr, path::PathBuf};

    #[tokio::test]
    async fn concurrent_processes_receive_distinct_account_environments() -> anyhow::Result<()> {
        let system_root =
            std::env::var_os("SystemRoot").ok_or_else(|| anyhow::anyhow!("SystemRoot absent"))?;
        let executable = PathBuf::from(&system_root).join("System32").join("cmd.exe");
        let first_env = [
            ("SystemRoot", system_root.as_os_str()),
            ("ROOMIFY_ACCOUNT", OsStr::new("account-a")),
        ];
        let second_env = [
            ("SystemRoot", system_root.as_os_str()),
            ("ROOMIFY_ACCOUNT", OsStr::new("account-b")),
        ];
        let args = ["/D", "/C", "echo %ROOMIFY_ACCOUNT%"];
        let (first, second) = tokio::join!(
            run(
                &executable,
                &args,
                &first_env,
                None,
                Duration::from_secs(10)
            ),
            run(
                &executable,
                &args,
                &second_env,
                None,
                Duration::from_secs(10)
            )
        );
        assert_eq!(String::from_utf8(first?.stdout)?.trim(), "account-a");
        assert_eq!(String::from_utf8(second?.stdout)?.trim(), "account-b");
        Ok(())
    }
}

#[cfg(windows)]
pub mod owned {
    use std::{
        os::windows::io::{AsRawHandle, BorrowedHandle, OwnedHandle, RawHandle},
        sync::Mutex,
    };
    // Un handle dupliqué reste attaché à son processus, même si Windows réutilise le PID.
    static CHILDREN: Mutex<Option<Vec<OwnedHandle>>> = Mutex::new(Some(Vec::new()));
    pub struct Registration(usize);
    impl Drop for Registration {
        fn drop(&mut self) {
            if let Ok(mut guard) = CHILDREN.lock() {
                if let Some(list) = guard.as_mut() {
                    list.retain(|h| h.as_raw_handle() as usize != self.0);
                }
            }
        }
    }
    pub fn track(child: &tokio::process::Child) -> Option<Registration> {
        let mut guard = CHILDREN.lock().ok()?;
        let list = guard.as_mut()?;
        let raw = child.raw_handle()?;
        // SAFETY: le processus reste emprunté jusqu'à la duplication du handle.
        let handle = unsafe { BorrowedHandle::borrow_raw(raw) }
            .try_clone_to_owned()
            .ok()?;
        let registration = Registration(handle.as_raw_handle() as usize);
        list.push(handle);
        Some(registration)
    }
    pub fn shutdown() {
        #[link(name = "kernel32")]
        extern "system" {
            fn TerminateProcess(process: RawHandle, code: u32) -> i32;
            fn WaitForSingleObject(handle: RawHandle, timeout: u32) -> u32;
        }
        if let Ok(mut guard) = CHILDREN.lock() {
            for handle in guard.take().unwrap_or_default() {
                // SAFETY: seuls les handles de nos enfants directs sont conservés.
                unsafe {
                    TerminateProcess(handle.as_raw_handle(), 1);
                    WaitForSingleObject(handle.as_raw_handle(), 500);
                }
            }
        }
    }
}

#[cfg(any(target_os = "macos", target_os = "linux"))]
pub mod owned {
    use std::sync::Mutex;
    static GROUPS: Mutex<Vec<i32>> = Mutex::new(Vec::new());
    pub struct Registration(i32);
    fn stop(group: i32) {
        // Only a private process group created for this command, never the caller's group.
        if group > 1 {
            unsafe {
                libc::killpg(group, libc::SIGKILL);
            }
        }
    }
    pub fn track(child: &tokio::process::Child) -> Option<Registration> {
        let group = i32::try_from(child.id()?).ok()?;
        if group <= 1 {
            return None;
        }
        GROUPS.lock().ok()?.push(group);
        Some(Registration(group))
    }
    impl Drop for Registration {
        fn drop(&mut self) {
            if let Ok(mut groups) = GROUPS.lock() {
                if let Some(i) = groups.iter().position(|g| *g == self.0) {
                    stop(groups.swap_remove(i));
                }
            }
        }
    }
    pub fn shutdown() {
        if let Ok(mut groups) = GROUPS.lock() {
            for group in groups.drain(..) {
                stop(group)
            }
        }
    }
}
