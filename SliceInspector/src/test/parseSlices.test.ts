/**
SPDX-License-Identifier: GPL-3.0-only

@file parseSlices.test.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as assert from 'assert';
import * as path from 'path';
import * as vscode from 'vscode';

import { LinePosition, SliceProfile } from '../utils/collections';
import { SrcSlicePanel } from '../panel/panel';

suite('Parsing srcSlice output', () => {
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

    test('parse slice profile', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);

        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample1.cpp');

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
        assert.strictEqual(slices.length, 1, "Failed to extract profile");

        // check the parsed slice information
        {
            const profile: SliceProfile|undefined|null = slices.at(0);
            assert.ok(profile, "Profile Undefined");
    
            // deepStrictEqual is used for comparing objects
            assert.deepStrictEqual(profile.getDecl(), [4,9], "Invalid Decl Value");

            assert.strictEqual(profile.getDisplayString(), "a 4:9", "Invalid Display String");
            const fpath = profile.getFile();
            assert.strictEqual(fpath.substring(fpath.lastIndexOf("/")+1), "sample1.cpp", "Invalid File String");

            const expectedSlines = [
                //   file               startPos                 endPos
                [ fpath, new LinePosition(4,9), new LinePosition(4,10) ],
                [ fpath, new LinePosition(5,18), new LinePosition(5,19) ]
            ];
            assert.deepStrictEqual(profile.slines, expectedSlines, "Invalid slines");
        }

    });
});