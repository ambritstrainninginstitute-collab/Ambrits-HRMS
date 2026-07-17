import subprocess
import os
import sys

env = os.environ.copy()
env['EAS_NO_VCS'] = '1'
env['PATH'] = r'C:\Users\SHAZ\AppData\Local\Programs\Git\cmd;' + env.get('PATH', '')

log_file_path = r'c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\eas_build.log'

print(f"Launching EAS build... Logging to {log_file_path}")
with open(log_file_path, 'w', encoding='utf-8') as f:
    process = subprocess.Popen(
        ['eas', 'build', '--platform', 'ios', '--profile', 'production', '--auto-submit', '--non-interactive'],
        env=env,
        cwd=r'c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App',
        shell=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding='utf-8',
        errors='ignore',
        bufsize=1
    )
    
    for line in process.stdout:
        f.write(line)
        f.flush()
        # Print important progress and links safely without non-ASCII characters
        sys.stdout.write(line.encode('ascii', 'ignore').decode())
        sys.stdout.flush()
            
    process.wait()
    print(f"\nEAS build process finished with exit code {process.returncode}")
