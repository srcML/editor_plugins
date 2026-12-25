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
import { sleep } from '../utils/utils';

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

        // needed because we may've sliced a different file in a previous test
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

    test('find slice from selection', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);
        
        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample2.cpp');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        const editor = await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        const line = editor.document.lineAt(8); // 0-based
        editor.selection = new vscode.Selection(line.range.start, line.range.end);
        editor.revealRange(line.range);
        assert.strictEqual(doc.getText(editor.selection), '    foo(a);');

        editor.selection = new vscode.Selection(8, 8, 8, 9);
        editor.revealRange(editor.selection);

        assert.strictEqual(doc.getText(editor.selection), 'a');

        await vscode.commands.executeCommand("slice-inspector.findSlice");
        await vscode.commands.executeCommand("slice-inspector.refreshVisuals");
        
        // give editor time to render the highlights
        await sleep(2000);

        const panel = api.SlicePanel;
        
        const highlights = panel.GetProfileVisualizer()?.GetHighlights();
        assert.ok(highlights, "Failed to Acquire Highlights Map");

        const profileHighlights = highlights.get("#4c9aff75");
        assert.ok(profileHighlights, "Failed to get Highlight Group");
        assert.ok(profileHighlights.length > 0, "Highlights must have at least 1 entry");
    });

    test('find slices from selection', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);
        
        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample5.cs');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        const editor = await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        const line = editor.document.lineAt(11); // 0-based
        editor.selection = new vscode.Selection(line.range.start, line.range.end);
        editor.revealRange(line.range);
        assert.strictEqual(doc.getText(editor.selection), '            int c = a + b;');

        editor.selection = new vscode.Selection(11, 20, 11, 26);
        editor.revealRange(editor.selection);

        assert.strictEqual(doc.getText(editor.selection), 'a + b;');

        // needed because we introduced a new target file after the slices were previously collected
        await vscode.commands.executeCommand("slice-inspector.getEditorSlices");

        await vscode.commands.executeCommand("slice-inspector.findSlices");
        await vscode.commands.executeCommand("slice-inspector.refreshVisuals");
        
        // give editor time to render the highlights
        await sleep(2000);

        const panel = api.SlicePanel;
        
        const highlights = panel.GetProfileVisualizer()?.GetHighlights();
        assert.ok(highlights, "Failed to Acquire Highlights Map");

        const groupA = highlights.get("#4c9aff75");
        assert.ok(groupA, "Failed to get Highlight GroupA");
        assert.ok(groupA.length > 0, "Highlights must have at least 1 entry");

        const groupB = highlights.get("#f6ff4d75");
        assert.ok(groupB, "Failed to get Highlight GroupB");
        assert.ok(groupB.length > 0, "Highlights must have at least 1 entry");
    });
});