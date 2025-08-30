import { spawn } from 'node:child_process';

export function runBunScript(scriptName: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn('bun', ['run', scriptName], {
      stdio: 'inherit', // pipe output to terminal
      shell: true,
    });

    child.on('close', (code) => {
      if (code !== 0) {
        console.error(`Script "${scriptName}" exited with code ${code}`);
        resolve(false);
      } else {
        console.log(`Script "${scriptName}" completed successfully.`);
        resolve(true);
      }
    });
  });
}
