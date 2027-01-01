import { defineConfig } from '@vscode/test-cli';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// profile used for testing instances (MCP and agentics flood logs)
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'vsc-test-'));
fs.mkdirSync(path.join(userData, 'User'));
fs.writeFileSync(
    path.join(userData, 'User', 'settings.json'),
    JSON.stringify({ 'chat.disableAIFeatures': true, 'telemetry.telemetryLevel': 'off' })
);

export default defineConfig({
    files: 'out/test/**/*.test.js',
    // workspace needed to open fixture files to perform actions
    workspaceFolder: './src/test/fixtures',
    mocha: { timeout: 20000 },
    launchArgs: ['--user-data-dir', userData, '--disable-extensions'],
});