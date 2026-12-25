/**
SPDX-License-Identifier: GPL-3.0-only

@file highlights.test.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as assert from 'assert';
import * as path from 'path';
import * as vscode from 'vscode';

import { SliceProfile } from '../utils/collections';
import { SrcSlicePanel } from '../panel/panel';
import { sleep } from '../utils/utils';

suite('Highlight Data-Points', () => {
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

    test('compute highlights', async () => {
        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample3.cpp');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        await vscode.commands.executeCommand("slice-inspector.getEditorSlices");

        const panel = api.SlicePanel;

        const slices: SliceProfile[] = panel.GetSlices();
        assert.strictEqual(slices.length, 5, "Failed to extract profile");

        // trigger highlighting a specific profile
        const profile = slices.find(s => s.getName() === "z");
        assert.ok(profile, "Failed to find profile z");

        const slineRef = profile.slines.at(0);
        assert.ok(slineRef, "Profile z does not have slines");

        const sline: [number, number] = [
            slineRef[1].line,
            slineRef[1].column,
        ];
        await panel.FindSlice({ name: profile.getName(), sline, file });
        await vscode.commands.executeCommand("slice-inspector.refreshVisuals");

        // give editor time to render the highlights
        await sleep(2000);
        
        const highlights = panel.GetProfileVisualizer()?.GetHighlights();
        assert.ok(highlights, "Failed to Acquire Highlights Map");

        const profileHighlights = highlights.get("#4c9aff75");
        assert.ok(profileHighlights, "Failed to get Highlight Group");
        assert.ok(profileHighlights.length > 0, "Highlights must have at least 1 entry");

        const allFound = [...(profileHighlights ?? [])].every(h =>
            h.getRanges().every(range =>
                profile.slines.some(([, start]) =>
                    start.line - 1 === range.start.line &&
                    start.column - 1 === range.start.character
                )
            )
        );
        assert.ok(allFound, "Some highlights are missing");

        await panel.HideSlice({ name: profile.getName(), sline, file });
    });

    test('compute highlights 2', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);

        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample3.cpp');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        await vscode.commands.executeCommand("slice-inspector.getEditorSlices");

        const panel = api.SlicePanel;

        const slices: SliceProfile[] = panel.GetSlices();
        assert.strictEqual(slices.length, 5, "Failed to extract profile");

        // slice of abc contains multiple slices (x & z)
        const profile = slices.find(s => s.getName() === "abc");
        assert.ok(profile, "Failed to find profile abc");

        const slineRef = profile.slines.at(0);
        assert.ok(slineRef, "Profile abc does not have slines");

        // console.log("[!] slines of profile abc:", profile.slines);

        const sline: [number, number] = [
            slineRef[1].line,
            slineRef[1].column,
        ];
        await panel.FindSlice({ name: profile.getName(), sline, file });
        await vscode.commands.executeCommand("slice-inspector.refreshVisuals");

        // give editor time to render the highlights
        await sleep(2000);
        
        const highlights = panel.GetProfileVisualizer()?.GetHighlights();
        assert.ok(highlights, "Failed to Acquire Highlights Map");

        
        const profileHighlights = highlights.get("#4c9aff75");
        assert.ok(profileHighlights, "Failed to get Highlight Group");
        assert.ok(profileHighlights.length > 0, "Highlights must have at least 1 entry");
        
        // console.log("[!] highlights of profile abc:", profileHighlights);

        const allFound = [...(profileHighlights ?? [])].every(h => 
            h.getRanges().every(range =>
                profile.slines.some(([, start]) =>
                    start.line - 1 === range.start.line &&
                    start.column - 1 === range.start.character
                )
            )
        );
        assert.ok(allFound, "Some highlights are missing");

        await panel.HideSlice({ name: profile.getName(), sline, file });
    });

    test('compute highlights 3', async () => {
        // remove previous tabs
        await vscode.window.tabGroups.close(vscode.window.tabGroups.all);

        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample4.c');

        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
        await vscode.window.showTextDocument(doc, { preview: false });

        assert.strictEqual(
            vscode.window.activeTextEditor?.document.uri.fsPath,
            doc.uri.fsPath
        );

        await vscode.commands.executeCommand("slice-inspector.getEditorSlices");

        const panel = api.SlicePanel;

        const slices: SliceProfile[] = panel.GetSlices();
        assert.strictEqual(slices.length, 6, "Failed to extract profile");

        // trigger highlighting a specific profile
        const profile = slices.find(s => s.getName() === "n");
        assert.ok(profile, "Failed to find profile n");

        const slineRef = profile.slines.at(0);
        assert.ok(slineRef, "Profile n does not have slines");

        const sline: [number, number] = [
            slineRef[1].line,
            slineRef[1].column,
        ];
        await panel.FindSlice({ name: profile.getName(), sline, file });
        await vscode.commands.executeCommand("slice-inspector.refreshVisuals");

        // give editor time to render the highlights
        await sleep(2000);
        
        const highlights = panel.GetProfileVisualizer()?.GetHighlights();
        assert.ok(highlights, "Failed to Acquire Highlights Map");

        const profileHighlights = highlights.get("#4c9aff75");
        assert.ok(profileHighlights, "Failed to get Highlight Group");
        assert.ok(profileHighlights.length > 0, "Highlights must have at least 1 entry");

        const allFound = [...(profileHighlights ?? [])].every(h =>
            h.getRanges().every(range =>
                profile.slines.some(([, start]) =>
                    start.line - 1 === range.start.line &&
                    start.column - 1 === range.start.character
                )
            )
        );
        assert.ok(allFound, "Some highlights are missing");
    });
});