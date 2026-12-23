/**
SPDX-License-Identifier: GPL-3.0-only

@file actions.test.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as assert from 'assert';
import * as path from 'path';
import * as vscode from 'vscode';

import { SliceProfile } from '../utils/collections';
import { SrcSlicePanel } from '../panel/panel';

suite('Command Actions', () => {
    let ext: vscode.Extension<{ SlicePanel: SrcSlicePanel }>;
    let api: { SlicePanel: SrcSlicePanel };

    teardown(async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
    });

    suiteSetup(async () => {
        const found = vscode.extensions.all.find(
            e => e.packageJSON.name === 'slice-inspector'
        );
        assert.ok(found, 'extension not found');
        
        // close previously opened tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);

        ext = found;
        api = await ext.activate();

        await vscode.commands.executeCommand('slice-viewer.focus');
        await api.SlicePanel.ready;
    });

    test('can access the slice panel', () => {
        assert.ok(api.SlicePanel);
    });

    test('extract slices from editor', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);
        
        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample2.cpp');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        await vscode.commands.executeCommand("slice-inspector.getEditorSlices");

        const panel = api.SlicePanel;

        const slices: SliceProfile[] = panel.GetSlices();
        assert.strictEqual(slices.length, 2, "Failed to extract profile");
        
        const profileA = slices.find(s => s.getName() === "a");
        const profileB = slices.find(s => s.getName() === "b");

        assert.ok(profileA, "Profile 'a' not found");
        assert.ok(profileB, "Profile 'b' not found");

        // containedFiles member is determined based on the editor instance,
        // logic for this is in `SliceProfile.setSlines()`
        assert.ok(profileA.containedFiles.has(file), "Origin file not present in contained-list (profile a)");
        assert.ok(profileB.containedFiles.has(file), "Origin file not present in contained-list (profile b)");
    });
});