import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// .NET's Process class has no Suspend or Resume, so Windows goes through ntdll.
const NTDLL_SIGNATURES =
  '[DllImport("ntdll.dll")]public static extern int NtSuspendProcess(IntPtr h);' +
  '[DllImport("ntdll.dll")]public static extern int NtResumeProcess(IntPtr h);';

export async function setProcessSuspended(processId: number, shouldSuspend: boolean): Promise<void> {
  if (process.platform !== 'win32') {
    process.kill(processId, shouldSuspend ? 'SIGSTOP' : 'SIGCONT');
    return;
  }

  const nativeCall = shouldSuspend ? 'NtSuspendProcess' : 'NtResumeProcess';
  const script =
    `$t = Add-Type -MemberDefinition '${NTDLL_SIGNATURES}' -Name Ntdll -Namespace Native -PassThru; ` +
    `$p = Get-Process -Id ${processId} -ErrorAction Stop; ` +
    `$r = $t::${nativeCall}($p.Handle); if ($r -ne 0) { throw "status $r" }`;
  await execFileAsync('powershell', ['-NoProfile', '-Command', script], { timeout: 15_000 });
}
