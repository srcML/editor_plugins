/**
SPDX-License-Identifier: GPL-3.0-only

@file extension.test.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as assert from 'assert';
import * as vscode from 'vscode';

suite('SliceInspector', () => {
    test('VS Code API is available', () => {
        assert.ok(vscode.version);
    });

    test('extension activates', async () => {
        const ext = vscode.extensions.all.find(
            e => e.packageJSON.name === 'slice-inspector'
        );
        assert.ok(ext, 'extension not found');
        await ext.activate();
        assert.strictEqual(ext.isActive, true);
    });
});