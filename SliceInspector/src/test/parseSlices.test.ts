/**
SPDX-License-Identifier: GPL-3.0-only

@file parseSlices.test.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as assert from 'assert';
import * as path from 'path';
import * as vscode from 'vscode';

import { srcSlice } from '../utils/generate';
import { LinePosition, SliceProfile } from '../utils/collections';
import { readSliceOutput } from '../panel/panel';

suite('Parsing srcSlice output', () => {
    teardown(async () => {
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
    });

    test('extract slice profile', async () => {
        // tests run from out/test, fixtures stay in src/test
        const file = path.resolve(__dirname, '../../src/test/fixtures/sample1.cpp.xml');

        // generate srcSlice output file from srcml file
        const [success, outFile] = await srcSlice(file);
        assert.ok(success, 'srcSlice failed');

        const slices: SliceProfile[] = await readSliceOutput(outFile);
        assert.strictEqual(slices.length, 1, "Failed to extract profile");

        // check the parsed slice information
        {
            const profile: SliceProfile|undefined|null = slices.at(0);
            assert.ok(profile, "Profile Undefined");
    
            // deepStrictEqual is used for comparing objects
            assert.deepStrictEqual(profile.getDecl(), [5,9], "Invalid Decl Value");

            assert.strictEqual(profile.getDisplayString(), "a 5:9", "Invalid Display String");
            assert.strictEqual(profile.getFile(), "sample1.cpp", "Invalid File String");

            const expectedSlines = [
                //   file               startPos                 endPos
                [ 'sample1.cpp', new LinePosition(5,9), new LinePosition(5,10) ],
                [ 'sample1.cpp', new LinePosition(6,18), new LinePosition(6,19) ]
            ];
            assert.deepStrictEqual(profile.slines, expectedSlines, "Invalid slines");
        }

    });
});